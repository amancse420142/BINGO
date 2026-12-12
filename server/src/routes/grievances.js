import express from 'express';
import { query, withTransaction } from '../db/index.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';
import { findDuplicateCandidates } from '../services/duplicateService.js';
import { computeSlaMeta, getSlaPolicyMap } from '../services/slaService.js';

const router = express.Router();

function generateGrievanceCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `GF-OD-2026-${num}`;
}

function generateMockOfficialRef(portalName) {
  const num = Math.floor(10000 + Math.random() * 89999);
  if ((portalName || '').toLowerCase().includes('cpgrams')) {
    return `CPG-IND-2026-${num}`;
  }
  return `JSN-OD-2026-${num}`;
}

async function fetchAccessibleGrievance(idOrCode, user) {
  const isNumeric = /^\d+$/.test(String(idOrCode));
  const { rows } = await query(
    `SELECT g.*, d.name AS department_name, d.portal_target, d.escalation_authority,
            u.name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone,
            o.name AS officer_name, o.email AS officer_email
     FROM grievances g
     JOIN departments d ON d.code = g.department_code
     JOIN users u ON u.id = g.citizen_id
     LEFT JOIN users o ON o.id = g.assigned_officer_id
     WHERE ${isNumeric ? 'g.id = $1' : 'g.grievance_code = $1'}`,
    [isNumeric ? Number(idOrCode) : String(idOrCode)]
  );

  if (rows.length === 0) return { error: 404, message: 'Grievance not found.' };
  const record = rows[0];
  if (user.role !== 'OFFICER' && Number(record.citizen_id) !== Number(user.id)) {
    return { error: 403, message: 'You do not have permission to access this grievance record.' };
  }
  return { record };
}

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, department, district, severity, sla_state, search } = req.query;
    const conditions = [];
    const params = [];

    if (req.user.role === 'CITIZEN') {
      params.push(req.user.id);
      conditions.push(`g.citizen_id = $${params.length}`);
    }

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`g.status = $${params.length}`);
    }
    if (department && department !== 'ALL') {
      params.push(department);
      conditions.push(`g.department_code = $${params.length}`);
    }
    if (district && district !== 'ALL') {
      params.push(district);
      conditions.push(`g.district = $${params.length}`);
    }
    if (severity && severity !== 'ALL') {
      params.push(severity);
      conditions.push(`g.severity = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      const idx = params.length;
      conditions.push(
        `(LOWER(g.grievance_code) LIKE $${idx} OR LOWER(COALESCE(g.official_reference_id, '')) LIKE $${idx} OR LOWER(g.subject) LIKE $${idx} OR LOWER(g.ward) LIKE $${idx} OR LOWER(g.translated_text) LIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT g.*, d.name AS department_name, u.name AS citizen_name, o.name AS officer_name
       FROM grievances g
       JOIN departments d ON d.code = g.department_code
       JOIN users u ON u.id = g.citizen_id
       LEFT JOIN users o ON o.id = g.assigned_officer_id
       ${whereClause}
       ORDER BY g.created_at DESC`,
      params
    );

    const policyMap = await getSlaPolicyMap();
    let enriched = rows.map((row) => ({
      ...row,
      sla: computeSlaMeta(row, policyMap)
    }));

    if (sla_state && sla_state !== 'ALL') {
      enriched = enriched.filter((item) => item.sla.sla_state === sla_state);
    }

    res.json({ grievances: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    const {
      originalText,
      translatedText,
      aiSummary,
      subject,
      description,
      category,
      severity = 'MEDIUM',
      sourceLanguage = 'en',
      departmentCode,
      recommendedDepartmentCode,
      submissionMode = 'MOCK_AUTHORIZED',
      officialPortalName = 'Jana Sunani (Odisha)',
      officialReferenceId = null,
      district,
      ward,
      landmark = '',
      latitude = null,
      longitude = null,
      consentGiven = false
    } = req.body;

    if (!consentGiven) {
      return res.status(400).json({
        error: 'Explicit citizen consent is required before submitting or routing a grievance.'
      });
    }

    if (!originalText || !subject || !departmentCode || !district || !ward) {
      return res.status(400).json({
        error: 'originalText, subject, departmentCode, district, and ward are required.'
      });
    }

    const validMode =
      submissionMode === 'ASSISTED_HANDOFF' ? 'ASSISTED_HANDOFF' : 'MOCK_AUTHORIZED';
    const resolvedOfficialRef =
      validMode === 'MOCK_AUTHORIZED'
        ? officialReferenceId || generateMockOfficialRef(officialPortalName)
        : officialReferenceId || null;

    const initialStatus =
      validMode === 'MOCK_AUTHORIZED' || resolvedOfficialRef ? 'ROUTED' : 'PENDING';

    const created = await withTransaction(async (client) => {
      const policyMap = await getSlaPolicyMap(client);
      const policy = policyMap[severity] || policyMap.MEDIUM;
      const resolutionHours = policy ? Number(policy.resolution_hours) : 72;
      const slaDueAt = new Date(Date.now() + resolutionHours * 3600 * 1000).toISOString();

      let grievanceCode = generateGrievanceCode();
      const dupCodeCheck = await client.query(
        'SELECT id FROM grievances WHERE grievance_code = $1',
        [grievanceCode]
      );
      if (dupCodeCheck.rows.length > 0) {
        grievanceCode = `${grievanceCode}-${Math.floor(10 + Math.random() * 89)}`;
      }

      const { rows } = await client.query(
        `INSERT INTO grievances (
          grievance_code, citizen_id, department_code, recommended_department_code,
          submission_mode, official_portal_name, official_reference_id, source_language,
          original_text, translated_text, ai_summary, subject, description, category, severity, status,
          district, ward, landmark, latitude, longitude, consent_given, consent_timestamp, sla_due_at
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8,
          $9, $10, $11, $12, $13, $14, $15, $16,
          $17, $18, $19, $20, $21, TRUE, CURRENT_TIMESTAMP, $22
        )
        RETURNING *`,
        [
          grievanceCode,
          req.user.id,
          departmentCode,
          recommendedDepartmentCode || departmentCode,
          validMode,
          officialPortalName,
          resolvedOfficialRef,
          sourceLanguage,
          originalText.trim(),
          (translatedText || originalText).trim(),
          (aiSummary || subject).trim(),
          subject.trim(),
          (description || translatedText || originalText).trim(),
          category || 'General Civic Grievance',
          severity,
          initialStatus,
          district,
          ward,
          landmark,
          latitude,
          longitude,
          slaDueAt
        ]
      );

      const grievance = rows[0];

      const historyNote =
        validMode === 'MOCK_AUTHORIZED'
          ? `Submitted via Mock Authorized Bridge to ${officialPortalName} (Official Ref: ${resolvedOfficialRef}).`
          : resolvedOfficialRef
            ? `Submitted via Assisted Portal Hand-off with linked Official Ref: ${resolvedOfficialRef}.`
            : `Structured brief prepared for Assisted Official Portal Hand-off (${officialPortalName}). Awaiting citizen's official reference ID.`;

      await client.query(
        `INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [grievance.id, initialStatus, req.user.id, req.user.name, req.user.role, historyNote]
      );

      await logAudit(client, {
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'GRIEVANCE_CREATED',
        entityType: 'GRIEVANCE',
        entityId: grievance.grievance_code,
        details: `Created with explicit consent; lang=${sourceLanguage}; dept=${departmentCode}; mode=${validMode}${resolvedOfficialRef ? `; ref=${resolvedOfficialRef}` : ''}`
      });

      return grievance;
    });

    const duplicates = await findDuplicateCandidates(created, { excludeId: created.id });
    if (duplicates.length > 0) {
      await logAudit(null, {
        actorId: req.user.id,
        actorName: 'GrievanceFlow Matcher',
        actorRole: 'SYSTEM',
        action: 'DUPLICATE_FLAGGED',
        entityType: 'GRIEVANCE',
        entityId: created.grievance_code,
        details: `Flagged ${duplicates.length} nearby/similar open case(s): ${duplicates.map((d) => d.grievance_code).join(', ')}`
      });
    }

    const policyMap = await getSlaPolicyMap();
    res.status(201).json({
      grievance: {
        ...created,
        sla: computeSlaMeta(created, policyMap)
      },
      duplicates
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const access = await fetchAccessibleGrievance(req.params.id, req.user);
    if (access.error) {
      return res.status(access.error).json({ error: access.message });
    }

    const record = access.record;
    const [historyRes, remindersRes, feedbackRes, policyMap, duplicates] = await Promise.all([
      query(
        'SELECT * FROM grievance_status_history WHERE grievance_id = $1 ORDER BY created_at ASC, id ASC',
        [record.id]
      ),
      query('SELECT * FROM sla_reminders WHERE grievance_id = $1 ORDER BY created_at DESC', [
        record.id
      ]),
      query('SELECT * FROM grievance_feedback WHERE grievance_id = $1 ORDER BY created_at DESC', [
        record.id
      ]),
      getSlaPolicyMap(),
      findDuplicateCandidates(record, { excludeId: record.id })
    ]);

    res.json({
      grievance: {
        ...record,
        sla: computeSlaMeta(record, policyMap)
      },
      timeline: historyRes.rows,
      reminders: remindersRes.rows,
      feedback: feedbackRes.rows,
      duplicates
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/link-official', authenticate, async (req, res, next) => {
  try {
    const access = await fetchAccessibleGrievance(req.params.id, req.user);
    if (access.error) {
      return res.status(access.error).json({ error: access.message });
    }

    const { officialReferenceId, officialPortalName } = req.body;
    if (!officialReferenceId || !officialReferenceId.trim()) {
      return res.status(400).json({ error: 'Official portal reference ID is required.' });
    }

    const record = access.record;
    const cleanRef = officialReferenceId.trim();
    const portal = (officialPortalName || record.official_portal_name || 'Jana Sunani (Odisha)').trim();
    const nextStatus = record.status === 'PENDING' ? 'ROUTED' : record.status;

    const updated = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE grievances
         SET official_reference_id = $2, official_portal_name = $3, status = $4, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [record.id, cleanRef, portal, nextStatus]
      );

      await client.query(
        `INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          record.id,
          nextStatus,
          req.user.id,
          req.user.name,
          req.user.role,
          `Linked official portal reference ${cleanRef} (${portal}).`
        ]
      );

      await logAudit(client, {
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'OFFICIAL_REF_LINKED',
        entityType: 'GRIEVANCE',
        entityId: record.grievance_code,
        details: `Linked official reference ${cleanRef} on ${portal}`
      });

      return rows[0];
    });

    res.json({ grievance: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, requireRole('OFFICER'), async (req, res, next) => {
  try {
    const access = await fetchAccessibleGrievance(req.params.id, req.user);
    if (access.error) {
      return res.status(access.error).json({ error: access.message });
    }

    const { status, note = '', departmentCode } = req.body;
    const allowedStatuses = ['PENDING', 'ROUTED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED', 'REOPENED'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Allowed: ${allowedStatuses.join(', ')}` });
    }

    const record = access.record;
    const nextDept = departmentCode || record.department_code;
    const resolvedAtSql =
      status === 'RESOLVED' ? 'CURRENT_TIMESTAMP' : record.resolved_at ? 'resolved_at' : 'NULL';

    const updated = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE grievances
         SET status = $2,
             department_code = $3,
             assigned_officer_id = COALESCE(assigned_officer_id, $4),
             resolved_at = ${resolvedAtSql},
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [record.id, status, nextDept, req.user.id]
      );

      const transitionNote =
        note.trim() ||
        `Status updated from ${record.status} to ${status}${nextDept !== record.department_code ? ` (reassigned to ${nextDept})` : ''}.`;

      await client.query(
        `INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [record.id, status, req.user.id, req.user.name, req.user.role, transitionNote]
      );

      await logAudit(client, {
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'STATUS_UPDATED',
        entityType: 'GRIEVANCE',
        entityId: record.grievance_code,
        details: `${record.status} -> ${status}; dept=${nextDept}; note=${transitionNote}`
      });

      return rows[0];
    });

    res.json({ grievance: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/escalate', authenticate, requireRole('OFFICER'), async (req, res, next) => {
  try {
    const access = await fetchAccessibleGrievance(req.params.id, req.user);
    if (access.error) {
      return res.status(access.error).json({ error: access.message });
    }

    const { reason = 'Manual supervisory escalation triggered due to urgency or SLA risk.' } = req.body;
    const record = access.record;
    const nextLevel = Number(record.escalation_level || 0) + 1;

    const updated = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE grievances
         SET status = 'ESCALATED',
             escalation_level = $2,
             escalated_at = CURRENT_TIMESTAMP,
             assigned_officer_id = COALESCE(assigned_officer_id, $3),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [record.id, nextLevel, req.user.id]
      );

      const note = `Escalated to Level ${nextLevel} (${record.escalation_authority}): ${reason}`;

      await client.query(
        `INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note)
         VALUES ($1, 'ESCALATED', $2, $3, $4, $5)`,
        [record.id, req.user.id, req.user.name, req.user.role, note]
      );

      await client.query(
        `INSERT INTO sla_reminders (grievance_id, reminder_type, message, sent_to)
         VALUES ($1, 'BREACH_ALERT', $2, $3)`,
        [record.id, note, record.escalation_authority]
      );

      await logAudit(client, {
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'GRIEVANCE_ESCALATED',
        entityType: 'GRIEVANCE',
        entityId: record.grievance_code,
        details: note
      });

      return rows[0];
    });

    res.json({ grievance: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/remind', authenticate, requireRole('OFFICER'), async (req, res, next) => {
  try {
    const access = await fetchAccessibleGrievance(req.params.id, req.user);
    if (access.error) {
      return res.status(access.error).json({ error: access.message });
    }
    const record = access.record;
    const message =
      req.body.message ||
      `Officer SLA reminder dispatched for ${record.grievance_code} (${record.department_code}).`;

    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO sla_reminders (grievance_id, reminder_type, message, sent_to)
         VALUES ($1, 'MANUAL_REMINDER', $2, $3)`,
        [record.id, message, record.department_name]
      );
      await client.query(
        'UPDATE grievances SET sla_reminder_sent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [record.id]
      );
      await logAudit(client, {
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'SLA_REMINDER_SENT',
        entityType: 'GRIEVANCE',
        entityId: record.grievance_code,
        details: message
      });
    });

    res.json({ ok: true, message });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/feedback', authenticate, async (req, res, next) => {
  try {
    const access = await fetchAccessibleGrievance(req.params.id, req.user);
    if (access.error) {
      return res.status(access.error).json({ error: access.message });
    }
    const record = access.record;
    if (Number(record.citizen_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Only the submitting citizen can submit resolution feedback.' });
    }
    if (!['RESOLVED', 'CLOSED'].includes(record.status)) {
      return res.status(400).json({ error: 'Feedback is enabled once a grievance is marked RESOLVED.' });
    }

    const { rating, comment = '', reopen = false } = req.body;
    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    const canReopen = Boolean(reopen) && record.status === 'RESOLVED';
    const nextStatus = canReopen ? 'REOPENED' : 'CLOSED';

    const result = await withTransaction(async (client) => {
      const { rows: fbRows } = await client.query(
        `INSERT INTO grievance_feedback (grievance_id, citizen_id, rating, comment, reopened)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [record.id, req.user.id, numericRating, comment.trim(), canReopen]
      );

      const newDueAt = canReopen
        ? new Date(Date.now() + 24 * 3600 * 1000).toISOString()
        : record.sla_due_at;

      const { rows: gRows } = await client.query(
        `UPDATE grievances
         SET status = $2, sla_due_at = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [record.id, nextStatus, newDueAt]
      );

      const note = canReopen
        ? `Citizen reopened grievance after rating ${numericRating}/5: ${comment.trim() || 'Issue persists.'}`
        : `Citizen closed grievance with ${numericRating}/5 satisfaction rating.`;

      await client.query(
        `INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [record.id, nextStatus, req.user.id, req.user.name, req.user.role, note]
      );

      await logAudit(client, {
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: canReopen ? 'GRIEVANCE_REOPENED' : 'FEEDBACK_SUBMITTED',
        entityType: 'GRIEVANCE',
        entityId: record.grievance_code,
        details: note
      });

      return { feedback: fbRows[0], grievance: gRows[0] };
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
