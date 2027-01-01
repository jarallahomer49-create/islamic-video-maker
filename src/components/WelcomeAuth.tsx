import React, { useState } from 'react';
import {
  BookOpen,
  UserRound,
  LogIn,
  UserPlus,
  ArrowRight,
  AlertCircle,
  MailCheck,
} from 'lucide-react';
import type { UiStrings } from '../utils/i18n';
import {
  continueAsGuest,
  createAccount,
  isCloudAuthEnabled,
  login,
  type AuthError,
  type AuthMode,
} from '../utils/authStorage';

interface WelcomeAuthProps {
  ui: UiStrings;
  onDone: (mode: AuthMode, username: string) => void;
}

export const WelcomeAuth: React.FC<WelcomeAuthProps> = ({ ui, onDone }) => {
  const [view, setView] = useState<'choose' | 'account'>('choose');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const errorText = (code: AuthError) =>
    code === 'exists'
      ? ui.authErrorExists
      : code === 'wrong'
      ? ui.authErrorWrong
      : code === 'network'
      ? ui.authErrorNetwork
      : code === 'email'
      ? ui.authErrorEmail
      : code === 'weak'
      ? ui.authErrorWeak
      : code === 'unconfirmed'
      ? ui.authErrorUnconfirmed
      : code === 'rate'
      ? ui.authErrorRate
      : ui.authErrorShort;

  const handleGuest = () => {
    continueAsGuest();
    onDone('guest', '');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    const result =
      mode === 'login'
        ? await login(username, password)
        : await createAccount(username, password);
    setBusy(false);
    if (!result.ok) {
      setError(errorText(result.error));
      return;
    }
    if (result.needsConfirmation) {
      // Supabase emailed a confirmation link; the account works only after it is opened.
      setMode('login');
      setPassword('');
      setNotice(ui.authConfirmSent);
      return;
    }
    onDone('account', result.username);
  };

  return (
    <div
      dir={ui.isArabic ? 'rtl' : 'ltr'}
      className="flex min-h-screen items-center justify-center bg-[#08110D] px-4 py-10 text-[#F4F1EA]"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#1D3028] bg-[#0F1B16] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <img src="/icon.svg" alt="" className="h-16 w-16 rounded-2xl shadow-[0_0_24px_rgba(212,169,79,0.4)]" />
          <h1 className="mt-4 text-lg font-bold sm:text-xl">{ui.welcomeTitle}</h1>
          <p className="mt-2 text-xs leading-relaxed text-[#9BA8A1] sm:text-sm">{ui.welcomeSubtitle}</p>
        </div>

        {view === 'choose' ? (
          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={() => setView('account')}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#1E8A6B] bg-[#14352B] p-4 text-start transition-colors hover:border-[#2FA37F]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1511] text-[#66D1B0]">
                <LogIn className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-[#F4F1EA]">
                  {ui.welcomeLogin} / {ui.welcomeSignup}
                </span>
                <span className="block text-[11px] text-[#9BA8A1]">{ui.cloudLibraryNote}</span>
              </span>
              <ArrowRight className={`h-4 w-4 shrink-0 text-[#9BA8A1] ${ui.isArabic ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleGuest}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#1D3028] bg-[#0B1511] p-4 text-start transition-colors hover:border-[#2A4A3D]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#13221C] text-[#E7C873]">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-[#F4F1EA]">{ui.welcomeGuest}</span>
                <span className="block text-[11px] text-[#9BA8A1]">{ui.welcomeGuestHint}</span>
              </span>
              <ArrowRight className={`h-4 w-4 shrink-0 text-[#9BA8A1] ${ui.isArabic ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-[#7C8B84]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {ui.localLibraryNote}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#1D3028] bg-[#0B1511] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
                  mode === 'login' ? 'bg-[#17785D] text-white' : 'text-[#9BA8A1] hover:text-[#F4F1EA]'
                }`}
              >
                {ui.welcomeLogin}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setNotice('');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
                  mode === 'signup' ? 'bg-[#17785D] text-white' : 'text-[#9BA8A1] hover:text-[#F4F1EA]'
                }`}
              >
                {ui.welcomeSignup}
              </button>
            </div>

            <label className="block text-xs font-semibold text-[#9BA8A1]">
              {isCloudAuthEnabled ? ui.authEmail : ui.authUsername}
              <input
                type={isCloudAuthEnabled ? 'email' : 'text'}
                value={username}
                autoComplete={isCloudAuthEnabled ? 'email' : 'username'}
                dir={isCloudAuthEnabled ? 'ltr' : undefined}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 py-2.5 text-sm font-normal text-[#F4F1EA] outline-none focus:border-[#1E8A6B]"
              />
            </label>

            <label className="block text-xs font-semibold text-[#9BA8A1]">
              {ui.authPassword}
              <input
                type="password"
                value={password}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 py-2.5 text-sm font-normal text-[#F4F1EA] outline-none focus:border-[#1E8A6B]"
              />
            </label>

            {notice ? (
              <p className="flex items-start gap-1.5 rounded-xl border border-[#1E8A6B]/50 bg-[#14352B] px-3 py-2 text-[11px] leading-relaxed text-[#AEE5D2]">
                <MailCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {notice}
              </p>
            ) : null}

            {error ? (
              <p className="flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/40 px-3 py-2 text-[11px] text-red-200">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#17785D] text-sm font-bold text-white transition-colors hover:bg-[#1E8A6B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mode === 'login' ? (
                <LogIn className="h-4 w-4" aria-hidden="true" />
              ) : (
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              )}
              {mode === 'login' ? ui.authLoginSubmit : ui.authSignupSubmit}
            </button>

            <button
              type="button"
              onClick={() => {
                setView('choose');
                setError('');
                setNotice('');
              }}
              className="w-full text-center text-[11px] font-semibold text-[#9BA8A1] hover:text-[#F4F1EA]"
            >
              ← {ui.welcomeGuest}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
