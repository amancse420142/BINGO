import { query } from '../db/index.js';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'near',
  'have',
  'been',
  'into',
  'are',
  'was',
  'were',
  'has',
  'ward',
  'road',
  'reported',
  'issue'
]);

function tokenize(text) {
  return new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
  );
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 === null ||
    lon1 === null ||
    lat2 === null ||
    lon2 === null ||
    lat1 === undefined ||
    lon1 === undefined ||
    lat2 === undefined ||
    lon2 === undefined
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLon = toRad(Number(lon2) - Number(lon1));
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function findDuplicateCandidates(
  target,
  { excludeId = null, limit = 4 } = {}
) {
  const { rows: candidates } = await query(
    `SELECT id, grievance_code, subject, translated_text, department_code, category,
            district, ward, landmark, latitude, longitude, status, severity, created_at
     FROM grievances
     WHERE status NOT IN ('CLOSED')
     ORDER BY created_at DESC`
  );

  const targetTokens = tokenize(`${target.subject || ''} ${target.translated_text || ''} ${target.description || ''}`);
  const results = [];

  for (const cand of candidates) {
    if (excludeId && Number(cand.id) === Number(excludeId)) continue;

    let score = 0;
    const reasons = [];

    if (cand.department_code === target.department_code) {
      score += 0.25;
      reasons.push(`Same department (${cand.department_code})`);
    }
    if (cand.district && target.district && cand.district.toLowerCase() === target.district.toLowerCase()) {
      score += 0.1;
    }
    if (cand.ward && target.ward && cand.ward.toLowerCase() === target.ward.toLowerCase()) {
      score += 0.25;
      reasons.push(`Same ward (${cand.ward})`);
    }

    const distanceKm = haversineKm(target.latitude, target.longitude, cand.latitude, cand.longitude);
    if (distanceKm !== null && distanceKm <= 1.5) {
      score += 0.25;
      reasons.push(`${distanceKm.toFixed(2)} km away`);
    }

    const candTokens = tokenize(`${cand.subject} ${cand.translated_text}`);
    const textSim = jaccardSimilarity(targetTokens, candTokens);
    if (textSim > 0.15) {
      score += Math.min(0.35, textSim * 0.7);
      reasons.push(`${Math.round(textSim * 100)}% keyword overlap`);
    }

    if (score >= 0.45 && reasons.length >= 2) {
      results.push({
        id: cand.id,
        grievance_code: cand.grievance_code,
        subject: cand.subject,
        status: cand.status,
        severity: cand.severity,
        ward: cand.ward,
        district: cand.district,
        department_code: cand.department_code,
        distance_km: distanceKm !== null ? Number(distanceKm.toFixed(2)) : null,
        similarity_score: Math.min(0.99, Number(score.toFixed(2))),
        reasons
      });
    }
  }

  return results.sort((a, b) => b.similarity_score - a.similarity_score).slice(0, limit);
}
