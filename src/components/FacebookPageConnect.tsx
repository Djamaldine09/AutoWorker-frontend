import axios from 'axios';
import { LoaderCircle, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, connectFacebookPage, fetchFacebookPages, syncMetaPublications } from '../services/api';
import type { FacebookPageOption, ShopSettings } from '../services/api';

interface FacebookAuthResponse {
  authResponse?: {
    accessToken?: string;
  };
}

interface FacebookSdk {
  init(options: {
    appId: string;
    cookie: boolean;
    xfbml: boolean;
    version: string;
  }): void;
  login(
    callback: (response: FacebookAuthResponse) => void,
    options: { scope: string; return_scopes: boolean },
  ): void;
}

declare global {
  interface Window {
    FB?: FacebookSdk;
    fbAsyncInit?: () => void;
  }
}

interface FacebookPageConnectProps {
  meta: ShopSettings['meta'];
  onConnected: (settings: ShopSettings) => void;
}

const appId = import.meta.env.VITE_META_APP_ID?.trim();
const graphVersion =
  import.meta.env.VITE_META_GRAPH_API_VERSION?.trim() || 'v21.0';
let initializedFacebookAppId: string | null = null;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return error instanceof Error ? error.message : 'Une erreur est survenue.';
}

export function FacebookPageConnect({
  meta,
  onConnected,
}: FacebookPageConnectProps) {
  const [instagramConnecting, setInstagramConnecting] = useState(false);
  const [instagramError, setInstagramError] = useState<string | null>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [userAccessToken, setUserAccessToken] = useState<string | null>(null);
  const [pages, setPages] = useState<FacebookPageOption[]>([]);
  const [selectedPageId, setSelectedPageId] = useState('');
  const [loadingPages, setLoadingPages] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!appId) {
      setError('Configurez VITE_META_APP_ID dans le frontend pour activer Facebook Login.');
      return;
    }
    if (!/^v\d+\.\d+$/.test(graphVersion)) {
      setError('VITE_META_GRAPH_API_VERSION doit avoir le format vNN.N.');
      return;
    }

    let active = true;
    const initializeSdk = () => {
      if (!active || !window.FB) return;
      if (initializedFacebookAppId !== appId) {
        window.FB.init({
          appId,
          cookie: true,
          xfbml: false,
          version: graphVersion,
        });
        initializedFacebookAppId = appId;
      }
      setSdkReady(true);
      setError(null);
    };

    window.fbAsyncInit = initializeSdk;
    if (window.FB) {
      initializeSdk();
    } else {
      let script = document.getElementById(
        'facebook-jssdk',
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = 'facebook-jssdk';
        script.src = 'https://connect.facebook.net/fr_FR/sdk.js';
        script.async = true;
        script.defer = true;
        script.onerror = () => {
          if (active) setError('Le SDK Facebook Login n’a pas pu être chargé.');
        };
        document.body.appendChild(script);
      } else {
        script.addEventListener('load', initializeSdk, { once: true });
      }
    }

    return () => {
      active = false;
      if (window.fbAsyncInit === initializeSdk) {
        window.fbAsyncInit = undefined;
      }
    };
  }, []);

  const connectInstagram = async () => {
    setInstagramConnecting(true);
    setInstagramError(null);
    try {
      const { data } = await api.post<{ url: string; state: string }>('/shop/instagram/start');
      sessionStorage.setItem('autoworker.instagram.state', data.state);
      window.location.assign(data.url);
    } catch (error) {
      setInstagramError(getErrorMessage(error));
      setInstagramConnecting(false);
    }
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get('instagram_oauth');
    if (!result) return;
    const state = url.searchParams.get('instagram_state');
    const reason = url.searchParams.get('instagram_reason');
    const expectedState = sessionStorage.getItem('autoworker.instagram.state');
    sessionStorage.removeItem('autoworker.instagram.state');
    url.searchParams.delete('instagram_oauth');
    url.searchParams.delete('instagram_state');
    url.searchParams.delete('instagram_reason');
    window.history.replaceState(null, '', url.toString());
    if (result !== 'success') {
      const reasons: Record<string, string> = {
        provider_denied: 'Meta a refusé ou annulé l’autorisation Instagram. Vérifiez le compte professionnel et les autorisations accordées.',
        missing_parameters: 'Meta n’a pas renvoyé les paramètres OAuth attendus. Vérifiez la configuration Unified Login.',
        expired_state: 'La demande de connexion Instagram a expiré ou a déjà été utilisée. Relancez la connexion.',
        server_error: 'Le serveur n’a pas pu enregistrer l’autorisation Instagram. Vérifiez les journaux du backend.',
      };
      setInstagramError(reason && Object.prototype.hasOwnProperty.call(reasons, reason) ? reasons[reason] : 'Autorisation Instagram non confirmée par le serveur. Veuillez réessayer.');
      return;
    }
    // Mobile OAuth may return in a new tab without the original sessionStorage.
    // The authenticated backend also checks the random state against the
    // initiating user/shop, expiry and unused authorization code atomically.
    // Reject a mismatch when the browser still has its original state.
    if (!state || !/^[a-f0-9]{64}$/.test(state) || (expectedState !== null && state !== expectedState)) {
      setInstagramError('Cette autorisation Instagram ne correspond pas à la demande de connexion. Relancez la connexion.');
      return;
    }
    setInstagramConnecting(true);
    void api.post<ShopSettings>('/shop/instagram/complete', { state })
      .then(async ({ data }) => {
        onConnected(data);
        try {
          await syncMetaPublications();
          setSyncMessage('Compte Instagram connecté et synchronisé.');
        } catch {
          setSyncMessage('Compte Instagram connecté. La synchronisation pourra être relancée.');
        }
      })
      .catch((error: unknown) => setInstagramError(getErrorMessage(error)))
      .finally(() => setInstagramConnecting(false));
  }, [onConnected]);

  const loginAndLoadPages = () => {
    if (!window.FB || !sdkReady) return;
    setError(null);
    setPages([]);
    setSelectedPageId('');
    setUserAccessToken(null);
    setLoadingPages(true);

    window.FB.login(
      (response) => {
        const token = response.authResponse?.accessToken;
        if (!token) {
          setLoadingPages(false);
          setError('Connexion Facebook annulée ou refusée.');
          return;
        }

        setUserAccessToken(token);
        void fetchFacebookPages(token)
          .then((availablePages) => {
            const eligiblePages = meta.pageId ? availablePages.filter(page => page.id === meta.pageId) : availablePages;
            setPages(eligiblePages);
            if (eligiblePages.length === 0) {
              setError(
                meta.pageId ? 'Reconnectez-vous avec le compte Facebook associé à votre boutique et autorisez la Page enregistrée.' : 'Aucune Page administrable trouvée. Vérifiez le compte Facebook et les autorisations accordées.',
              );
            } else {
              setSelectedPageId(eligiblePages[0].id);
            }
          })
          .catch((loadError: unknown) => setError(getErrorMessage(loadError)))
          .finally(() => setLoadingPages(false));
      },
      {
        scope:
          'pages_show_list,pages_manage_metadata,pages_read_engagement,pages_read_user_content,pages_manage_engagement,pages_messaging,instagram_basic',
        return_scopes: true,
      },
    );
  };

  const connectSelectedPage = async () => {
    if (!userAccessToken || !selectedPageId) return;
    setConnecting(true);
    setError(null);
    try {
      const settings = await connectFacebookPage({
        userAccessToken,
        pageId: selectedPageId,
      });
      setUserAccessToken(null);
      setPages([]);
      setSelectedPageId('');
      onConnected(settings);
      try {
        const sync = await syncMetaPublications();
        setSyncMessage(
          `Synchronisation terminée : ${sync.facebookImported} publication(s) Facebook et ${sync.instagramImported} Instagram importée(s).`,
        );
      } catch {
        setSyncMessage('Page connectée. La première synchronisation automatique sera réessayée lors du prochain cycle.');
      }
    } catch (connectError) {
      setError(getErrorMessage(connectError));
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="min-w-0 space-y-4 rounded-xl border border-[#e4e6df] bg-[#fafbf8] p-4">
        <div className="flex min-w-0 items-center gap-3">
          <img src={import.meta.env.BASE_URL + "facebook-icon.svg"} alt="" className="size-9 shrink-0 object-contain"/>
          <div className="min-w-0 flex-1">
            <img src={import.meta.env.BASE_URL + 'facebook-wordmark.svg'} alt="Facebook" className="h-5 w-[100px] max-w-full object-contain object-left" />
            <p className="mt-1 text-sm text-slate-700 [overflow-wrap:anywhere]">{meta.pageName || (meta.pageId ? 'Page enregistrée' : 'Aucune Page Facebook connectée')}</p>
            <p className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${meta.connected ? 'text-emerald-700' : 'text-slate-500'}`}><ShieldCheck size={14} className="shrink-0"/>{meta.connected ? 'Compte connecté' : meta.pageId ? 'Reconnexion nécessaire' : 'Non connecté'}</p>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-3 border-t border-[#eceee7] pt-3">
          <img src={import.meta.env.BASE_URL + "instagram-icon.svg"} alt="" className="size-9 shrink-0 object-contain"/>
          <div className="min-w-0 flex-1">
            <img src={import.meta.env.BASE_URL + 'instagram-wordmark.svg'} alt="Instagram" className="h-7 w-[100px] max-w-full object-contain object-left" />
            <p className="mt-1 text-sm text-slate-700 [overflow-wrap:anywhere]">{meta.instagramConnected ? (meta.instagramUsername ? '@'+meta.instagramUsername : 'Compte professionnel associé') : 'Aucun compte professionnel associé'}</p>
            {meta.instagramConnected && <p className={`mt-1 text-xs font-medium ${meta.instagramConnected ? 'text-emerald-700' : 'text-slate-500'}`}>Compte connecté</p>}
          </div>
        </div>
      </div>
      {syncMessage && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {syncMessage}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={loginAndLoadPages}
        disabled={!sdkReady || loadingPages || connecting}
        className="inline-flex items-center justify-center gap-2 rounded-[35px] bg-[#1877F2] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#166FE5] disabled:cursor-wait disabled:opacity-60"
      >
        {loadingPages && <LoaderCircle size={16} className="animate-spin" />}
        {loadingPages ? 'Connexion à Facebook…' : meta.connected || meta.pageId ? 'Reconnecter Facebook' : 'Continuer avec Facebook'}
      </button>

      <button
        type="button"
        onClick={() => void connectInstagram()}
        disabled={instagramConnecting}
        className="ml-0 inline-flex items-center justify-center gap-2 rounded-[35px] bg-gradient-to-r from-[#833ab4] via-[#c13584] to-[#e1306c] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 sm:ml-2"
      >
        {instagramConnecting ? 'Connexion à Instagram…' : meta.instagramConnected ? 'Reconnecter Instagram' : 'Continuer avec Instagram'}
      </button>
      {instagramError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{instagramError}</p>}

      {pages.length > 0 && (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              {meta.pageId ? 'Page Facebook associée' : 'Choisissez la Page à connecter'}
            </span>
            <select
              value={selectedPageId}
              disabled={Boolean(meta.pageId)}
              onChange={(event) => setSelectedPageId(event.target.value)}
              className="w-full rounded-xl border border-[#e4e6df] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]"
            >
              {pages.map((page) => (
                <option key={page.id} value={page.id}>
                  {page.name}{page.instagramUsername ? ` · Instagram @${page.instagramUsername}` : ' · sans Instagram lié'}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => void connectSelectedPage()}
            disabled={!selectedPageId || connecting || loadingPages}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e4e6df] px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          >
            {connecting && <LoaderCircle size={16} className="animate-spin" />}
            {connecting ? 'Connexion en cours…' : meta.pageId ? 'Confirmer la reconnexion' : 'Connecter cette Page'}
          </button>
        </div>
      )}

      <p className="text-xs leading-5 text-slate-500">
        Vos publications Facebook et Instagram sont synchronisées automatiquement. L’assistant IA identifie les produits et leurs prix à partir des informations publiées.
      </p>
    </div>
  );
}
