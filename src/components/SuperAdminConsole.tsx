import axios from 'axios';
import {
  AlertCircle,
  Copy,
  ExternalLink,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldAlert,
  Store,
  Webhook,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  createManagedShop,
  fetchConfigurationStatus,
  fetchManagedShops,
  fetchPlatformOverview,
  updateManagedShopStatus,
} from '../services/api';
import type {
  ManagedShop,
  PlatformOverview,
} from '../services/api';

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return error instanceof Error ? error.message : 'Une erreur est survenue.';
}

function StatusIndicator({ configured }: { configured: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm font-medium ${
        configured ? 'text-emerald-700' : 'text-amber-700'
      }`}
    >
      <span
        className={`size-2 rounded-full ${
          configured ? 'bg-emerald-500' : 'bg-amber-500'
        }`}
      />
      {configured ? 'Configuré' : 'À configurer'}
    </span>
  );
}

export function SuperAdminConsole() {
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [shops, setShops] = useState<ManagedShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [shopName, setShopName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [invitationUrl, setInvitationUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [nextOverview, nextShops, configuration] = await Promise.all([
        fetchPlatformOverview(),
        fetchManagedShops(),
        fetchConfigurationStatus(),
      ]);
      setOverview({ ...nextOverview, globalConfiguration: configuration });
      setShops(nextShops);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submitShop = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const result = await createManagedShop({ name: shopName, ownerEmail });
      setInvitationUrl(result.invitationUrl);
      setShopName('');
      setOwnerEmail('');
      setNotice('Boutique créée. Transmettez ce lien d’invitation au propriétaire.');
      await load();
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setSaving(false);
    }
  };

  const toggleShop = async (shop: ManagedShop) => {
    const status = shop.status === 'active' ? 'suspended' : 'active';
    setError(null);
    try {
      const updated = await updateManagedShopStatus(shop.id, status);
      setShops((current) =>
        current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
      );
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    }
  };

  const copyInvitation = async () => {
    if (!invitationUrl) return;
    try {
      await navigator.clipboard.writeText(invitationUrl);
      setNotice('Lien copié dans le presse-papiers.');
    } catch {
      setNotice('Copiez le lien manuellement depuis le champ ci-dessous.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle size={17} />
          {error}
          <button
            type="button"
            className="ml-auto text-xs font-semibold underline"
            onClick={() => void load()}
          >
            Recharger
          </button>
        </div>
      )}
      {notice && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Boutiques actives', value: overview?.activeShops ?? '—' },
          { label: 'Boutiques suspendues', value: overview?.suspendedShops ?? '—' },
          { label: 'Commandes générées', value: overview?.totalOrders ?? '—' },
          { label: 'Messages traités', value: overview?.messagesProcessed ?? '—' },
        ].map((stat) => (
          <article
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">{stat.label}</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
              {loading || !overview
                ? '—'
                : Number(stat.value).toLocaleString('fr-FR')}
            </p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-700">
                <Store size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Boutiques clientes</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {overview?.totalShops ?? 0} comptes enregistrés
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              aria-label="Actualiser les boutiques"
              className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
            >
              <RefreshCw size={15} />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {shops.length === 0 && !loading ? (
              <p className="px-6 py-10 text-center text-sm text-slate-500">
                Aucune boutique cliente pour le moment.
              </p>
            ) : (
              shops.map((shop) => (
                <article
                  key={shop.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-800">{shop.name}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">{shop.ownerEmail}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        shop.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {shop.status === 'active' ? 'Active' : 'Suspendue'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                      Abonnement : {shop.subscriptionStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleShop(shop)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        shop.status === 'active'
                          ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {shop.status === 'active' ? 'Suspendre' : 'Activer'}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-700">
                <Plus size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Créer une boutique</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Le propriétaire recevra un lien d’activation.
                </p>
              </div>
            </div>
            <form onSubmit={submitShop} className="mt-5 space-y-3">
              <input
                required
                value={shopName}
                onChange={(event) => setShopName(event.target.value)}
                placeholder="Nom de la boutique"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              />
              <input
                required
                type="email"
                value={ownerEmail}
                onChange={(event) => setOwnerEmail(event.target.value)}
                placeholder="E-mail du propriétaire"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:opacity-60"
              >
                {saving ? 'Création…' : 'Créer et inviter'}
              </button>
            </form>
            {invitationUrl && (
              <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50 p-3">
                <p className="text-xs font-semibold text-violet-900">Lien d’invitation unique</p>
                <input
                  readOnly
                  value={invitationUrl}
                  aria-label="Lien d’invitation propriétaire"
                  className="mt-2 w-full bg-transparent text-xs text-violet-800 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void copyInvitation()}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-800"
                >
                  <Copy size={13} /> Copier le lien
                </button>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
                <KeyRound size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Configuration globale</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Secrets maintenus dans l’environnement serveur.
                </p>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Gemini</span>
                <StatusIndicator
                  configured={overview?.globalConfiguration.geminiConfigured ?? false}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Application Meta</span>
                <StatusIndicator
                  configured={overview?.globalConfiguration.metaAppConfigured ?? false}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Stripe</span>
                <StatusIndicator
                  configured={overview?.globalConfiguration.stripeConfigured ?? false}
                />
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" />
              Modifiez les clés via l’environnement et redémarrez l’API. Les valeurs
              secrètes ne sont jamais renvoyées au navigateur.
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <Webhook size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Webhooks Meta</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  État du dernier événement reçu.
                </p>
              </div>
              {overview?.webhooks.configured && (
                <ExternalLink size={15} className="ml-auto text-slate-400" />
              )}
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-slate-500">Dernier statut</span>
              <span className="font-semibold text-slate-800">
                {overview?.webhooks.lastStatus ?? 'unknown'}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {overview?.webhooks.lastReceivedAt
                ? new Intl.DateTimeFormat('fr-FR', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(overview.webhooks.lastReceivedAt))
                : 'Aucun webhook reçu.'}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
