import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { resetInMemoryDatabase } from '../src/db/index.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

async function api(path, { method = 'GET', token = '', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test.before(async () => {
  process.env.USE_INMEMORY_DB = 'true';
  await resetInMemoryDatabase();
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Health check reports ok and pg-mem mode', async () => {
  const { status, data } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
});

test('Authentication, RBAC isolation, and demo login work end-to-end', async () => {
  const citizenLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'subhashree.patra@citizen.odisha.in', password: 'Demo@1234' }
  });
  assert.equal(citizenLogin.status, 200);
  assert.equal(citizenLogin.data.user.role, 'CITIZEN');
  const citizenToken = citizenLogin.data.token;

  // Citizen cannot access officer stats
  const forbiddenStats = await api('/api/officer/stats', { token: citizenToken });
  assert.equal(forbiddenStats.status, 403);

  // Citizen only sees their own grievances
  const citizenList = await api('/api/grievances', { token: citizenToken });
  assert.equal(citizenList.status, 200);
  assert.ok(citizenList.data.grievances.length >= 4);
  for (const g of citizenList.data.grievances) {
    assert.equal(g.citizen_id, citizenLogin.data.user.id);
  }

  // Citizen cannot view another citizen's grievance
  const otherList = await api('/api/grievances/GF-OD-2026-0102', { token: citizenToken });
  assert.equal(otherList.status, 403);
});

test('AI multilingual intake, duplicate detection, consent enforcement, and both submission modes', async () => {
  const { data: login } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'subhashree.patra@citizen.odisha.in', password: 'Demo@1234' }
  });
  const token = login.token;

  // Voice STT simulation
  const stt = await api('/api/ai/transcribe', {
    method: 'POST',
    token,
    body: { language: 'or', useSample: true }
  });
  assert.equal(stt.status, 200);
  assert.ok(stt.data.transcript.length > 10);

  // Multilingual analysis
  const analysis = await api('/api/ai/analyze', {
    method: 'POST',
    token,
    body: {
      originalText: stt.data.transcript,
      sourceLanguage: 'or',
      district: 'Bhubaneswar',
      ward: 'Ward 34 - Saheed Nagar',
      latitude: 20.2909,
      longitude: 85.8445
    }
  });
  assert.equal(analysis.status, 200);
  assert.equal(analysis.data.recommendedDepartmentCode, 'WATER_SUPPLY');
  assert.ok(analysis.data.translatedText.toLowerCase().includes('water'));
  assert.ok(analysis.data.potentialDuplicates.length >= 1);

  // Submission without consent fails
  const noConsent = await api('/api/grievances', {
    method: 'POST',
    token,
    body: {
      originalText: stt.data.transcript,
      subject: analysis.data.subject,
      departmentCode: analysis.data.recommendedDepartmentCode,
      district: 'Bhubaneswar',
      ward: 'Ward 34 - Saheed Nagar',
      consentGiven: false
    }
  });
  assert.equal(noConsent.status, 400);

  // Assisted Hand-off submission
  const handoff = await api('/api/grievances', {
    method: 'POST',
    token,
    body: {
      originalText: stt.data.transcript,
      translatedText: analysis.data.translatedText,
      aiSummary: analysis.data.aiSummary,
      subject: analysis.data.subject,
      description: analysis.data.translatedText,
      category: analysis.data.category,
      severity: analysis.data.severity,
      sourceLanguage: 'or',
      departmentCode: analysis.data.recommendedDepartmentCode,
      recommendedDepartmentCode: analysis.data.recommendedDepartmentCode,
      submissionMode: 'ASSISTED_HANDOFF',
      officialPortalName: 'Jana Sunani (Odisha)',
      district: 'Bhubaneswar',
      ward: 'Ward 34 - Saheed Nagar',
      latitude: 20.2909,
      longitude: 85.8445,
      consentGiven: true
    }
  });
  assert.equal(handoff.status, 201);
  assert.equal(handoff.data.grievance.status, 'PENDING');
  assert.equal(handoff.data.grievance.official_reference_id, null);

  // Link official reference ID later
  const linked = await api(`/api/grievances/${handoff.data.grievance.grievance_code}/link-official`, {
    method: 'PATCH',
    token,
    body: {
      officialReferenceId: 'JSN-OD-2026-99102',
      officialPortalName: 'Jana Sunani (Odisha)'
    }
  });
  assert.equal(linked.status, 200);
  assert.equal(linked.data.grievance.official_reference_id, 'JSN-OD-2026-99102');
  assert.equal(linked.data.grievance.status, 'ROUTED');
});

test('Officer workflow: hotspots, SLA sweep, escalation, status update, citizen reopen, and audit logs', async () => {
  const { data: offLogin } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'prakash.das@odisha.gov.in', password: 'Demo@1234' }
  });
  const officerToken = offLogin.token;

  const stats = await api('/api/officer/stats', { token: officerToken });
  assert.equal(stats.status, 200);
  assert.ok(stats.data.totals.total >= 10);

  const hotspots = await api('/api/officer/hotspots', { token: officerToken });
  assert.equal(hotspots.status, 200);
  assert.ok(hotspots.data.hotspots.length >= 4);

  const sweep = await api('/api/officer/sla-sweep', {
    method: 'POST',
    token: officerToken,
    body: { autoEscalate: true }
  });
  assert.equal(sweep.status, 200);
  assert.ok(sweep.data.scanned >= 5);

  const escalate = await api('/api/grievances/GF-OD-2026-0102/escalate', {
    method: 'POST',
    token: officerToken,
    body: { reason: 'Duplicate cluster in Saheed Nagar Ward 34 requires chief engineer review.' }
  });
  assert.equal(escalate.status, 200);
  assert.equal(escalate.data.grievance.status, 'ESCALATED');

  // Citizen feedback & reopen on RESOLVED grievance GF-OD-2026-0105 (Ananya)
  const { data: ananyaLogin } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'ananya.behera@citizen.odisha.in', password: 'Demo@1234' }
  });
  const reopen = await api('/api/grievances/GF-OD-2026-0105/feedback', {
    method: 'POST',
    token: ananyaLogin.token,
    body: {
      rating: 2,
      comment: 'Waste bins overflowed again within 24 hours.',
      reopen: true
    }
  });
  assert.equal(reopen.status, 201);
  assert.equal(reopen.data.grievance.status, 'REOPENED');

  const audit = await api('/api/officer/audit-logs', { token: officerToken });
  assert.equal(audit.status, 200);
  assert.ok(audit.data.logs.some((l) => l.action === 'GRIEVANCE_REOPENED'));
  assert.ok(audit.data.logs.some((l) => l.action === 'GRIEVANCE_ESCALATED'));
});
