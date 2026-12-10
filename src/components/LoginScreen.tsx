import { AlertCircle, LockKeyhole } from 'lucide-react';
import { useEffect, useState } from 'react';
import axios from 'axios';
import type { FormEvent } from 'react';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onFacebookLogin: (accessToken: string, credentials?: { email: string; password: string }) => Promise<boolean>;
  error: string | null;
  loading: boolean;
}

export function LoginScreen({ onLogin, onFacebookLogin, error, loading }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [facebookReady, setFacebookReady] = useState(false);
  const [facebookBusy, setFacebookBusy] = useState(false);
  const [facebookToken, setFacebookToken] = useState<string | null>(null);
  const [facebookError, setFacebookError] = useState<string | null>(null);

  useEffect(() => {
    const appId = import.meta.env.VITE_META_APP_ID?.trim();
    const version = import.meta.env.VITE_META_GRAPH_API_VERSION?.trim() || 'v21.0';
    if (!appId || !/^v\d+\.\d+$/.test(version)) {
      setFacebookError('Facebook Login n’est pas configuré.');
      return;
    }
    let active = true;
    const init = () => {
      if (!active || !window.FB) return;
      window.FB.init({ appId, cookie: true, xfbml: false, version });
      setFacebookReady(true);
    };
    const fail = () => { if (active) setFacebookError('Impossible de charger Facebook.'); };
    window.fbAsyncInit = init;
    let script = document.getElementById('facebook-jssdk') as HTMLScriptElement | null;
    if (window.FB) init();
    else {
      if (!script) {
        script = document.createElement('script');
        script.id = 'facebook-jssdk';
        script.src = 'https://connect.facebook.net/fr_FR/sdk.js';
        script.async = true;
        script.defer = true;
        script.addEventListener('error', fail);
        document.body.appendChild(script);
      } else script.addEventListener('error', fail);
      script.addEventListener('load', init);
    }
    return () => {
      active = false;
      script?.removeEventListener('load', init);
      script?.removeEventListener('error', fail);
      if (window.fbAsyncInit === init) window.fbAsyncInit = undefined;
    };
  }, []);

  const completeFacebook = async (token: string, credentials?: { email: string; password: string }) => {
    setFacebookBusy(true);
    setFacebookError(null);
    try {
      const complete = await onFacebookLogin(token, credentials);
      setFacebookToken(complete ? null : token);
    } catch (err) {
      const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
      setFacebookError(typeof message === 'string' ? message : 'Connexion Facebook impossible. Réessayez.');
    } finally {
      setFacebookBusy(false);
    }
  };

  const startFacebook = () => {
    if (!window.FB || !facebookReady || facebookBusy || loading) return;
    setFacebookError(null);
    setFacebookBusy(true);
    try {
      window.FB.login(response => {
        const token = response.authResponse?.accessToken;
        if (!token) {
          setFacebookBusy(false);
          setFacebookError('Connexion Facebook annulée ou refusée.');
          return;
        }
        void completeFacebook(token);
      }, { config_id: '1383007280512340', scope: 'pages_show_list', return_scopes: true, response_type: 'token', override_default_response_type: true } as { scope: string; return_scopes: boolean; config_id: string; response_type: string; override_default_response_type: boolean });
    } catch {
      setFacebookBusy(false);
      setFacebookError('Impossible d’ouvrir la connexion Facebook.');
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || facebookBusy) return;
    if (facebookToken) void completeFacebook(facebookToken, { email, password });
    else void onLogin(email, password);
  };

  const inputClass = 'block h-12 w-full min-w-0 rounded-lg border border-[#deded8] bg-white px-3.5 text-base text-[#171914] outline-none transition placeholder:text-[#93958e] hover:border-[#a6a9a0] focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba] disabled:opacity-60';

  return (
    <main className="flex min-h-screen flex-col bg-white text-[#171914] sm:bg-[#f5f6f2]">
      <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-12">
        <section aria-labelledby="login-title" className="w-full min-w-0 max-w-[460px] sm:rounded-2xl sm:border sm:border-[#e4e6df] sm:bg-white sm:p-10 sm:shadow-[0_12px_40px_rgba(21,26,16,0.06)]">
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
            <h1 id="login-title" className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[30px]">
              Bienvenue
            </h1>
            <p className="mx-auto mt-2 max-w-[320px] text-sm leading-6 text-[#62665d]">
              Connectez-vous pour gérer votre boutique.
            </p>
          </header>

          {facebookToken && (
            <div role="status" className="mt-5 rounded-lg border border-[#d9e9ba] bg-[#f5f9eb] p-3 text-sm leading-5">
              Première connexion Facebook : saisissez vos identifiants AutoWorker ci-dessous pour associer votre compte.
              <button type="button" disabled={facebookBusy || loading} onClick={() => { setFacebookToken(null); setFacebookError(null); }} className="mt-2 block font-semibold underline">Annuler l’association</button>
            </div>
          )}
          {facebookError && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{facebookError}</p>}
          <form onSubmit={submit} aria-busy={loading} className="mt-8 space-y-5">
            <div>
              <label htmlFor="login-email" className="mb-2 block text-sm font-medium">
                Adresse e-mail
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={loading}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
                placeholder="vous@exemple.com"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-2 block text-sm font-medium">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  disabled={loading}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={inputClass + ' pr-24'}
                  placeholder="Votre mot de passe"
                />
                <button
                  type="button"
                  disabled={loading}
                  aria-controls="login-password"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-1 flex min-w-[76px] items-center justify-center rounded-md px-2 text-xs font-medium text-[#52584c] hover:text-[#171914] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#56721b] disabled:opacity-60"
                >
                  {showPassword ? 'Masquer' : 'Afficher'}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-3 text-sm leading-5 text-rose-800"
              >
                <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[35px] bg-[#171914] px-4 text-sm font-semibold text-white transition hover:bg-[#30362a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#56721b] disabled:cursor-wait disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white motion-reduce:animate-none" />
                  Connexion…
                </>
              ) : (
                <>
                  {facebookToken ? 'Associer et se connecter' : 'Se connecter'}
                </>
              )}
            </button>
          </form>

          <div className="mt-6" aria-label="Connexion avec un réseau social">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-[#eceee7]" />
              <span className="shrink-0 text-xs text-[#62665d]">ou continuer avec</span>
              <span className="h-px flex-1 bg-[#eceee7]" />
            </div>
            <div className="mt-4 grid gap-3">
              <button
                type="button"
                disabled
                aria-describedby="social-login-status"
                className="relative flex h-12 w-full items-center justify-center rounded-[35px] border border-[#747775] bg-white px-10 text-sm font-medium text-[#1f1f1f] disabled:cursor-not-allowed"
              >
                <svg aria-hidden="true" viewBox="0 0 48 48" className="absolute left-4 size-5 shrink-0">
                  <path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.42h11a9.4 9.4 0 0 1-4.08 6.18v5.14h6.61c3.87-3.56 6.08-8.82 6.08-14.82z" />
                  <path fill="#34A853" d="M24 44c5.51 0 10.13-1.83 13.53-4.72l-6.61-5.14c-1.83 1.23-4.17 1.95-6.92 1.95-5.32 0-9.83-3.6-11.44-8.44H5.73v5.3A20 20 0 0 0 24 44z" />
                  <path fill="#FBBC05" d="M12.56 27.65a12.02 12.02 0 0 1 0-7.3v-5.3H5.73a20 20 0 0 0 0 17.9l6.83-5.3z" />
                  <path fill="#EA4335" d="M24 11.91c3 0 5.69 1.03 7.81 3.06l5.85-5.85C34.12 5.82 29.5 4 24 4A20 20 0 0 0 5.73 15.05l6.83 5.3C14.17 15.51 18.68 11.91 24 11.91z" />
                </svg>
                Continuer avec Google
              </button>
              <button
                type="button"
                disabled={!facebookReady || facebookBusy || loading}
                onClick={startFacebook}
                aria-describedby="social-login-status"
                className="relative flex h-12 w-full items-center justify-center rounded-[35px] border border-[#747775] bg-white px-10 text-sm font-medium text-[#1f1f1f] disabled:cursor-not-allowed"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute left-4 size-5 shrink-0">
                  <circle cx="12" cy="12" r="12" fill="#0866FF" />
                  <path fill="#FFFFFF" d="M16.67 15.47l.55-3.47h-3.33V9.75c0-.95.46-1.87 1.95-1.87h1.52V4.93s-1.38-.24-2.7-.24c-2.76 0-4.56 1.67-4.56 4.69V12H7.04v3.47h3.06v8.38a12 12 0 0 0 3.79 0v-8.38z" />
                </svg>
                {facebookBusy ? 'Connexion Facebook…' : 'Continuer avec Facebook'}
              </button>
            </div>
            <p id="social-login-status" className="mt-3 text-center text-xs leading-5 text-[#62665d]">
              Connexion Google bientôt disponible.
            </p>
          </div>

          <div className="mt-7 border-t border-[#eceee7] pt-6 text-center">
            <p className="text-sm leading-6 text-[#62665d]">
              Pas encore de compte ?
            </p>
            <a
              href="/register"
              className="mt-1 inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-bold text-black underline decoration-[#B5F000] decoration-2 underline-offset-4 hover:decoration-[#B5F000] focus-visible:outline-2 focus-visible:outline-[#56721b]"
            >
              Créer un compte boutique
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
