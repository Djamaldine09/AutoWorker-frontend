import { AlertCircle, ArrowRight, LockKeyhole, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  error: string | null;
  loading: boolean;
}

export function LoginScreen({ onLogin, error, loading }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onLogin(email, password);
  };

  return (
    <main className="grid min-h-screen bg-slate-950 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -left-40 -top-32 size-[520px] rounded-full bg-violet-600/30 blur-3xl" />
        <div className="absolute -bottom-48 right-0 size-[460px] rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-violet-500 text-white">
            <Sparkles size={21} />
          </span>
          <span className="text-lg font-bold tracking-tight">Standardiste</span>
        </div>
        <div className="relative max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-300">
            Commerce conversationnel
          </p>
          <h1 className="mt-5 text-5xl font-bold leading-[1.08] tracking-tight">
            Votre boutique,
            <br />
            toujours à l’écoute.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
            Commandes, inventaire et échanges clients réunis dans un espace de
            gestion simple et sécurisé.
          </p>
        </div>
        <p className="relative text-xs text-slate-500">
          Plateforme de gestion multi-boutiques
        </p>
      </section>

      <section className="flex items-center justify-center bg-[#f7f8fc] px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-9 lg:hidden">
            <span className="grid size-11 place-items-center rounded-2xl bg-violet-700 text-white shadow-lg shadow-violet-200">
              <Sparkles size={21} />
            </span>
            <p className="mt-3 font-bold text-slate-900">Standardiste</p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/40 sm:p-9">
            <span className="grid size-12 place-items-center rounded-2xl bg-violet-50 text-violet-700">
              <LockKeyhole size={21} />
            </span>
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
              Connexion
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Connectez-vous à votre compte de gestion boutique.
            </p>

            <form onSubmit={submit} className="mt-7 space-y-5">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Adresse e-mail
                </span>
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                  placeholder="vous@exemple.com"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Mot de passe
                </span>
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                  placeholder="Votre mot de passe"
                />
              </label>

              {error && (
                <p
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
                >
                  <AlertCircle size={16} />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet-200 transition hover:bg-violet-800 disabled:cursor-wait disabled:opacity-60"
              >
                {loading ? 'Connexion…' : 'Se connecter'}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>
          </div>
          <p className="mt-5 text-center text-sm text-slate-500">
            Pas encore de compte ?{' '}
            <a
              href="/register"
              className="font-semibold text-violet-700 hover:text-violet-900"
            >
              Créer un compte boutique
            </a>
          </p>
          <p className="mt-6 text-center text-xs text-slate-400">
            Accès sécurisé à votre espace boutique.
          </p>
        </div>
      </section>
    </main>
  );
}
