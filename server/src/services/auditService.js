import { query } from '../db/index.js';

export async function logAudit(
  dbOrNull,
  { actorId = null, actorName, actorRole, action, entityType, entityId, details }
) {
  const runner = dbOrNull && typeof dbOrNull.query === 'function' ? dbOrNull : { query };
  await runner.query(
    `INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [actorId, actorName, actorRole, action, entityType, String(entityId), details]
  );
}
