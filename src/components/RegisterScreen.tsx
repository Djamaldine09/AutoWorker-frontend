import axios from 'axios';
import { AlertCircle, ArrowRight, Store, UserPlus } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

interface RegisterScreenProps {
  onRegister: (input: {
    name: string;
    email: string;
    password: string;
    shopName: string;
  }) => Promise<void>;
  error: string | null;
  loading: boolean;
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return error instanceof Error ? error.message : 'Impossible de créer le compte.';
}

export function RegisterScreen({ onRegister, error, loading }: RegisterScreenProps) {
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (password !== confirmation) {
      setFormError('Les mots de passe ne correspondent pas.');
      return;
    }

    try {
      await onRegister({ name, shopName, email, password });
    } catch (registerError) {
      setFormError(getErrorMessage(registerError));
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8fc] px-5 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
        <span className="grid size-12 place-items-center rounded-2xl bg-violet-50 text-violet-700">
          <UserPlus size={21} />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
          Standardiste · Espace boutique
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Créer votre compte
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Inscrivez votre boutique et accédez immédiatement à votre espace propriétaire.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Votre nom
            </span>
            <input
              required
              maxLength={100}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Nom de la boutique
            </span>
            <span className="relative block">
              <Store
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                required
                maxLength={120}
                autoComplete="organization"
                value={shopName}
                onChange={(event) => setShopName(event.target.value)}
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Adresse e-mail
            </span>
            <input
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              placeholder="vous@exemple.com"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Mot de passe
              </span>
              <input
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Confirmation
              </span>
              <input
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">
            Le mot de passe doit contenir au moins 12 caractères.
          </p>

          {(formError || error) && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle size={16} />
              {formError || error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet-200 transition hover:bg-violet-800 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? 'Création du compte…' : 'Créer mon compte'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Vous avez déjà un compte ?{' '}
          <a href="/" className="font-semibold text-violet-700 hover:text-violet-900">
            Se connecter
          </a>
        </p>
      </section>
    </main>
  );
}
