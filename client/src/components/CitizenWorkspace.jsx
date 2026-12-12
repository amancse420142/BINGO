import React, { useEffect, useState } from 'react';
import { PlusCircle, ListChecks, Search } from 'lucide-react';
import { api } from '../api/client';
import { formatDateTime, formatRemainingSla } from '../data/locations';
import { CitizenIntake } from './CitizenIntake';
import { GrievanceDetailView } from './GrievanceDetailView';
import { SeverityBadge, SlaBadge, StatusBadge } from './StatusBadge';

export function CitizenWorkspace({ user }) {
  const [tab, setTab] = useState('list'); // 'intake' | 'list'
  const [departments, setDepartments] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState(null);

  async function loadData() {
    setLoading(true);
    try {
      const [deptRes, listRes] = await Promise.all([
        api.getDepartments(),
        api.listGrievances({ search })
      ]);
      setDepartments(deptRes.departments || []);
      setGrievances(listRes.grievances || []);
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSearchSubmit(e) {
    e.preventDefault();
    await loadData();
  }

  if (selectedCode) {
    return (
      <GrievanceDetailView
        grievanceCode={selectedCode}
        user={user}
        departments={departments}
        onBack={() => setSelectedCode(null)}
        onUpdated={loadData}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded border transition-colors ${
              tab === 'list'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            My Grievances &amp; Tracking ({grievances.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('intake')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded border transition-colors ${
              tab === 'intake'
                ? 'bg-blue-800 text-white border-blue-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            New Grievance Assistant (Voice / Text)
          </button>
        </div>

        <div className="text-xs text-slate-500">
          District: <strong className="text-slate-700">{user.district || 'Odisha'}</strong>
        </div>
      </div>

      {tab === 'intake' ? (
        <CitizenIntake
          user={user}
          departments={departments}
          onSubmitted={async (created, opts) => {
            await loadData();
            if (opts?.openDetail && created?.grievance_code) {
              setSelectedCode(created.grievance_code);
            }
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID, official ref, subject, ward..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded hover:bg-slate-100"
              >
                Filter
              </button>
            </form>
            <span className="text-[11px] text-slate-500">
              Click any grievance row to inspect timeline, link official ID, or submit feedback
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Case ID</th>
                  <th className="py-2.5 px-3 font-semibold">Official Portal Ref</th>
                  <th className="py-2.5 px-3 font-semibold">Subject &amp; Ward</th>
                  <th className="py-2.5 px-3 font-semibold">Department</th>
                  <th className="py-2.5 px-3 font-semibold">Severity</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">SLA Window</th>
                  <th className="py-2.5 px-3 font-semibold">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      Loading your grievances...
                    </td>
                  </tr>
                ) : grievances.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      No grievances found. Click &ldquo;New Grievance Assistant&rdquo; to file one.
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
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                        {g.official_reference_id ? (
                          <span className="text-slate-800">{g.official_reference_id}</span>
                        ) : (
                          <span className="text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-[11px]">
                            Link Official ID
                          </span>
                        )}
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
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(g.updated_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
