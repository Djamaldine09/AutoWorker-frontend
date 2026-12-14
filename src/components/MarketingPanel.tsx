import axios from 'axios';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, formatMoney, fetchProducts, fetchMetaPublicationImports } from '../services/api';

import type { Product, MetaPublicationImport } from '../services/api';

interface Draft {
  _id: string; name: string; objective: string; city: string; platforms: string[];
  dailyBudget: number; duration: number; totalBudget: number;
  status?: string; country?: string; ageMin?: number; ageMax?: number; creativeText?: string;
  adAccountId?: string; adAccountCurrency?: string; productId?: string; publicationId?: string; totalEurCents?: number; mgaPerEur?: number;
}
interface AdAccount { id: string; name: string; currency: string | null; accountStatus: number | null; }
const errorText = (error: unknown) => {
  if (axios.isAxiosError(error) && typeof error.response?.data?.message === 'string') return error.response.data.message;
  return 'Impossible de terminer cette opération. Réessayez.';
};
const objectives:Record<string,string>={awareness:'Visibilité',messages:'Messages',traffic:'Trafic',engagement:'Interactions',sales:'Ventes'};
const field = 'w-full rounded-xl border border-slate-200 bg-white p-3 text-sm';
export function MarketingPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [publications, setPublications] = useState<MetaPublicationImport[]>([]);
  const [productId, setProductId] = useState('');
  const [publicationId, setPublicationId] = useState('');
  const [adAccountId, setAdAccountId] = useState('');
  const [userToken, setUserToken] = useState('');
  const [rate, setRate] = useState('');
  const [contentError, setContentError] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [name, setName] = useState('Promotion produit');
  const [city, setCity] = useState('Antananarivo');
  const [objective, setObjective] = useState('awareness');
  const [platforms, setPlatforms] = useState(['facebook', 'instagram']);
  const [budget, setBudget] = useState('10000');
  const [duration, setDuration] = useState('7');
  const [country,setCountry]=useState('MG');
  const [ageMin,setAgeMin]=useState('18');
  const [ageMax,setAgeMax]=useState('65');
  const [creativeText,setCreativeText]=useState('');
  const [editing,setEditing]=useState<string|null>(null);
  const [notice,setNotice]=useState('');
  const [overview,setOverview]=useState<{rows:Array<{status:string;count:number;plannedBudget:number}>}|null>(null);
  const refresh=async()=>{const [d,o]=await Promise.all([api.get<Draft[]>('/shop/marketing/drafts'),api.get<NonNullable<typeof overview>>('/shop/marketing/overview')]);setDrafts(d.data);setOverview(o.data);};
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState<AdAccount[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [accountLoaded, setAccountLoaded] = useState(false);
  const valid = Number.isInteger(Number(ageMin)) && Number.isInteger(Number(ageMax)) && Number(ageMin)>=18 && Number(ageMax)<=65 && Number(ageMin)<=Number(ageMax) && Number.isSafeInteger(Number(budget)) && Number(budget) > 0 && Number(budget) <= 100000000 && Number.isSafeInteger(Number(duration)) && Number(duration) > 0 && Number(duration) <= 90 && platforms.length > 0 && !!name.trim() && !!city.trim() && (!rate || (Number.isFinite(Number(rate)) && Number(rate) >= 1 && Number(rate) <= 1000000)) && (!publicationId || publications.some(p => p._id === publicationId && platforms.includes(p.platform)));
  useEffect(() => {
    let active = true;
    void Promise.all([fetchProducts(), fetchMetaPublicationImports()]).then(([p, posts]) => { if (active) { setProducts(p); setPublications(posts); } }).catch(e => { if (active) setContentError(errorText(e)); });
    void api.get<Draft[]>('/shop/marketing/drafts').then(({ data }) => { if (active) setDrafts(data); }).catch(e => { if (active) setError(errorText(e)); }).finally(() => { if (active) setLoading(false); });
    void api.get<NonNullable<typeof overview>>('/shop/marketing/overview').then(({data})=>{if(active)setOverview(data);}).catch(e=>{if(active)setError(errorText(e));});
    return () => { active = false; };
  }, []);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true); setError('');
    try {
      const payload={name,city,objective,platforms,country,ageMin:Number(ageMin),ageMax:Number(ageMax),creativeText,dailyBudget:Number(budget),duration:Number(duration),...(rate?{mgaPerEur:Number(rate)}:{})};
      if(editing)await api.patch('/shop/marketing/drafts/'+editing,payload);
      else await api.post('/shop/marketing/drafts',{...payload,productId,publicationId,adAccountId,...(adAccountId?{userAccessToken:userToken}:{})});
      setNotice(editing?'Brouillon modifié.':'Brouillon enregistré.');setEditing(null);setProductId('');setPublicationId('');
      await refresh();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const edit=(d:Draft)=>{setEditing(d._id);setName(d.name);setCity(d.city);setObjective(d.objective);setPlatforms(d.platforms);setCountry(d.country??'MG');setAgeMin(String(d.ageMin??18));setAgeMax(String(d.ageMax??65));setCreativeText(d.creativeText??'');setBudget(String(d.dailyBudget));setDuration(String(d.duration));setRate(d.mgaPerEur?String(d.mgaPerEur):'');setProductId('');setPublicationId('');setNotice('Modification locale : produit, publication et compte restent inchangés.');};
  const act=async(d:Draft,action:string)=>{if(busy)return;setBusy(true);setError('');setNotice('');try{await api.post('/shop/marketing/drafts/'+d._id+'/actions',{action});if(editing===d._id)setEditing(null);setNotice('Action enregistrée en simulation. Aucune diffusion.');await refresh();}catch(e){setError(errorText(e));}finally{setBusy(false);}};
  const connectAccounts = () => {
    setAccountError(''); setAdAccountId(''); setUserToken(''); setAccounts([]); setHasMore(false); setAccountLoaded(false);
    if (!window.FB) { setAccountError('Ouvrez les paramètres de la boutique pour initialiser Facebook Login, puis revenez ici.'); return; }
    setAccountBusy(true);
    window.FB.login(response => {
      const token = response.authResponse?.accessToken;
      if (!token) { setAccountError('Autorisation annulée ou refusée.'); setAccountBusy(false); return; }
      void api.post<{ accounts: AdAccount[]; hasMore: boolean }>('/shop/marketing/ad-accounts', { userAccessToken: token }).then(({ data }) => { setAccounts(data.accounts); setUserToken(token); setHasMore(data.hasMore); setAccountLoaded(true); }).catch(e => setAccountError(errorText(e))).finally(() => setAccountBusy(false));
    }, { scope: 'ads_read', return_scopes: true });
  };
  return <div className="space-y-5">
    <div className="rounded-2xl border border-lime-200 bg-lime-50 p-4 text-sm text-slate-800"><strong>Mode simulation</strong> — Aucun paiement, aucune diffusion et aucune création de publicité chez Meta.</div>
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Brouillons',overview?.rows.find(r=>r.status==='DRAFT')?.count??0],['Préparées',overview?.rows.find(r=>r.status==='PAUSED')?.count??0],['Archivées',overview?.rows.find(r=>r.status==='ARCHIVED')?.count??0],['Dépenses réelles','0 Ar']].map(([label,value])=><div key={String(label)} className="rounded-2xl border bg-white p-4"><p className="text-sm text-slate-600">{label}</p><p className="text-2xl font-bold">{overview||label==='Dépenses réelles'?value:'—'}</p></div>)}</section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <h2 className="font-bold">Comptes publicitaires Meta</h2>
      <p className="text-sm text-slate-600">Autorisation de lecture uniquement. La connexion Facebook existante n’est pas modifiée.</p>
      <button type="button" disabled={accountBusy} onClick={connectAccounts} className="rounded-xl bg-[#1877F2] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{accountBusy ? 'Connexion…' : 'Consulter mes comptes publicitaires'}</button>
      {accountError && <p role="alert" className="text-sm text-red-700">{accountError}</p>}
      {accountLoaded && !accounts.length && <p>Aucun compte accessible.</p>}
      {accounts.map(a => <label key={a.id} className="flex items-center gap-3 rounded-xl border p-3 text-sm"><input type="radio" name="adAccount" disabled={a.accountStatus !== 1 || !a.currency} checked={adAccountId === a.id} onChange={() => setAdAccountId(a.id)}/><span><strong>{a.name}</strong><span className="block">{a.id} · {a.currency ?? 'Devise inconnue'} · {a.accountStatus === 1 ? 'Actif' : 'Statut à vérifier'}</span></span></label>)}
      {hasMore && <p className="text-sm">Seuls les 50 premiers comptes sont affichés.</p>}
    </section>
    <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <h2 className="font-bold">{editing?'Modifier le brouillon':'Nouvelle campagne simulée'}</h2>
      <p className="text-sm text-slate-600">Compte sélectionné : {accounts.find(a => a.id === adAccountId)?.name ?? 'Aucun (simulation locale)'}.</p>
      {contentError && <p role="alert" className="text-sm text-red-700">{contentError}</p>}
      <label className="block space-y-1 text-sm">Produit du catalogue<select className={field} disabled={!!editing} value={productId} onChange={e => setProductId(e.target.value)}><option value="">Aucun</option>{products.map(p => <option key={p._id} value={p._id}>{p.name} · {p.stockQuantity} en stock</option>)}</select></label>
      <label className="block space-y-1 text-sm">Publication existante<select className={field} disabled={!!editing} value={publicationId} onChange={e => setPublicationId(e.target.value)}><option value="">Aucune</option>{publications.filter(p => platforms.includes(p.platform) || p._id === publicationId).map(p => <option key={p._id} value={p._id}>{p.platform} · {(p.caption || p.extractedName || p.sourcePostId).slice(0, 100)}</option>)}</select></label>
      <label className="block space-y-1 text-sm">Taux indicatif : 1 EUR en Ariary<input type="number" min={1} max={1000000} step="any" placeholder="Saisir un taux vérifié" className={field} value={rate} onChange={e => setRate(e.target.value)}/></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">Nom<input required maxLength={120} className={field} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="space-y-1 text-sm">Ville indicative<input required maxLength={120} className={field} value={city} onChange={e => setCity(e.target.value)} /></label>
        <label className="space-y-1 text-sm">Objectif<select className={field} value={objective} onChange={e => setObjective(e.target.value)}>{Object.entries(objectives).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label className="space-y-1 text-sm">Pays<select className={field} value={country} onChange={e=>setCountry(e.target.value)}>{[['MG','Madagascar'],['FR','France'],['MU','Maurice'],['KM','Comores'],['RE','La Réunion']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label className="space-y-1 text-sm">Âge minimum<input type="number" required min={18} max={65} value={ageMin} onChange={e=>setAgeMin(e.target.value)} className={field}/></label>
        <label className="space-y-1 text-sm">Âge maximum (65 = 65+)<input type="number" required min={18} max={65} value={ageMax} onChange={e=>setAgeMax(e.target.value)} className={field}/></label>
        <fieldset className="space-y-2 text-sm"><legend>Plateformes</legend>{['facebook', 'instagram'].map(p => <label key={p} className="flex items-center gap-2"><input type="checkbox" checked={platforms.includes(p)} onChange={e => setPlatforms(old => e.target.checked ? [...old, p] : old.filter(x => x !== p))}/>{p === 'facebook' ? 'Facebook' : 'Instagram'}</label>)}</fieldset>
        <label className="space-y-1 text-sm">Budget quotidien (Ar)<input required type="number" min={1} max={100000000} step={1} className={field} value={budget} onChange={e => setBudget(e.target.value)} /></label>
        <label className="space-y-1 text-sm">Durée (jours)<input required type="number" min={1} max={90} step={1} className={field} value={duration} onChange={e => setDuration(e.target.value)} /></label>
      </div>
      <label className="block space-y-1 text-sm">Texte publicitaire (aperçu local)<textarea maxLength={2000} rows={4} value={creativeText} onChange={e=>setCreativeText(e.target.value)} className={field}/></label>
      {creativeText.trim()&&<div className="rounded-xl border p-4"><p className="text-xs text-slate-500">Aperçu non publié</p><p className="whitespace-pre-wrap break-words">{creativeText}</p></div>}
      <div className="rounded-xl bg-[#f1f3ed] p-4"><p className="text-sm">Budget indicatif total</p><p className="text-2xl font-bold">{valid ? formatMoney(Number(budget) * Number(duration), 'MGA') : '—'}</p>{valid && rate && <p className="font-semibold">Équivalent indicatif : {formatMoney(Math.floor(Number(budget) * Number(duration) * 100 / Number(rate)) / 100, 'EUR')}</p>}<p className="text-sm">Taux manuel, hors frais. Dépenses réelles : 0 Ar. Budget non validé par Meta.</p></div>
      <button disabled={!valid || busy || loading} className="rounded-xl bg-[#171914] px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Enregistrement…' : editing?'Enregistrer les modifications':'Enregistrer le brouillon'}</button>
      {editing&&<button type="button" disabled={busy} onClick={()=>{setEditing(null);setNotice('Modification annulée.');}} className="rounded-full border px-4 py-2">Annuler la modification</button>}
      {notice&&<p role="status" className="text-sm">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
      <h2 className="font-bold">Mes campagnes simulées</h2>
      <p className="text-sm text-slate-600">Les actions ci-dessous sont locales à votre boutique. PAUSED signifie préparée en simulation, pas créée chez Meta.</p>
      {loading ? <p>Chargement…</p> : !drafts.length ? <p>Aucun brouillon.</p> : drafts.map(d => <article key={d._id} className="rounded-xl border p-4"><strong>{d.name}</strong><p className="text-sm">{d.city} · {d.platforms.join(' / ')} · {d.duration} jours · {objectives[d.objective]??d.objective}</p><p className="font-semibold">{formatMoney(d.totalBudget, 'MGA')}</p>{d.totalEurCents !== undefined && <p className="text-sm">{formatMoney(d.totalEurCents / 100, 'EUR')} indicatifs · taux {d.mgaPerEur} Ar/EUR</p>}{d.adAccountId && <p className="text-xs">{d.adAccountId} · {d.adAccountCurrency}</p>}<p className="text-xs text-slate-600">Simulation · {d.status??'DRAFT'} · 0 Ar dépensé · {d.country??'MG'} · {d.ageMin??18}–{d.ageMax??65} ans</p><div className="mt-3 flex flex-wrap gap-2">{(d.status??'DRAFT')==='DRAFT'&&<><button type="button" disabled={busy} onClick={()=>edit(d)} className="rounded-full border px-3 py-2 text-sm">Modifier</button><button type="button" disabled={busy} onClick={()=>void act(d,'prepare')} className="rounded-full border px-3 py-2 text-sm">Préparer (PAUSED)</button></>}{d.status==='PAUSED'&&<button type="button" disabled={busy} onClick={()=>void act(d,'reopen')} className="rounded-full border px-3 py-2 text-sm">Revenir au brouillon</button>}<button type="button" disabled={busy} onClick={()=>void act(d,'duplicate')} className="rounded-full border px-3 py-2 text-sm">Dupliquer</button><button type="button" disabled={busy} onClick={()=>void act(d,d.status==='ARCHIVED'?'restore':'archive')} className="rounded-full border px-3 py-2 text-sm">{d.status==='ARCHIVED'?'Restaurer':'Archiver'}</button></div></article>)}
    </section>
  </div>;
}
