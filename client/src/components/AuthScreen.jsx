import React, { useEffect, useState } from 'react';
import { ShieldCheck, ArrowRight, UserCheck, Building2 } from 'lucide-react';
import { api } from '../api/client';
import { LANGUAGES, ODISHA_LOCATIONS } from '../data/locations';

export function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [email, setEmail] = useState('subhashree.patra@citizen.odisha.in');
  const [password, setPassword] = useState('Demo@1234');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('CITIZEN');
  const [district, setDistrict] = useState('Bhubaneswar');
  const [preferredLanguage, setPreferredLanguage] = useState('or');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .getDemoAccounts()
      .then((res) => setDemoAccounts(res.accounts || []))
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({
              name,
              email,
              phone,
              password,
              role,
              district,
              preferred_language: preferredLanguage
            });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function applyDemoAccount(acct) {
    setMode('login');
    setEmail(acct.email);
    setPassword('Demo@1234');
    setError('');
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] flex flex-col">
      <header className="bg-[#182230] text-white border-b border-slate-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-blue-700 rounded flex items-center justify-center font-mono text-xs font-semibold">
            GF
          </div>
          <div>
            <span className="font-semibold tracking-tight text-sm">GrievanceFlow</span>
            <span className="ml-2 text-xs text-slate-300 border-l border-slate-600 pl-2">
              Team BINGO · Civic Grievance Assistance & Routing Layer
            </span>
          </div>
        </div>
        <span className="text-[11px] font-mono text-slate-300 uppercase tracking-wider">
          CPGRAMS & Jana Sunani Companion
        </span>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Institutional Overview & Demo Directory */}
        <section className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-slate-200 rounded p-6">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              Non-Replacement Governance Layer
            </div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              Multilingual grievance structuring, department routing, and SLA accountability
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              GrievanceFlow operates alongside existing public redressal portals such as{' '}
              <span className="font-medium text-slate-800">CPGRAMS</span> and{' '}
              <span className="font-medium text-slate-800">Odisha&apos;s Jana Sunani</span>. Citizens
              speak or type in regional Indian languages, review structured English briefs before
              consenting, and track official reference IDs against department SLAs.
            </p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-xs">
              <div>
                <div className="font-semibold text-slate-800">1. Voice & Regional Intake</div>
                <p className="text-slate-600 mt-0.5">
                  Odia, Hindi, Bengali, Tamil, Telugu, and English translated while preserving the
                  citizen&apos;s original statement.
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-800">2. Dual Portal Handoff</div>
                <p className="text-slate-600 mt-0.5">
                  Supports Mock Authorized Submission or copy-ready Assisted Portal Hand-off with
                  official ID linking.
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-800">3. Officer Triage & SLAs</div>
                <p className="text-slate-600 mt-0.5">
                  Duplicate detection, ward hotspot mapping, configurable SLA reminders, and full
                  audit trails.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Quick-Fill Demo Accounts (Password: <code className="font-mono">Demo@1234</code>)
              </span>
              <span className="text-[11px] text-slate-500">Click any row to populate sign-in</span>
            </div>
            <div className="divide-y divide-slate-200">
              {demoAccounts.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => applyDemoAccount(acct)}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {acct.role === 'OFFICER' ? (
                      <Building2 className="w-4 h-4 text-blue-700 shrink-0" />
                    ) : (
                      <UserCheck className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{acct.name}</div>
                      <div className="text-xs font-mono text-slate-500 truncate">{acct.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-500">{acct.district}</span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 border rounded uppercase ${
                        acct.role === 'OFFICER'
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-stone-100 text-stone-700 border-stone-300'
                      }`}
                    >
                      {acct.role}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Sign In / Sign Up Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded p-6">
          <div className="flex border-b border-slate-200 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`pb-2.5 pr-4 text-sm font-semibold border-b-2 transition-colors ${
                mode === 'login'
                  ? 'border-blue-700 text-blue-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`pb-2.5 px-4 text-sm font-semibold border-b-2 transition-colors ${
                mode === 'register'
                  ? 'border-blue-700 text-blue-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3 py-2 text-xs bg-red-50 border border-red-200 text-red-800 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Biswajit Nayak"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="CITIZEN">Citizen</option>
                      <option value="OFFICER">Public Officer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-blue-600"
                    >
                      {Object.keys(ODISHA_LOCATIONS).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91-94370-00000"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Preferred Language
                    </label>
                    <select
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-blue-600"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-medium py-2.5 px-4 rounded flex items-center justify-center gap-2 transition-colors"
            >
              <span>{loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
