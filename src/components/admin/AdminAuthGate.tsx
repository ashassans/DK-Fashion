import { useState, type ReactNode } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { navigate } from '../../lib/router';
import type { AuthUser } from '../../types/store';

interface AdminAuthGateProps {
  initialized: boolean;
  onAuthenticated: (user: AuthUser) => void;
  logoText: string;
}

export function AdminAuthGate({
  initialized,
  onAuthenticated,
  logoText,
}: AdminAuthGateProps): ReactNode {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const endpoint = initialized ? '/api/auth/login' : '/api/auth/setup';
    const body = initialized
      ? { email: email.trim(), password }
      : { name: name.trim(), email: email.trim(), password };

    const res = await apiRequest<{ user: AuthUser }>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });

    setSubmitting(false);
    if (res.success && res.data?.user) {
      onAuthenticated(res.data.user);
    } else {
      const detail = res.errors?.map((er) => er.message).join(' ');
      setError(detail || res.message || 'Authentication failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#0F0F0E] text-[#141413] dark:text-[#F2F0EC] flex flex-col justify-between px-4 py-8">
      <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#6B645A] hover:text-[#141413] dark:hover:text-[#F2F0EC]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Storefront</span>
        </button>
        <span className="font-editorial text-lg tracking-[0.06em]">{logoText}</span>
      </div>

      <main className="w-full max-w-md mx-auto my-auto py-12">
        <div className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
              <Lock className="w-3.5 h-3.5" />
              <span>{initialized ? 'Admin Sign In' : 'First-Run Admin Setup'}</span>
            </div>
            <h1 className="font-editorial text-3xl">
              {initialized ? 'Console Access' : 'Claim Admin Account'}
            </h1>
            <p className="text-sm text-[#5F5A52] dark:text-[#A8A29A] leading-relaxed">
              {initialized
                ? 'Sign in with your administrator credentials. Public registration is disabled.'
                : 'No administrator exists yet. Create the first admin password to lock setup permanently and enter the console.'}
            </p>
          </div>

          {error && (
            <div className="p-3 text-xs border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2B1414] text-[#991B1B] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!initialized && (
              <label className="block space-y-1.5">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
                  Full Name
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Store Administrator"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
                />
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
                Admin Email
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@maisonkala.demo"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
                Password {initialized ? '' : '(min 8 chars)'}
              </span>
              <input
                type="password"
                required
                minLength={initialized ? 1 : 8}
                autoComplete={initialized ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs font-medium uppercase tracking-[0.14em] hover:opacity-85 disabled:opacity-50 transition-opacity"
            >
              {submitting
                ? 'Verifying…'
                : initialized
                ? 'Sign In'
                : 'Initialize Admin & Enter'}
            </button>
          </form>
        </div>
      </main>

      <p className="text-center text-xs text-[#6B645A] dark:text-[#8E8880]">
        Protected with scrypt password hashing and HttpOnly session cookies.
      </p>
    </div>
  );
}
