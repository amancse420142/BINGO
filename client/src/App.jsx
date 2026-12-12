import React, { useEffect, useState } from 'react';
import { LogOut, Shield, User } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api/client';
import { AuthScreen } from './components/AuthScreen';
import { CitizenWorkspace } from './components/CitizenWorkspace';
import { OfficerWorkspace } from './components/OfficerWorkspace';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  function handleAuthenticated(token, authedUser) {
    setStoredToken(token);
    setUser(authedUser);
  }

  function handleLogout() {
    setStoredToken('');
    setUser(null);
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center text-xs font-mono text-slate-600">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] flex flex-col">
      <header className="bg-[#182230] text-white border-b border-slate-800 px-4 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-blue-700 rounded flex items-center justify-center font-mono text-xs font-semibold">
              GF
            </div>
            <div>
              <span className="font-semibold tracking-tight text-sm">GrievanceFlow</span>
              <span className="hidden sm:inline ml-2 text-xs text-slate-300 border-l border-slate-600 pl-2">
                {user.role === 'OFFICER'
                  ? 'Civic Operations, SLA & Escalation Console'
                  : 'Multilingual Citizen Grievance Assistant'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 px-2.5 py-1 rounded">
              {user.role === 'OFFICER' ? (
                <Shield className="w-3.5 h-3.5 text-blue-400" />
              ) : (
                <User className="w-3.5 h-3.5 text-slate-300" />
              )}
              <span className="font-medium">{user.name}</span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-700 text-slate-200">
                {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-200 hover:text-white border border-slate-700 hover:border-slate-500 rounded transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">
        {user.role === 'OFFICER' ? (
          <OfficerWorkspace user={user} />
        ) : (
          <CitizenWorkspace user={user} />
        )}
      </main>
    </div>
  );
}
