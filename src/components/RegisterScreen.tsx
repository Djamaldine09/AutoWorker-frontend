import axios from 'axios';
import { AlertCircle, LockKeyhole } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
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

  const inputClass = 'block h-12 w-full min-w-0 rounded-lg border border-[#deded8] bg-white px-3.5 text-base text-[#171914] outline-none transition placeholder:text-[#93958e] hover:border-[#a6a9a0] focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba] disabled:opacity-60';

  return (
    <main className="flex min-h-screen flex-col bg-white text-[#171914] sm:bg-[#f5f6f2]">
      <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-12">
        <section aria-labelledby="register-title" className="w-full min-w-0 max-w-[460px] sm:rounded-2xl sm:border sm:border-[#e4e6df] sm:bg-white sm:p-10 sm:shadow-[0_12px_40px_rgba(21,26,16,0.06)]">
          {/* Keep the original transparent PNG intact; only its empty margins
              are clipped in this responsive logo container. */}
          <div className="relative mx-auto mb-8 aspect-[5/2] w-full max-w-[240px] overflow-hidden sm:max-w-[265px]">
            <img
              src={import.meta.env.BASE_URL + 'file_00000000c8f08211a259ee75b05a806e.png'}
              alt="AutoWorker"
              width={1254}
              height={1254}
              className="absolute left-1/2 top-1/2 h-auto w-[125%] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
            />
          </div>

          <header className="text-center">
            <h1 id="register-title" className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[30px]">
              Créer votre compte
            </h1>
            <p className="mx-auto mt-2 max-w-[320px] text-sm leading-6 text-[#62665d]">
              Inscrivez votre boutique et accédez à votre espace propriétaire.
            </p>
          </header>

          <form onSubmit={submit} aria-busy={loading} className="mt-8 space-y-5">
            <div>
              <label htmlFor="register-name" className="mb-2 block text-sm font-medium">Votre nom</label>
              <input id="register-name" name="name" required maxLength={100} autoComplete="name" disabled={loading} value={name} onChange={event => setName(event.target.value)} className={inputClass} placeholder="Votre nom complet" />
            </div>
            <div>
              <label htmlFor="register-shop" className="mb-2 block text-sm font-medium">Nom de la boutique</label>
              <input id="register-shop" name="shopName" required maxLength={120} autoComplete="organization" disabled={loading} value={shopName} onChange={event => setShopName(event.target.value)} className={inputClass} placeholder="Le nom de votre boutique" />
            </div>
            <div>
              <label htmlFor="register-email" className="mb-2 block text-sm font-medium">Adresse e-mail</label>
              <input id="register-email" name="email" type="email" required maxLength={254} autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} disabled={loading} value={email} onChange={event => setEmail(event.target.value)} className={inputClass} placeholder="vous@exemple.com" />
            </div>
            <div>
              <label htmlFor="register-password" className="mb-2 block text-sm font-medium">Mot de passe</label>
              <div className="relative">
                <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} required minLength={12} maxLength={72} autoComplete="new-password" autoCapitalize="none" spellCheck={false} disabled={loading} aria-describedby="register-password-help" value={password} onChange={event => setPassword(event.target.value)} className={inputClass + ' pr-24'} placeholder="Votre mot de passe" />
                <button type="button" disabled={loading} aria-controls="register-password" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword(visible => !visible)}
                  className="absolute inset-y-0 right-1 flex min-w-[76px] items-center justify-center rounded-md px-2 text-xs font-medium text-[#52584c] hover:text-[#171914] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#56721b] disabled:opacity-60">
                  {showPassword ? 'Masquer' : 'Afficher'}
                </button>
              </div>
              <p id="register-password-help" className="mt-2 text-xs leading-5 text-[#62665d]">Le mot de passe doit contenir au moins 12 caractères.</p>
            </div>
            <div>
              <label htmlFor="register-confirmation" className="mb-2 block text-sm font-medium">Confirmer le mot de passe</label>
              <div className="relative">
                <input id="register-confirmation" name="confirmation" type={showConfirmation ? 'text' : 'password'} required minLength={12} maxLength={72} autoComplete="new-password" autoCapitalize="none" spellCheck={false} disabled={loading} value={confirmation} onChange={event => setConfirmation(event.target.value)} className={inputClass + ' pr-24'} placeholder="Confirmez votre mot de passe" />
                <button type="button" disabled={loading} aria-controls="register-confirmation" aria-label={showConfirmation ? 'Masquer la confirmation' : 'Afficher la confirmation'} onClick={() => setShowConfirmation(visible => !visible)}
                  className="absolute inset-y-0 right-1 flex min-w-[76px] items-center justify-center rounded-md px-2 text-xs font-medium text-[#52584c] hover:text-[#171914] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#56721b] disabled:opacity-60">
                  {showConfirmation ? 'Masquer' : 'Afficher'}
                </button>
              </div>
            </div>
            {(formError || error) && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-3 text-sm leading-5 text-rose-800">
                <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">{formError || error}</span>
              </div>
            )}
            <button type="submit" disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[35px] bg-[#171914] px-4 text-sm font-semibold text-white transition hover:bg-[#30362a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#56721b] disabled:cursor-wait disabled:opacity-60">
              {loading ? (
                <>
                  <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white motion-reduce:animate-none" />
                  Création du compte…
                </>
              ) : 'Créer mon compte'}
            </button>
          </form>

          <div className="mt-7 border-t border-[#eceee7] pt-6 text-center">
            <p className="text-sm leading-6 text-[#62665d]">
              Vous avez déjà un compte ?
            </p>
            <a
              href="/login"
              className="mt-1 inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-bold text-black underline decoration-[#B5F000] decoration-2 underline-offset-4 hover:decoration-[#B5F000] focus-visible:outline-2 focus-visible:outline-[#56721b]"
            >
              Se connecter
            </a>
          </div>
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-5 pb-6 text-xs text-[#666b60] sm:pb-8">
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole size={13} aria-hidden="true" />
          Accès sécurisé
        </span>
        <span>© {new Date().getFullYear()} AutoWorker</span>
      </footer>
    </main>
  );
}
