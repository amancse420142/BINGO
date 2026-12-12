import React, { useEffect, useState } from 'react';
import {
  LayoutList,
  MapPin,
  Clock,
  FileText,
  Search,
  Play,
  Save
} from 'lucide-react';
import { api } from '../api/client';
import { ODISHA_LOCATIONS, formatDateTime, formatRemainingSla } from '../data/locations';
import { CivicMap } from './CivicMap';
import { GrievanceDetailView } from './GrievanceDetailView';
import { SeverityBadge, SlaBadge, StatusBadge } from './StatusBadge';

export function OfficerWorkspace({ user }) {
  const [activeTab, setActiveTab] = useState('queue'); // 'queue' | 'hotspots' | 'sla' | 'audit'
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [grievances, setGrievances] = useState([]);
  const [hotspotsData, setHotspotsData] = useState({ hotspots: [], categoryTotals: {}, districtTotals: {} });
  const [policies, setPolicies] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Queue filters
  const [filters, setFilters] = useState({
    status: 'ALL',
    department: 'ALL',
    district: 'ALL',
    sla_state: 'ALL',
    search: ''
  });

  // Hotspot & Audit states
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [selectedCode, setSelectedCode] = useState(null);
  const [sweepResult, setSweepResult] = useState(null);
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditSearch, setAuditSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [policySavedMsg, setPolicySavedMsg] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [deptRes, statsRes, listRes, hsRes, polRes, auditRes] = await Promise.all([
        api.getDepartments(),
        api.getOfficerStats(),
        api.listGrievances(filters),
        api.getHotspots(),
        api.getSlaPolicies(),
        api.getAuditLogs({ action: auditActionFilter, search: auditSearch })
      ]);
      setDepartments(deptRes.departments || []);
      setStats(statsRes);
      setGrievances(listRes.grievances || []);
      setHotspotsData(hsRes);
      if (!selectedHotspot && hsRes.hotspots?.length > 0) {
        setSelectedHotspot(hsRes.hotspots[0]);
      }
      setPolicies(polRes.policies || []);
      setAuditLogs(auditRes.logs || []);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [filters.status, filters.department, filters.district, filters.sla_state, auditActionFilter]);

  async function handleRunSweep() {
    const res = await api.runSlaSweep({ autoEscalate: true });
    setSweepResult(res);
    await loadAll();
  }

  async function handleSavePolicy(policy) {
    await api.updateSlaPolicy(policy.id, {
      response_hours: policy.response_hours,
      resolution_hours: policy.resolution_hours,
      reminder_threshold_pct: policy.reminder_threshold_pct,
      auto_escalate_on_breach: policy.auto_escalate_on_breach
    });
    setPolicySavedMsg(`Saved SLA policy for ${policy.severity}.`);
    setTimeout(() => setPolicySavedMsg(''), 2500);
    await loadAll();
  }

  function updatePolicyField(id, field, value) {
    setPolicies((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }

  if (selectedCode) {
    return (
      <GrievanceDetailView
        grievanceCode={selectedCode}
        user={user}
        departments={departments}
        onBack={() => setSelectedCode(null)}
        onSelectGrievance={(code) => setSelectedCode(code)}
        onUpdated={loadAll}
      />
    );
  }

  const totals = stats?.totals || { total: 0, open: 0, escalated: 0, resolved: 0, atRisk: 0, breached: 0 };
  const maxCategoryCount = Math.max(1, ...Object.values(hotspotsData.categoryTotals || { _: 1 }));

  return (
    <div className="space-y-4">
      {/* Compact Institutional KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: 'Total Grievances', value: totals.total, tone: 'text-slate-900' },
          { label: 'Active Open', value: totals.open, tone: 'text-blue-800' },
          { label: 'SLA At Risk', value: totals.atRisk, tone: 'text-amber-700' },
          { label: 'SLA Breached', value: totals.breached, tone: 'text-red-700' },
          { label: 'Escalated', value: totals.escalated, tone: 'text-red-800' },
          { label: 'Resolved / Closed', value: totals.resolved, tone: 'text-emerald-800' }
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded px-3.5 py-2.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
              {kpi.label}
            </div>
            <div className={`text-xl font-semibold tabular-nums mt-0.5 ${kpi.tone}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'queue', label: 'Queue & Triage', icon: LayoutList },
            { id: 'hotspots', label: 'Hotspot Insights & Map', icon: MapPin },
            { id: 'sla', label: 'SLA Policies & Sweep', icon: Clock },
            { id: 'audit', label: 'Audit Log', icon: FileText }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border transition-colors ${
                  activeTab === t.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={handleRunSweep}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-800 hover:bg-blue-900 text-white rounded"
        >
          <Play className="w-3.5 h-3.5" /> Run SLA Reminder &amp; Breach Sweep
        </button>
      </div>

      {sweepResult && (
        <div className="bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-950 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong>SLA Sweep Completed:</strong> Scanned {sweepResult.scanned} open cases ·{' '}
            {sweepResult.remindersTriggered} threshold reminder(s) dispatched ·{' '}
            {sweepResult.breachesFlagged} SLA breach(es) detected · {sweepResult.autoEscalated}{' '}
            case(s) auto-escalated.
          </div>
          <button
            type="button"
            onClick={() => setSweepResult(null)}
            className="text-[11px] underline text-blue-800"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: QUEUE & TRIAGE */}
      {activeTab === 'queue' && (
        <div className="bg-white border border-slate-200 rounded overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadAll();
              }}
              className="lg:col-span-2 flex gap-1.5"
            >
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                  placeholder="Search ID, portal ref, subject, ward..."
                  className="w-full pl-8 pr-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
              <button
                type="submit"
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded hover:bg-slate-100"
              >
                Go
              </button>
            </form>

            <select
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="ROUTED">ROUTED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="ESCALATED">ESCALATED</option>
              <option value="REOPENED">REOPENED</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </select>

            <select
              value={filters.department}
              onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={filters.district}
              onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value }))}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
            >
              <option value="ALL">All Districts</option>
              {Object.keys(ODISHA_LOCATIONS).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={filters.sla_state}
              onChange={(e) => setFilters((f) => ({ ...f, sla_state: e.target.value }))}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
            >
              <option value="ALL">All SLA States</option>
              <option value="BREACHED">BREACHED</option>
              <option value="AT_RISK">AT_RISK</option>
              <option value="HEALTHY">HEALTHY</option>
              <option value="MET">MET</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Case ID</th>
                  <th className="py-2.5 px-3 font-semibold">Official Ref</th>
                  <th className="py-2.5 px-3 font-semibold">Citizen &amp; Lang</th>
                  <th className="py-2.5 px-3 font-semibold">Subject &amp; Ward</th>
                  <th className="py-2.5 px-3 font-semibold">Department</th>
                  <th className="py-2.5 px-3 font-semibold">Severity</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">SLA Countdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      Loading officer queue...
                    </td>
                  </tr>
                ) : grievances.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      No grievances match active filters.
                    </td>
                  </tr>
                ) : (
                  grievances.map((g) => (
                    <tr
                      key={g.grievance_code}
                      onClick={() => setSelectedCode(g.grievance_code)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono font-semibold text-blue-800 tabular-nums whitespace-nowrap">
                        {g.grievance_code}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {g.official_reference_id || (
                          <span className="text-slate-400 italic">Unlinked</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="text-slate-800 font-medium">{g.citizen_name}</div>
                        <div className="text-[11px] font-mono text-slate-500 uppercase">
                          lang: {g.source_language}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 max-w-xs">
                        <div className="font-medium text-slate-900 truncate">{g.subject}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {g.ward}, {g.district}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {g.department_name}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <SeverityBadge severity={g.severity} />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusBadge status={g.status} />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <SlaBadge
                          slaState={g.sla?.sla_state}
                          label={
                            ['RESOLVED', 'CLOSED'].includes(g.status)
                              ? g.sla?.sla_state
                              : formatRemainingSla(g.sla?.remaining_minutes)
                          }
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: HOTSPOTS & GEO INSIGHTS */}
      {activeTab === 'hotspots' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <CivicMap
              mode="hotspot"
              hotspots={hotspotsData.hotspots}
              selectedHotspot={selectedHotspot}
              onSelectHotspot={(h) => setSelectedHotspot(h)}
            />

            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-700">
                Ward &amp; District Hotspot Clusters
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                    <th className="py-2 px-3">District / Ward</th>
                    <th className="py-2 px-3">Top Category</th>
                    <th className="py-2 px-3 text-right">Total</th>
                    <th className="py-2 px-3 text-right">Open</th>
                    <th className="py-2 px-3 text-right">Critical/Breach</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {hotspotsData.hotspots.map((h) => (
                    <tr
                      key={`${h.district}-${h.ward}`}
                      onClick={() => setSelectedHotspot(h)}
                      className={`cursor-pointer hover:bg-slate-50 ${
                        selectedHotspot?.ward === h.ward && selectedHotspot?.district === h.district
                          ? 'bg-blue-50/70'
                          : ''
                      }`}
                    >
                      <td className="py-2 px-3">
                        <div className="font-medium text-slate-900">{h.ward}</div>
                        <div className="text-[11px] text-slate-500">{h.district}</div>
                      </td>
                      <td className="py-2 px-3 text-slate-700">{h.topCategory}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                        {h.total}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{h.open}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-red-700 font-semibold">
                        {h.criticalOrBreached}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Selected Hotspot Cases */}
            <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
              <div className="border-b border-slate-200 pb-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Selected Ward Cluster
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {selectedHotspot
                    ? `${selectedHotspot.ward}, ${selectedHotspot.district}`
                    : 'Select a cluster on map or table'}
                </div>
              </div>
              {selectedHotspot && (
                <div className="space-y-2">
                  {selectedHotspot.cases.map((c) => (
                    <button
                      key={c.grievance_code}
                      type="button"
                      onClick={() => setSelectedCode(c.grievance_code)}
                      className="w-full text-left border border-slate-200 hover:border-blue-400 rounded p-2.5 text-xs space-y-1 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-blue-800">
                          {c.grievance_code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <SeverityBadge severity={c.severity} />
                          <StatusBadge status={c.status} />
                        </div>
                      </div>
                      <div className="text-slate-800 font-medium">{c.subject}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Category Volume Chart */}
            <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Complaint Volume by Category
              </div>
              <div className="space-y-2.5">
                {Object.entries(hotspotsData.categoryTotals || {})
                  .sort((a, b) => b[1] - a[1])
                  .map(([cat, count]) => (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700">{cat}</span>
                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                          {count}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded overflow-hidden">
                        <div
                          className="h-full bg-blue-700"
                          style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SLA POLICIES & REMINDERS */}
      {activeTab === 'sla' && (
        <div className="bg-white border border-slate-200 rounded overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                Configurable SLA Policies &amp; Escalation Thresholds
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust response/resolution targets and run an immediate SLA sweep across open
                cases.
              </p>
            </div>
            {policySavedMsg && (
              <span className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                {policySavedMsg}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-600">
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Response (hrs)</th>
                  <th className="py-2.5 px-3">Resolution (hrs)</th>
                  <th className="py-2.5 px-3">Reminder At (%)</th>
                  <th className="py-2.5 px-3">Escalation Authority</th>
                  <th className="py-2.5 px-3">Auto-Escalate Breach</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {policies.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-3">
                      <SeverityBadge severity={p.severity} />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        min={1}
                        value={p.response_hours}
                        onChange={(e) => updatePolicyField(p.id, 'response_hours', e.target.value)}
                        className="w-20 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        min={1}
                        value={p.resolution_hours}
                        onChange={(e) => updatePolicyField(p.id, 'resolution_hours', e.target.value)}
                        className="w-20 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        min={10}
                        max={99}
                        value={p.reminder_threshold_pct}
                        onChange={(e) =>
                          updatePolicyField(p.id, 'reminder_threshold_pct', e.target.value)
                        }
                        className="w-20 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{p.escalation_level}</td>
                    <td className="py-2.5 px-3">
                      <input
                        type="checkbox"
                        checked={Boolean(p.auto_escalate_on_breach)}
                        onChange={(e) =>
                          updatePolicyField(p.id, 'auto_escalate_on_breach', e.target.checked)
                        }
                        className="rounded border-slate-300"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleSavePolicy(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded"
                      >
                        <Save className="w-3 h-3" /> Save
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOG */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <select
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="ALL">All Audit Actions</option>
                <option value="GRIEVANCE_CREATED">GRIEVANCE_CREATED</option>
                <option value="OFFICIAL_REF_LINKED">OFFICIAL_REF_LINKED</option>
                <option value="STATUS_UPDATED">STATUS_UPDATED</option>
                <option value="SLA_REMINDER_SENT">SLA_REMINDER_SENT</option>
                <option value="GRIEVANCE_ESCALATED">GRIEVANCE_ESCALATED</option>
                <option value="DUPLICATE_FLAGGED">DUPLICATE_FLAGGED</option>
                <option value="GRIEVANCE_REOPENED">GRIEVANCE_REOPENED</option>
                <option value="FEEDBACK_SUBMITTED">FEEDBACK_SUBMITTED</option>
              </select>
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search case ID, actor, details..."
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded w-56"
              />
              <button
                type="button"
                onClick={loadAll}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded hover:bg-slate-100"
              >
                Filter
              </button>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Showing {auditLogs.length} immutable events
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-600">
                  <th className="py-2 px-3">Timestamp</th>
                  <th className="py-2 px-3">Actor</th>
                  <th className="py-2 px-3">Action</th>
                  <th className="py-2 px-3">Entity</th>
                  <th className="py-2 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className="font-medium text-slate-800">{log.actor_name}</span>{' '}
                      <span className="text-[11px] font-mono text-slate-500">({log.actor_role})</span>
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-2 px-3 font-mono text-blue-800 whitespace-nowrap">
                      {log.entity_id}
                    </td>
                    <td className="py-2 px-3 text-slate-600">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
