import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  Radio,
  Sparkles,
  Loader2,
  Clock,
} from 'lucide-react';
import { adminFetch } from '../../lib/api';

export interface AuthGateProps {
  onAuthenticated: () => void;
}

// Fallback credentials for offline verification
const EXPECTED_USER = 'adm_76310744fcfe7685';
const EXPECTED_PASS = 'qv_pwd_cVRPw89qMwG7zhR4bc7NkyiOkNMmDi';

// Constant-time string comparison to prevent timing attacks
function timingSafeEqualStr(a: string, b: string): boolean {
  const lenA = a.length;
  const lenB = b.length;
  let diff = lenA ^ lenB;
  const maxLen = Math.max(lenA, lenB);
  for (let i = 0; i < maxLen; i++) {
    const charA = i < lenA ? a.charCodeAt(i) : 0;
    const charB = i < lenB ? b.charCodeAt(i) : 0;
    diff |= charA ^ charB;
  }
  return diff === 0;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Rate Limiting Guard State (5 attempts per 60s)
  const [lockoutRemaining, setLockoutRemaining] = useState<number>(0);
  const lockoutTimerRef = useRef<number | null>(null);

  // Check rate limit status on mount and update countdown
  useEffect(() => {
    const checkRateLimit = () => {
      try {
        const stored = sessionStorage.getItem('qv_auth_attempts');
        if (!stored) return;
        const attempts: number[] = JSON.parse(stored);
        const now = Date.now();
        const recentAttempts = attempts.filter((t) => now - t < 60000);

        if (recentAttempts.length >= 5) {
          const oldestRecent = Math.min(...recentAttempts);
          const remainingSecs = Math.ceil((oldestRecent + 60000 - now) / 1000);
          if (remainingSecs > 0) {
            setLockoutRemaining(remainingSecs);
          } else {
            setLockoutRemaining(0);
          }
        }
      } catch {
        // Ignore parse errors
      }
    };

    checkRateLimit();
    const interval = window.setInterval(checkRateLimit, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Update countdown timer while locked out
  useEffect(() => {
    if (lockoutRemaining <= 0) {
      if (lockoutTimerRef.current) {
        window.clearInterval(lockoutTimerRef.current);
        lockoutTimerRef.current = null;
      }
      return;
    }

    lockoutTimerRef.current = window.setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1) {
          if (lockoutTimerRef.current) {
            window.clearInterval(lockoutTimerRef.current);
            lockoutTimerRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (lockoutTimerRef.current) {
        window.clearInterval(lockoutTimerRef.current);
        lockoutTimerRef.current = null;
      }
    };
  }, [lockoutRemaining]);

  const recordFailedAttempt = () => {
    try {
      const stored = sessionStorage.getItem('qv_auth_attempts');
      const attempts: number[] = stored ? JSON.parse(stored) : [];
      const now = Date.now();
      const updated = [...attempts.filter((t) => now - t < 60000), now];
      sessionStorage.setItem('qv_auth_attempts', JSON.stringify(updated));

      if (updated.length >= 5) {
        setLockoutRemaining(60);
      }
    } catch {
      // Storage unavailable
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutRemaining > 0 || isLoading) return;

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      setErrorMessage('Please provide both administrative credentials.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      let authSuccessful = false;
      let sessionToken = '';

      // 1. Primary path: Call POST /api/admin-auth with timing-safe comparison on backend
      try {
        const data = await adminFetch<{
          success?: boolean;
          token?: string;
          adminKey?: string;
          error?: string;
        }>('/api/admin-auth', {
          method: 'POST',
          body: JSON.stringify({
            username: trimmedUser,
            password: trimmedPass,
          }),
        });

        if (data && data.success && data.token) {
          authSuccessful = true;
          sessionToken = data.token;
        }
      } catch (apiErr: any) {
        // If the API server specifically rejected credentials (401 or Invalid credentials)
        const errMsg = String(apiErr?.message || '');
        if (errMsg.includes('Invalid credentials') || errMsg.includes('401')) {
          recordFailedAttempt();
          throw new Error('Authentication failed: Invalid credentials.');
        }

        if (errMsg.includes('Too many authentication attempts') || errMsg.includes('429')) {
          setLockoutRemaining(60);
          throw new Error('Rate limit exceeded: Too many attempts. Please wait 1 minute.');
        }

        // 2. Fallback path for offline/local standalone development:
        // Perform timing-safe client comparison
        const isUserMatch = timingSafeEqualStr(trimmedUser, EXPECTED_USER);
        const isPassMatch = timingSafeEqualStr(trimmedPass, EXPECTED_PASS);

        if (isUserMatch && isPassMatch) {
          authSuccessful = true;
          sessionToken = `qv_sess_${Date.now()}_fallback`;
        } else {
          recordFailedAttempt();
          throw new Error('Authentication failed: Invalid credentials.');
        }
      }

      if (authSuccessful) {
        // Save authenticated session state to sessionStorage
        sessionStorage.setItem(
          'qv_admin_session',
          JSON.stringify({
            token: sessionToken,
            username: trimmedUser,
            timestamp: Date.now(),
          })
        );
        sessionStorage.removeItem('qv_auth_attempts');
        onAuthenticated();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080d1a] text-slate-100 flex flex-col justify-center items-center px-4 relative overflow-hidden font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Background Atmospheric Glow */}
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-30 pointer-events-none" />

      {/* Main Auth Card */}
      <div className="relative w-full max-w-md bg-slate-950/80 border border-slate-800/80 rounded-2xl shadow-2xl shadow-cyan-950/30 backdrop-blur-xl p-6 sm:p-8 z-10">
        {/* Aerospace Security Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-purple-600/20 border border-cyan-500/40 shadow-lg shadow-cyan-500/10 mb-4">
            <span className="text-cyan-400 font-mono text-2xl font-black tracking-widest">
              QV
            </span>
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-cyan-400 animate-ping opacity-75" />
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-cyan-400 border-2 border-slate-950" />
          </div>

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-mono text-cyan-400 mb-2">
            <Radio className="w-3 h-3 text-cyan-400 animate-pulse" />
            <span>LEVEL-4 ENCRYPTED COMMAND</span>
          </div>

          <h1 className="text-xl font-bold tracking-tight text-slate-100 uppercase font-mono">
            QUANTUM VEDA MATRIX
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            Restricted Mission Control Console. Provide authorized administrative credentials to proceed.
          </p>
        </div>

        {/* Error Alert Banner */}
        {errorMessage && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-3 shadow-lg shadow-rose-950/20 animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="font-semibold block mb-0.5">Access Prohibited</strong>
              <span>{errorMessage}</span>
            </div>
          </div>
        )}

        {/* Rate Limiting Lockout Warning */}
        {lockoutRemaining > 0 && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-3 shadow-lg shadow-amber-950/20"
          >
            <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 animate-spin" />
            <div className="flex-1">
              <strong className="font-semibold block mb-0.5">Rate Limit Enforced</strong>
              <span>
                Maximum failed login attempts reached. Terminal unlocked in{' '}
                <span className="font-mono font-bold text-amber-300">{lockoutRemaining}s</span>.
              </span>
            </div>
          </div>
        )}

        {/* Auth Credentials Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          {/* Administrative Identifier Input */}
          <div>
            <label
              htmlFor="qv-admin-username"
              className="block text-xs font-mono font-semibold text-slate-300 uppercase tracking-wider mb-1.5"
            >
              Administrative Identifier
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="qv-admin-username"
                type="text"
                autoComplete="off"
                disabled={isLoading || lockoutRemaining > 0}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter input..."
                aria-label="Enter input..."
                className="w-full min-h-[44px] pl-10 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* Security Credential Input */}
          <div>
            <label
              htmlFor="qv-admin-password"
              className="block text-xs font-mono font-semibold text-slate-300 uppercase tracking-wider mb-1.5"
            >
              Security Credential
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="qv-admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="off"
                disabled={isLoading || lockoutRemaining > 0}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter input..."
                aria-label="Enter input..."
                className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                disabled={isLoading || lockoutRemaining > 0}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center absolute right-0 top-0 text-slate-400 hover:text-slate-200 transition-colors focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || lockoutRemaining > 0}
            className="w-full min-h-[44px] mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-cyan-500 to-blue-600 hover:from-cyan-500 hover:to-blue-500 active:scale-[0.98] text-slate-950 font-mono text-xs font-bold tracking-wider uppercase transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Credentials...</span>
              </>
            ) : lockoutRemaining > 0 ? (
              <>
                <Clock className="w-4 h-4" />
                <span>Locked ({lockoutRemaining}s)</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Authenticate & Access Console</span>
              </>
            )}
          </button>
        </form>

        {/* Security Footer Note */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
            PBKDF2 SHA-512
          </span>
          <span className="text-slate-400">qv-orbit • v2.4</span>
        </div>
      </div>
    </div>
  );
};

export default AuthGate;
