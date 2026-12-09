import axios from 'axios';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Link2,
  MapPinned,
  Plus,
  Save,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  fetchCollaborators,
  fetchShopSettings,
  fetchMerchantPapiSettings,
  saveMerchantPapiSettings,
  inviteCollaborator,
  suggestDeliveryPlaces,
  updateShopSettings,
} from '../services/api';
import type { Collaborators, DeliveryPlaceSuggestion, ShopSettings, ShopPaymentMethod, PaymentProvider } from '../services/api';
import { FacebookPageConnect } from './FacebookPageConnect';

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return error instanceof Error ? error.message : 'Une erreur est survenue.';
}

const paymentProviders: Record<PaymentProvider, string> = { mvola: 'MVola', orange_money: 'Orange Money', airtel_money: 'Airtel Money', papi: 'Papi', stripe: 'Stripe', paypal: 'PayPal', bank_transfer: 'Virement bancaire', other: 'Autre' };
const localPaymentProviders: PaymentProvider[] = ['mvola', 'orange_money', 'airtel_money', 'papi'];

const fieldClass =
  'w-full rounded-xl border border-[#e4e6df] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]';


interface DeliveryPlaceAutocompleteProps {
  onSelect: (place: DeliveryPlaceSuggestion) => void;
}

function DeliveryPlaceAutocomplete({ onSelect }: DeliveryPlaceAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<DeliveryPlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const value = query.trim();
    if (value.length < 3) {
      setSuggestions([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const results = await suggestDeliveryPlaces(value);
        if (active) setSuggestions(results);
      } catch {
        if (active) {
          setSuggestions([]);
          setSearchError('Suggestions indisponibles. Vérifiez la connexion et réessayez.');
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="relative sm:col-span-2">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Rechercher une ville, région, pays ou adresse…"
        autoComplete="off"
        className={fieldClass}
        aria-label="Rechercher un lieu pour la zone de livraison"
      />
      {searching && <p className="mt-1 text-xs text-slate-500">Recherche des lieux…</p>}
      {searchError && <p role="status" className="mt-1 text-xs text-rose-600">{searchError}</p>}
      {!searching && query.trim().length >= 3 && suggestions.length === 0 && !searchError && (
        <p className="mt-1 text-xs text-slate-500">Aucun lieu trouvé pour cette recherche.</p>
      )}
      {suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-[#e4e6df] bg-white p-1 shadow-xl">
          {suggestions.map((place, index) => (
            <li key={`${place.address}-${index}`}>
              <button
                type="button"
                onClick={() => {
                  onSelect(place);
                  setQuery(place.address);
                  setSuggestions([]);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-[#f0f6df]"
              >
                <span className="block font-medium">{place.city || place.region || place.country}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{place.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ShopSettingsPanel() {
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [collaborators, setCollaborators] = useState<Collaborators | null>(null);
  const [name, setName] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [paymentMethods, setPaymentMethods] = useState<ShopPaymentMethod[]>([]);
  const [papiEnabled, setPapiEnabled] = useState(false);
  const [papiConfigured, setPapiConfigured] = useState(false);
  const [papiKey, setPapiKey] = useState('');
  const [papiSecret, setPapiSecret] = useState('');
  const [papiSaving, setPapiSaving] = useState(false);
  const [papiNotice, setPapiNotice] = useState('');
  const savePapi = async () => {
    setPapiSaving(true);
    setPapiNotice('');
    try {
      const updated = await saveMerchantPapiSettings({ enabled: papiEnabled, ...(papiKey.trim() ? { apiKey: papiKey.trim() } : {}), ...(papiSecret.trim() ? { secret: papiSecret.trim() } : {}) });
      setPapiConfigured(updated.configured);
      setPapiEnabled(updated.enabled);
      setPapiKey('');
      setPapiSecret('');
      setPapiNotice('Configuration enregistrée. La connexion réelle sera vérifiée lors du paiement.');
    } catch (err) { setPapiNotice(getErrorMessage(err)); }
    finally { setPapiSaving(false); }
  };
  const editPayment = (id: string, patch: Partial<ShopPaymentMethod>) => setPaymentMethods(current => current.map(method => method.id === id ? { ...method, ...patch } : method));
  const [zones, setZones] = useState<Array<{ name: string; fee: number; currency?: 'EUR' | 'MGA'; countryCode?: string | null; country?: string | null; region?: string | null; city?: string | null; postalCode?: string | null; postalRestriction?: boolean }>>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'preparateur' | 'conseiller'>(
    'preparateur',
  );
  const [invitationUrl, setInvitationUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [nextSettings, nextCollaborators] = await Promise.all([
        fetchShopSettings(),
        fetchCollaborators(),
      ]);
      setSettings(nextSettings);
      setName(nextSettings.name);
      setPaymentInstructions(nextSettings.paymentInstructions);
      setPaymentMethods(nextSettings.paymentMethods ?? []);
      setPapiEnabled(Boolean(nextSettings.merchantPapiEnabled));
      void fetchMerchantPapiSettings().then(papi => { setPapiEnabled(papi.enabled); setPapiConfigured(papi.configured); }).catch(() => setPapiNotice('Impossible de charger la configuration Papi.'));
      setZones(nextSettings.deliveryZones);
      setCollaborators(nextCollaborators);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateShopSettings({
        name,
        paymentInstructions,
        paymentMethods,
        deliveryZones: zones,
      });
      setSettings(updated);
      setNotice('Paramètres de boutique enregistrés.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const handleFacebookConnected = (updated: ShopSettings) => {
    setSettings(updated);
    setNotice(updated.meta.instagramConnected
      ? `Page Facebook et compte Instagram @${updated.meta.instagramUsername || updated.meta.instagramUserId} connectés.`
      : 'Page Facebook connectée. Aucun compte Instagram professionnel lié n’a été détecté.');
  };
  const sendInvitation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const invitation = await inviteCollaborator({
        email: inviteEmail,
        role: inviteRole,
      });
      setInvitationUrl(invitation.invitationUrl);
      setInviteEmail('');
      setNotice('Invitation créée. Copiez le lien et transmettez-le au collaborateur.');
      const updatedMembers = await fetchCollaborators();
      setCollaborators(updatedMembers);
    } catch (inviteError) {
      setError(getErrorMessage(inviteError));
    } finally {
      setSaving(false);
    }
  };

  const copyInvitation = async () => {
    if (!invitationUrl) return;
    try {
      await navigator.clipboard.writeText(invitationUrl);
      setNotice('Lien copié.');
    } catch {
      setNotice('Copiez le lien manuellement depuis le champ affiché.');
    }
  };

  if (loading) {
    return <div className="min-h-72 animate-pulse rounded-2xl bg-white" />;
  }

  return (
    <div className="space-y-5">
      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle size={16} />
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 size={16} />
          {notice}
        </p>
      )}

      <nav aria-label="Sections des paramètres" className="flex flex-wrap gap-2 rounded-xl border border-[#e4e6df] bg-white p-3">
        {[
          { id: 'shop-delivery', label: 'Boutique et livraison' },
          { id: 'shop-payment', label: 'Paiements' },
          { id: 'shop-meta', label: 'Intégrations Meta' },
          { id: 'shop-team', label: 'Collaborateurs' },
        ].map(section => (
          <button key={section.id} type="button" onClick={() => document.getElementById(section.id)?.scrollIntoView({ block: 'start' })} className="rounded-lg bg-[#f1f3ed] px-3 py-2 text-xs font-semibold text-[#30362a] transition hover:bg-[#e8f5bd] focus-visible:outline-2 focus-visible:outline-[#56721b]">{section.label}</button>
        ))}
      </nav>

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section id="shop-delivery" className="min-w-0 scroll-mt-44 rounded-xl border border-[#e4e6df] bg-white p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#f0f6df] text-[#374e16]">
              <MapPinned size={19} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Livraison et paiement</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Ces informations guident l’assistant lors des échanges clients.
              </p>
            </div>
          </div>

          <form onSubmit={saveSettings} className="mt-6 space-y-5">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Nom de boutique
              </span>
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={fieldClass}
              />
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  Zones et tarifs de livraison
                </span>
                <button
                  type="button"
                  onClick={() => setZones((current) => [...current, { name: '', fee: 0, currency: 'MGA', countryCode: '', country: '', region: '', city: '', postalCode: '', postalRestriction: false }])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#374e16] hover:text-[#23350a]"
                >
                  <Plus size={14} /> Ajouter une zone
                </button>
              </div>
              <div className="space-y-2">
                {zones.map((zone, index) => (
                  <div key={`${index}-${zone.name}`} className="grid grid-cols-1 gap-2 rounded-xl border border-[#eceee7] p-3 sm:grid-cols-2">
                    <DeliveryPlaceAutocomplete
                      onSelect={(place) =>
                        setZones((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  name: item.name || place.city || place.region || place.country,
                                  countryCode: place.countryCode ?? '',
                                  country: place.country,
                                  region: place.region ?? '',
                                  city: place.city ?? '',
                                  postalCode: '',
                                  postalRestriction: false,
                                }
                              : item,
                          ),
                        )
                      }
                    />
                    <input
                      required
                      value={zone.name}
                      placeholder="Nom ou zone"
                      onChange={(event) =>
                        setZones((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, name: event.target.value }
                              : item,
                          ),
                        )
                      }
                      className={fieldClass}
                    />
                    <input
                      value={zone.countryCode ?? ''}
                      placeholder="Code pays (ex. MG)"
                      maxLength={2}
                      onChange={(event) => setZones((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, countryCode: event.target.value.toUpperCase() } : item))}
                      className={fieldClass}
                    />
                    <input
                      value={zone.country ?? ''}
                      placeholder="Pays (ex. Madagascar)"
                      onChange={(event) => setZones((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, country: event.target.value } : item))}
                      className={fieldClass}
                    />
                    <input
                      value={zone.region ?? ''}
                      placeholder="Région / État (facultatif)"
                      onChange={(event) => setZones((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, region: event.target.value } : item))}
                      className={fieldClass}
                    />
                    <input
                      value={zone.city ?? ''}
                      placeholder="Ville (facultatif)"
                      onChange={(event) => setZones((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, city: event.target.value } : item))}
                      className={fieldClass}
                    />
                    <input
                      value={zone.postalCode ?? ''}
                      placeholder="Code postal (restriction facultative)"
                      onChange={(event) => setZones((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, postalCode: event.target.value, postalRestriction: Boolean(event.target.value.trim()) } : item))}
                      className={fieldClass}
                    />
                    <label className="relative w-full">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={zone.fee}
                        onChange={(event) =>
                          setZones((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, fee: Number(event.target.value) }
                                : item,
                            ),
                          )
                        }
                        className={`${fieldClass} pr-9`}
                        aria-label={`Tarif de la zone ${index + 1}`}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                        {zone.currency === 'MGA' ? 'Ar' : '€'}
                      </span>
                    </label>
                    <select
                      aria-label={`Devise du tarif de la zone ${index + 1}`}
                      value={zone.currency ?? 'EUR'}
                      onChange={(event) => {
                        const currency = event.target.value === 'MGA' ? 'MGA' : 'EUR';
                        setZones(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, currency, fee: 0 } : item));
                      }}
                      className={fieldClass}
                    >
                      <option value="MGA">Ariary (Ar)</option>
                      <option value="EUR">Euro (€)</option>
                    </select>
                    <button
                      type="button"
                      aria-label={`Supprimer la zone ${zone.name || index + 1}`}
                      onClick={() =>
                        setZones((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      className="rounded-lg px-2 text-sm text-rose-500 hover:bg-rose-50"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {zones.length === 0 && (
                  <p className="rounded-xl border border-dashed border-[#e4e6df] px-4 py-3 text-xs text-slate-500">
                    Aucune zone définie. Ajoutez les destinations et tarifs de livraison.
                  </p>
                )}
              </div>
            </div>

            <section id="shop-payment" className="min-w-0 scroll-mt-44 space-y-3 rounded-xl border border-[#d7e7b6] bg-[#f0f6df]/40 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Paiements automatiques Papi</h3>
              <p className="text-xs text-slate-600">Connectez votre propre application marchande Papi. Les commandes en ariary (minimum 300 Ar, montant entier) recevront un lien de paiement unique. Papi vérifiera les fonds, et AutoWorker confirmera la commande. Les opérateurs disponibles dépendent de votre compte Papi.</p>
              <p className="text-xs text-slate-600"><a href="https://app.papi.mg/" target="_blank" rel="noreferrer" className="font-medium text-[#374e16] underline">Ouvrir le tableau de bord Papi</a> — onglet Développeur.</p>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={papiEnabled} onChange={event => setPapiEnabled(event.target.checked)}/> Activer la vérification automatique pour les nouvelles commandes MGA</label>
              <p className="text-xs text-slate-500">{papiConfigured ? 'Clés enregistrées (non affichées). Laissez les champs vides pour les conserver.' : 'Aucune clé enregistrée.'}</p>
              <label className="block text-xs font-medium text-slate-700">Clé API marchande<input type="password" autoComplete="new-password" className={fieldClass} value={papiKey} onChange={event => setPapiKey(event.target.value)} maxLength={512}/></label>
              <label className="block text-xs font-medium text-slate-700">Secret de signature des notifications<input type="password" autoComplete="new-password" className={fieldClass} value={papiSecret} onChange={event => setPapiSecret(event.target.value)} placeholder="pwhsec_…" maxLength={71}/></label>
              <button type="button" disabled={papiSaving} onClick={() => void savePapi()} className="min-h-10 rounded-[35px] bg-[#171914] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{papiSaving ? 'Enregistrement…' : 'Enregistrer la connexion Papi'}</button>
              {papiNotice && <p role="status" className="text-xs text-slate-700">{papiNotice}</p>}
              <p className="text-xs text-slate-500">Les secrets sont chiffrés sur le serveur. Les paiements en EUR et les transferts hors lien Papi restent à vérifier séparément.</p>
            </section>
            <section className="space-y-3 rounded-xl border border-[#e4e6df] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Moyens de paiement de la boutique</h3>
                <button type="button" disabled={paymentMethods.length >= 20} onClick={() => setPaymentMethods(current => [...current, { id: crypto.randomUUID(), provider: 'mvola', account: '', beneficiary: '', currency: 'MGA', enabled: true, instructions: '' }])} className="inline-flex items-center gap-1 text-xs font-semibold text-[#374e16] disabled:opacity-50"><Plus size={14}/> Ajouter un moyen</button>
              </div>
              <p className="text-xs text-slate-500">L'IA communique uniquement les comptes actifs correspondant à la devise de la commande. La vérification des fonds nécessite un prestataire connecté ; ajouter un compte ne connecte pas son API.</p>
              {paymentMethods.map(method => (
                <div key={method.id} className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
                  <label className="text-xs font-medium text-slate-700">Prestataire
                    <select className={fieldClass} value={method.provider} onChange={event => { const provider = event.target.value as PaymentProvider; editPayment(method.id, { provider, currency: localPaymentProviders.includes(provider) ? 'MGA' : method.currency }); }}>
                      {Object.entries(paymentProviders).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-medium text-slate-700">Devise
                    <select className={fieldClass} value={method.currency} disabled={localPaymentProviders.includes(method.provider)} onChange={event => editPayment(method.id, { currency: event.target.value as 'MGA' | 'EUR' })}><option value="MGA">Ariary (MGA)</option><option value="EUR">Euro (EUR)</option></select>
                  </label>
                  <label className="text-xs font-medium text-slate-700">Numéro, compte ou lien de paiement
                    <input className={fieldClass} required maxLength={200} value={method.account} onChange={event => editPayment(method.id, { account: event.target.value })} placeholder="Identifiant à communiquer au client"/>
                  </label>
                  <label className="text-xs font-medium text-slate-700">Bénéficiaire
                    <input className={fieldClass} required maxLength={150} value={method.beneficiary} onChange={event => editPayment(method.id, { beneficiary: event.target.value })} placeholder="Nom du titulaire"/>
                  </label>
                  <label className="text-xs font-medium text-slate-700 sm:col-span-2">Instructions complémentaires
                    <textarea className={fieldClass} rows={2} maxLength={500} value={method.instructions} onChange={event => editPayment(method.id, { instructions: event.target.value })}/>
                  </label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={method.enabled} onChange={event => editPayment(method.id, { enabled: event.target.checked })}/> Actif</label>
                  <button type="button" onClick={() => setPaymentMethods(current => current.filter(item => item.id !== method.id))} className="justify-self-end text-xs font-medium text-rose-700">Supprimer</button>
                </div>
              ))}
              {!paymentMethods.length && <p className="text-xs text-slate-500">Aucun moyen structuré. Les anciennes instructions restent utilisées.</p>}
              <p className="text-xs text-slate-500">Ne saisissez jamais de code PIN, mot de passe, numéro complet de carte ou clé API dans ces champs publics.</p>
            </section>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Instructions de paiement (ancien format, si aucun moyen configuré)
              </span>
              <textarea
                rows={4}
                maxLength={2000}
                value={paymentInstructions}
                onChange={(event) => setPaymentInstructions(event.target.value)}
                placeholder="Moyens acceptés, informations de paiement à communiquer…"
                className={`${fieldClass} resize-y`}
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[35px] bg-[#171914] px-4 sm:w-auto py-2.5 text-sm font-semibold text-white hover:bg-[#30362a] disabled:opacity-60"
            >
              <Save size={15} />
              {saving ? 'Enregistrement…' : 'Enregistrer les paramètres'}
            </button>
          </form>
        </section>

        <div className="min-w-0 space-y-5">
          <section id="shop-meta" className="min-w-0 scroll-mt-44 rounded-xl border border-[#e4e6df] bg-white p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-700">
                <Link2 size={19} />
              </span>
              <div>
                <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-slate-900">
                  <span>Connexion</span>
                  <img src={import.meta.env.BASE_URL + 'facebook-wordmark.svg'} alt="Facebook" className="h-5 w-[88px] shrink-0 object-contain" />
                  <span>et</span>
                  <img src={import.meta.env.BASE_URL + 'instagram-wordmark.svg'} alt="Instagram" className="h-6 w-[88px] shrink-0 object-contain" />
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Connectez une Page Facebook ; AutoWorker détectera automatiquement le compte Instagram professionnel associé.
                </p>
              </div>
            </div>

            {settings && (
              <FacebookPageConnect
                meta={settings.meta}
                onConnected={handleFacebookConnected}
              />
            )}
          </section>

          <section id="shop-team" className="min-w-0 scroll-mt-44 rounded-xl border border-[#e4e6df] bg-white p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <Users size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Collaborateurs</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Invitez les personnes qui travaillent sur votre boutique.
                </p>
              </div>
            </div>

            <form onSubmit={sendInvitation} className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <input
                required
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="E-mail"
                className={fieldClass}
              />
              <select
                value={inviteRole}
                onChange={(event) =>
                  setInviteRole(event.target.value as 'preparateur' | 'conseiller')
                }
                className={fieldClass}
              >
                <option value="preparateur">Préparateur</option>
                <option value="conseiller">Conseiller</option>
              </select>
              <button
                type="submit"
                disabled={saving}
                className="min-h-11 rounded-[35px] bg-[#171914] px-4 py-2.5 sm:col-span-2 xl:col-span-1 2xl:col-span-2 text-sm font-semibold text-white hover:bg-[#30362a] disabled:opacity-60"
              >
                Inviter
              </button>
            </form>

            {invitationUrl && (
              <div className="mt-3 rounded-xl bg-[#f0f6df] p-3">
                <input
                  readOnly
                  aria-label="Lien d’invitation collaborateur"
                  value={invitationUrl}
                  className="w-full bg-transparent text-xs text-[#30450f] outline-none"
                />
                <button
                  type="button"
                  onClick={() => void copyInvitation()}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#30450f]"
                >
                  <Copy size={13} /> Copier
                </button>
              </div>
            )}

            <div className="mt-5 divide-y divide-[#eceee7]">
              {collaborators?.users.map((member) => (
                <div key={member._id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{member.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500 [overflow-wrap:anywhere]">{member.email}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                    {member.role === 'preparateur' ? 'Préparateur' : 'Conseiller'}
                  </span>
                </div>
              ))}
              {collaborators?.pendingInvitations.map((invite) => (
                <div
                  key={invite._id}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{invite.email}</p>
                    <p className="mt-0.5 text-xs text-amber-700">Invitation en attente</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                    {invite.role}
                  </span>
                </div>
              ))}
              {!collaborators?.users.length &&
                !collaborators?.pendingInvitations.length && (
                  <p className="py-4 text-sm text-slate-500">
                    Aucun collaborateur invité pour le moment.
                  </p>
                )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
