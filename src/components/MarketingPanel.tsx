import axios from 'axios';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, formatMoney } from '../services/api';

interface Draft {
  _id: string; name: string; objective: string; city: string; platforms: string[];
  dailyBudget: number; duration: number; totalBudget: number;
}
interface AdAccount { id: string; name: string; currency: string | null; accountStatus: number | null; }
const errorText = (error: unknown) => {
  if (axios.isAxiosError(error) && typeof error.response?.data?.message === 'string') return error.response.data.message;
  return 'Impossible de terminer cette opération. Réessayez.';
};
const field = 'w-full rounded-xl border border-slate-200 bg-white p-3 text-sm';
export function MarketingPanel() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [name, setName] = useState('Promotion produit');
  const [city, setCity] = useState('Antananarivo');
  const [objective, setObjective] = useState('awareness');
  const [platforms, setPlatforms] = useState(['facebook', 'instagram']);
  const [budget, setBudget] = useState('10000');
  const [duration, setDuration] = useState('7');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState<AdAccount[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [accountLoaded, setAccountLoaded] = useState(false);
  const valid = Number.isSafeInteger(Number(budget)) && Number(budget) > 0 && Number(budget) <= 100000000 && Number.isSafeInteger(Number(duration)) && Number(duration) > 0 && Number(duration) <= 90 && platforms.length > 0 && !!name.trim() && !!city.trim();
  useEffect(() => {
    let active = true;
    void api.get<Draft[]>('/shop/marketing/drafts').then(({ data }) => { if (active) setDrafts(data); }).catch(e => { if (active) setError(errorText(e)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true); setError('');
    try {
      const { data } = await api.post<Draft>('/shop/marketing/drafts', { name, city, objective, platforms, dailyBudget: Number(budget), duration: Number(duration) });
      setDrafts(old => [data, ...old].slice(0, 50));
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const connectAccounts = () => {
    setAccountError(''); setAccounts([]); setHasMore(false); setAccountLoaded(false);
    if (!window.FB) { setAccountError('Ouvrez les paramètres de la boutique pour initialiser Facebook Login, puis revenez ici.'); return; }
    setAccountBusy(true);
    window.FB.login(response => {
      const token = response.authResponse?.accessToken;
      if (!token) { setAccountError('Autorisation annulée ou refusée.'); setAccountBusy(false); return; }
      void api.post<{ accounts: AdAccount[]; hasMore: boolean }>('/shop/marketing/ad-accounts', { userAccessToken: token }).then(({ data }) => { setAccounts(data.accounts); setHasMore(data.hasMore); setAccountLoaded(true); }).catch(e => setAccountError(errorText(e))).finally(() => setAccountBusy(false));
    }, { scope: 'ads_read', return_scopes: true });
  };
  return <div className="space-y-5">
    <div className="rounded-2xl border border-lime-200 bg-lime-50 p-4 text-sm text-slate-800"><strong>Mode simulation</strong> — Aucun paiement, aucune diffusion et aucune création de publicité chez Meta.</div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <h2 className="font-bold">Comptes publicitaires Meta</h2>
      <p className="text-sm text-slate-600">Autorisation de lecture uniquement. La connexion Facebook existante n’est pas modifiée.</p>
      <button type="button" disabled={accountBusy} onClick={connectAccounts} className="rounded-xl bg-[#1877F2] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{accountBusy ? 'Connexion…' : 'Consulter mes comptes publicitaires'}</button>
      {accountError && <p role="alert" className="text-sm text-red-700">{accountError}</p>}
      {accountLoaded && !accounts.length && <p>Aucun compte accessible.</p>}
      {accounts.map(a => <div key={a.id} className="rounded-xl border p-3 text-sm"><strong>{a.name}</strong><p>{a.id} · {a.currency ?? 'Devise inconnue'} · {a.accountStatus === 1 ? 'Actif' : 'Statut à vérifier'}</p></div>)}
      {hasMore && <p className="text-sm">Seuls les 50 premiers comptes sont affichés.</p>}
    </section>
    <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <h2 className="font-bold">Nouvelle campagne simulée</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">Nom<input required maxLength={120} className={field} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="space-y-1 text-sm">Ville indicative<input required maxLength={120} className={field} value={city} onChange={e => setCity(e.target.value)} /></label>
        <label className="space-y-1 text-sm">Objectif<select className={field} value={objective} onChange={e => setObjective(e.target.value)}><option value="awareness">Visibilité</option><option value="messages">Messages</option></select></label>
        <fieldset className="space-y-2 text-sm"><legend>Plateformes</legend>{['facebook', 'instagram'].map(p => <label key={p} className="flex items-center gap-2"><input type="checkbox" checked={platforms.includes(p)} onChange={e => setPlatforms(old => e.target.checked ? [...old, p] : old.filter(x => x !== p))}/>{p === 'facebook' ? 'Facebook' : 'Instagram'}</label>)}</fieldset>
        <label className="space-y-1 text-sm">Budget quotidien (Ar)<input required type="number" min={1} max={100000000} step={1} className={field} value={budget} onChange={e => setBudget(e.target.value)} /></label>
        <label className="space-y-1 text-sm">Durée (jours)<input required type="number" min={1} max={90} step={1} className={field} value={duration} onChange={e => setDuration(e.target.value)} /></label>
      </div>
      <div className="rounded-xl bg-[#f1f3ed] p-4"><p className="text-sm">Budget indicatif total</p><p className="text-2xl font-bold">{valid ? formatMoney(Number(budget) * Number(duration), 'MGA') : '—'}</p><p className="text-sm">Dépenses réelles : 0 Ar. Budget non validé par Meta.</p></div>
      <button disabled={!valid || busy || loading} className="rounded-xl bg-[#171914] px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Enregistrement…' : 'Enregistrer le brouillon'}</button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
      <h2 className="font-bold">Mes brouillons</h2>
      {loading ? <p>Chargement…</p> : !drafts.length ? <p>Aucun brouillon.</p> : drafts.map(d => <article key={d._id} className="rounded-xl border p-4"><strong>{d.name}</strong><p className="text-sm">{d.city} · {d.platforms.join(' / ')} · {d.duration} jours · {d.objective === 'messages' ? 'Messages' : 'Visibilité'}</p><p className="font-semibold">{formatMoney(d.totalBudget, 'MGA')}</p><p className="text-xs text-slate-600">Simulation · 0 Ar dépensé</p></article>)}
    </section>
  </div>;
}
