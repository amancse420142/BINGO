import { query, withTransaction } from '../db/index.js';
import { logAudit } from './auditService.js';

export function computeSlaMeta(grievance, policyMap = null) {
  const now = Date.now();
  const dueMs = new Date(grievance.sla_due_at).getTime();
  const createdMs = new Date(grievance.created_at).getTime();
  const totalMs = Math.max(1, dueMs - createdMs);
  const elapsedMs = Math.max(0, now - createdMs);
  const elapsedPct = Math.min(999, Math.round((elapsedMs / totalMs) * 100));
  const remainingMinutes = Math.round((dueMs - now) / 60000);

  if (['RESOLVED', 'CLOSED'].includes(grievance.status)) {
    const resolvedMs = grievance.resolved_at ? new Date(grievance.resolved_at).getTime() : now;
    const metOnTime = resolvedMs <= dueMs;
    return {
      sla_state: metOnTime ? 'MET' : 'BREACHED_RESOLVED',
      remaining_minutes: 0,
      elapsed_pct: Math.min(100, elapsedPct),
      due_at: grievance.sla_due_at
    };
  }

  const thresholdPct = policyMap?.[grievance.severity]?.reminder_threshold_pct ?? 75;
  let slaState = 'HEALTHY';
  if (remainingMinutes <= 0) {
    slaState = 'BREACHED';
  } else if (elapsedPct >= thresholdPct || remainingMinutes <= 360) {
    slaState = 'AT_RISK';
  }

  return {
    sla_state: slaState,
    remaining_minutes: remainingMinutes,
    elapsed_pct: elapsedPct,
    due_at: grievance.sla_due_at
  };
}

export async function getSlaPolicyMap(dbRunner = { query }) {
  const { rows } = await dbRunner.query('SELECT * FROM sla_policies ORDER BY resolution_hours ASC');
  const map = {};
  for (const row of rows) {
    map[row.severity] = row;
  }
  return map;
}

export async function runSlaSweep(actor, { autoEscalate = true } = {}) {
  return withTransaction(async (client) => {
    const policyMap = await getSlaPolicyMap(client);
    const { rows: openCases } = await client.query(
      `SELECT g.*, d.contact_email, d.escalation_authority
       FROM grievances g
       JOIN departments d ON d.code = g.department_code
       WHERE g.status NOT IN ('RESOLVED', 'CLOSED')`
    );

    let remindersTriggered = 0;
    let breachesFlagged = 0;
    let autoEscalated = 0;
    const events = [];

    for (const item of openCases) {
      const policy = policyMap[item.severity];
      const meta = computeSlaMeta(item, policyMap);

      if (meta.sla_state === 'AT_RISK' && !item.sla_reminder_sent_at) {
        const msg = `SLA threshold (${meta.elapsed_pct}% elapsed) reached for ${item.grievance_code} (${item.severity}).`;
        await client.query(
          `INSERT INTO sla_reminders (grievance_id, reminder_type, message, sent_to)
           VALUES ($1, 'THRESHOLD_WARNING', $2, $3)`,
          [item.id, msg, item.contact_email]
        );
        await client.query(
          'UPDATE grievances SET sla_reminder_sent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
          [item.id]
        );
        await logAudit(client, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'SLA_REMINDER_SENT',
          entityType: 'GRIEVANCE',
          entityId: item.grievance_code,
          details: msg
        });
        remindersTriggered += 1;
        events.push({ grievance_code: item.grievance_code, type: 'THRESHOLD_WARNING', message: msg });
      }

      if (meta.sla_state === 'BREACHED') {
        breachesFlagged += 1;
        if (autoEscalate && policy?.auto_escalate_on_breach && item.status !== 'ESCALATED') {
          const nextLevel = Number(item.escalation_level || 0) + 1;
          const escNote = `Auto-escalated to ${policy.escalation_level} (Level ${nextLevel}) following SLA breach.`;
          await client.query(
            `UPDATE grievances
             SET status = 'ESCALATED', escalation_level = $2, escalated_at = CURRENT_TIMESTAMP,
                 sla_reminder_sent_at = COALESCE(sla_reminder_sent_at, CURRENT_TIMESTAMP),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [item.id, nextLevel]
          );
          await client.query(
            `INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note)
             VALUES ($1, 'ESCALATED', $2, $3, $4, $5)`,
            [item.id, actor.id, actor.name, actor.role, escNote]
          );
          await client.query(
            `INSERT INTO sla_reminders (grievance_id, reminder_type, message, sent_to)
             VALUES ($1, 'BREACH_ALERT', $2, $3)`,
            [item.id, escNote, item.escalation_authority]
          );
          await logAudit(client, {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: 'GRIEVANCE_ESCALATED',
            entityType: 'GRIEVANCE',
            entityId: item.grievance_code,
            details: escNote
          });
          autoEscalated += 1;
          events.push({ grievance_code: item.grievance_code, type: 'AUTO_ESCALATED', message: escNote });
        }
      }
    }

    return {
      scanned: openCases.length,
      remindersTriggered,
      breachesFlagged,
      autoEscalated,
      events
    };
  });
}
