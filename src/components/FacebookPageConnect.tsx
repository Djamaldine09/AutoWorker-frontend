import axios from 'axios';
import { Globe, LoaderCircle, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { connectFacebookPage, fetchFacebookPages, syncMetaPublications } from '../services/api';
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
  const [sdkReady, setSdkReady] = useState(false);
  const [userAccessToken, setUserAccessToken] = useState<string | null>(null);
  const [pages, setPages] = useState<FacebookPageOption[]>([]);
  const [selectedPageId, setSelectedPageId] = useState('');
  const [loadingPages, setLoadingPages] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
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
            setPages(availablePages);
            if (availablePages.length === 0) {
              setError(
                'Aucune Page administrable trouvée. Vérifiez le compte Facebook et les autorisations accordées.',
              );
            } else {
              setSelectedPageId(availablePages[0].id);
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
      setSyncing(true);
      try {
        const sync = await syncMetaPublications();
        setSyncMessage(
          `Synchronisation terminée : ${sync.facebookImported} publication(s) Facebook et ${sync.instagramImported} Instagram importée(s).`,
        );
      } catch {
        setSyncMessage('Page connectée. La première synchronisation automatique sera réessayée lors du prochain cycle.');
      } finally {
        setSyncing(false);
      }
    } catch (connectError) {
      setError(getErrorMessage(connectError));
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center gap-2 text-sm">
        <ShieldCheck
          size={16}
          className={meta.connected ? 'text-emerald-600' : 'text-slate-400'}
        />
        <span className="text-slate-600">
          {meta.connected
            ? `Connectée : ${meta.pageName} (${meta.pageId})`
            : 'Aucune Page Facebook connectée'}
        </span>
      </div>

      {meta.connected && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          {meta.instagramConnected
            ? `Instagram professionnel lié : @${meta.instagramUsername || meta.instagramUserId}`
            : 'Aucun compte Instagram professionnel détecté sur cette Page. Vous pourrez le relier depuis les paramètres Meta Business Suite.'}
        </div>
      )}
      {syncMessage && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {syncMessage}
        </p>
      )}
      {meta.connected && (
        <button
          type="button"
          onClick={() => {
            setSyncing(true);
            setSyncMessage(null);
            void syncMetaPublications()
              .then((result) => setSyncMessage(`Synchronisation terminée : ${result.facebookImported} publication(s) Facebook et ${result.instagramImported} Instagram importée(s).`))
              .catch((syncError: unknown) => setError(getErrorMessage(syncError)))
              .finally(() => setSyncing(false));
          }}
          disabled={syncing || connecting}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {syncing ? 'Synchronisation…' : 'Synchroniser les publications'}
        </button>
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
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#166FE5] disabled:cursor-wait disabled:opacity-60"
      >
        {loadingPages ? (
          <LoaderCircle size={16} className="animate-spin" />
        ) : (
          <Globe size={16} />
        )}
        {loadingPages ? 'Connexion à Facebook…' : 'Continuer avec Facebook'}
      </button>

      {pages.length > 0 && (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Choisissez la Page à connecter
            </span>
            <select
              value={selectedPageId}
              onChange={(event) => setSelectedPageId(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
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
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          >
            {connecting && <LoaderCircle size={16} className="animate-spin" />}
            {connecting ? 'Abonnement aux webhooks…' : 'Connecter cette Page'}
          </button>
        </div>
      )}

      <p className="text-xs leading-5 text-slate-500">
        Le jeton de la Page reste chiffré côté serveur. Les publications Facebook sont synchronisées à la connexion et via le webhook feed ; Instagram est synchronisé périodiquement et à la demande. Gemini analyse les légendes, sans inventer les prix ni les stocks.
      </p>
    </div>
  );
}
