import React, { useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  Smartphone,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { toast } from 'react-toastify';

interface SecurityCardProps {
  lastLoginAt?: string | null;
}

export const SecurityCard: React.FC<SecurityCardProps> = ({ lastLoginAt }) => {
  const [showPwdMsg, setShowPwdMsg] = useState(false);

  const handlePasswordClick = () => {
    setShowPwdMsg(true);
    toast.info('Password changes are currently managed by your workspace security administrator.');
    setTimeout(() => setShowPwdMsg(false), 5000);
  };

  const formattedLogin = lastLoginAt
    ? new Date(lastLoginAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Current session active';

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          Security & Credentials
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Account authentication and active session monitoring
        </p>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        {/* Password */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/75 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-[#ea580c] dark:text-[#ff7a59] flex items-center justify-center flex-shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Password
              </p>
              <p className="text-[11px] text-slate-500">
                Encrypted with PBKDF2 / SHA-256
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handlePasswordClick}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-hidden focus:ring-2 focus:ring-[#f0512f]/40 transition-colors shadow-2xs"
          >
            <span>Change Password</span>
          </button>
        </div>

        {showPwdMsg && (
          <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 flex items-start gap-2.5 text-xs text-sky-800 dark:text-sky-300">
            <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 flex-shrink-0" />
            <span>
              To modify your account password, request a credential reset with your workspace administrator or IT policy manager.
            </span>
          </div>
        )}

        {/* Two-Factor Authentication */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/75 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Two-Factor Authentication
                </p>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                  Coming Soon
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Authenticator app (TOTP) verification
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled
            title="Two-Factor Authentication configuration will be available in the upcoming security release."
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 cursor-not-allowed opacity-75"
          >
            <span>Configure 2FA</span>
          </button>
        </div>

        {/* Active Session */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/75 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Laptop className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Current Session
                </p>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {formattedLogin}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-mono text-slate-500">
              Web Browser (Desktop)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
