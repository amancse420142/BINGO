import express from 'express';
import { query } from '../db/index.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';
import { computeSlaMeta, getSlaPolicyMap, runSlaSweep } from '../services/slaService.js';

const router = express.Router();

router.get('/departments', authenticate, async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM departments ORDER BY name ASC');
    res.json({ departments: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/stats', authenticate, requireRole('OFFICER'), async (_req, res, next) => {
  try {
    const [{ rows: grievances }, policyMap] = await Promise.all([
      query('SELECT * FROM grievances'),
      getSlaPolicyMap()
    ]);

    let openCount = 0;
    let escalatedCount = 0;
    let resolvedCount = 0;
    let atRiskCount = 0;
    let breachedCount = 0;
    const byDepartment = {};
    const byStatus = {};

    for (const g of grievances) {
      byStatus[g.status] = (byStatus[g.status] || 0) + 1;
      byDepartment[g.department_code] = (byDepartment[g.department_code] || 0) + 1;

      if (['RESOLVED', 'CLOSED'].includes(g.status)) {
        resolvedCount += 1;
      } else {
        openCount += 1;
        const sla = computeSlaMeta(g, policyMap);
        if (sla.sla_state === 'AT_RISK') atRiskCount += 1;
        if (sla.sla_state === 'BREACHED') breachedCount += 1;
      }
      if (g.status === 'ESCALATED') escalatedCount += 1;
    }

    res.json({
      totals: {
        total: grievances.length,
        open: openCount,
        escalated: escalatedCount,
        resolved: resolvedCount,
        atRisk: atRiskCount,
        breached: breachedCount
      },
      byStatus,
      byDepartment
    });
  } catch (err) {
    next(err);
  }
});

router.get('/hotspots', authenticate, requireRole('OFFICER'), async (_req, res, next) => {
  try {
    const [{ rows: grievances }, policyMap] = await Promise.all([
      query(
        `SELECT g.*, d.name AS department_name
         FROM grievances g
         JOIN departments d ON d.code = g.department_code`
      ),
      getSlaPolicyMap()
    ]);

    const clusterMap = new Map();
    const categoryTotals = {};
    const districtTotals = {};

    for (const g of grievances) {
      categoryTotals[g.category] = (categoryTotals[g.category] || 0) + 1;
      districtTotals[g.district] = (districtTotals[g.district] || 0) + 1;

      const key = `${g.district}::${g.ward}`;
      if (!clusterMap.has(key)) {
        clusterMap.set(key, {
          district: g.district,
          ward: g.ward,
          latitude: g.latitude,
          longitude: g.longitude,
          total: 0,
          open: 0,
          criticalOrBreached: 0,
          categories: {},
          cases: []
        });
      }
      const cluster = clusterMap.get(key);
      cluster.total += 1;
      const sla = computeSlaMeta(g, policyMap);
      if (!['RESOLVED', 'CLOSED'].includes(g.status)) {
        cluster.open += 1;
      }
      if (g.severity === 'CRITICAL' || sla.sla_state === 'BREACHED' || g.status === 'ESCALATED') {
        cluster.criticalOrBreached += 1;
      }
      cluster.categories[g.category] = (cluster.categories[g.category] || 0) + 1;
      cluster.cases.push({
        id: g.id,
        grievance_code: g.grievance_code,
        subject: g.subject,
        status: g.status,
        severity: g.severity,
        sla_state: sla.sla_state
      });
    }

    const hotspots = Array.from(clusterMap.values())
      .map((c) => {
        const sortedCats = Object.entries(c.categories).sort((a, b) => b[1] - a[1]);
        return {
          ...c,
          topCategory: sortedCats[0]?.[0] || 'General',
          intensity: c.criticalOrBreached > 0 ? 'HIGH' : c.total >= 2 ? 'MEDIUM' : 'LOW'
        };
      })
      .sort((a, b) => b.total - a.total || b.criticalOrBreached - a.criticalOrBreached);

    res.json({
      hotspots,
      categoryTotals,
      districtTotals
    });
  } catch (err) {
    next(err);
  }
});

router.get('/sla-policies', authenticate, requireRole('OFFICER'), async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM sla_policies ORDER BY resolution_hours ASC');
    res.json({ policies: rows });
  } catch (err) {
    next(err);
  }
});

router.patch('/sla-policies/:id', authenticate, requireRole('OFFICER'), async (req, res, next) => {
  try {
    const { response_hours, resolution_hours, reminder_threshold_pct, auto_escalate_on_breach } =
      req.body;

    const { rows } = await query(
      `UPDATE sla_policies
       SET response_hours = COALESCE($2, response_hours),
           resolution_hours = COALESCE($3, resolution_hours),
           reminder_threshold_pct = COALESCE($4, reminder_threshold_pct),
           auto_escalate_on_breach = COALESCE($5, auto_escalate_on_breach),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [
        Number(req.params.id),
        response_hours !== undefined ? Number(response_hours) : null,
        resolution_hours !== undefined ? Number(resolution_hours) : null,
        reminder_threshold_pct !== undefined ? Number(reminder_threshold_pct) : null,
        auto_escalate_on_breach !== undefined ? Boolean(auto_escalate_on_breach) : null
      ]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'SLA policy not found.' });
    }

    await logAudit(null, {
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'SLA_POLICY_UPDATED',
      entityType: 'SLA_POLICY',
      entityId: rows[0].severity,
      details: `Updated ${rows[0].severity}: resolution=${rows[0].resolution_hours}h, reminder=${rows[0].reminder_threshold_pct}%, autoEscalate=${rows[0].auto_escalate_on_breach}`
    });

    res.json({ policy: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/sla-sweep', authenticate, requireRole('OFFICER'), async (req, res, next) => {
  try {
    const autoEscalate = req.body?.autoEscalate !== false;
    const summary = await runSlaSweep(req.user, { autoEscalate });
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', authenticate, requireRole('OFFICER'), async (req, res, next) => {
  try {
    const { action, search } = req.query;
    const conditions = [];
    const params = [];

    if (action && action !== 'ALL') {
      params.push(action);
      conditions.push(`action = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      const idx = params.length;
      conditions.push(
        `(LOWER(entity_id) LIKE $${idx} OR LOWER(actor_name) LIKE $${idx} OR LOWER(details) LIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM audit_logs ${whereClause} ORDER BY created_at DESC, id DESC LIMIT 150`,
      params
    );
    res.json({ logs: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
