import axios from 'axios';
import { AlertCircle, CheckCircle2, KeyRound, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

interface InvitationAcceptanceProps {
  token: string;
  onAccept: (input: { token: string; name: string; password: string }) => Promise<void>;
}

function messageFrom(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return 'Impossible de valider cette invitation.';
}

export function InvitationAcceptance({ token, onAccept }: InvitationAcceptanceProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await onAccept({ token, name, password });
    } catch (acceptError) {
      setError(messageFrom(acceptError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8fc] px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
        <span className="grid size-12 place-items-center rounded-2xl bg-violet-50 text-violet-700">
          <Sparkles size={21} />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
          Invitation Standardiste
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Activez votre compte
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Choisissez votre nom et un mot de passe d’au moins 12 caractères.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Nom complet
            </span>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Nouveau mot de passe
            </span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Confirmer le mot de passe
            </span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>

          {error && (
            <p role="alert" className="flex items-center gap-2 text-sm text-rose-700">
              <AlertCircle size={16} />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:opacity-60"
          >
            {loading ? 'Activation…' : 'Activer mon compte'}
            {!loading && <KeyRound size={16} />}
          </button>
        </form>

        <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle2 size={14} />
          Cette invitation est à usage unique et expire après 72 heures.
        </div>
      </section>
    </main>
  );
}
