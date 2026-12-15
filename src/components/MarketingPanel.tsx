import axios from 'axios';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, formatMoney, fetchProducts, fetchMetaPublicationImports } from '../services/api';

import type { Product, MetaPublicationImport } from '../services/api';

interface Draft {
  _id: string; name: string; objective: string; city: string; platforms: string[];
  dailyBudget: number; duration: number; totalBudget: number;
  sandboxStage?:string; sandboxPendingStep?:string; sandboxCampaignId?:string; sandboxAdSetId?:string; sandboxCreativeId?:string; sandboxAdId?:string;
  status?: string; country?: string; ageMin?: number; ageMax?: number; creativeText?: string;
  adAccountId?: string; adAccountCurrency?: string; productId?: string; publicationId?: string; totalEurCents?: number; mgaPerEur?: number;
}
interface LinkedOrder {_id:string;totalAmount:number;currency:'MGA'|'EUR';status:string;paymentStatus?:string}
interface OrderAssociations {linked:LinkedOrder[];available:LinkedOrder[];verifiedOrders:number;totals:{MGA:number;EUR:number}}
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
  const [sandbox,setSandbox]=useState<{enabled:boolean;accountId:string|null;message?:string}|null>(null);
  const sandboxBlockers=(d:Draft):string[]=>[
    !sandbox?.enabled?(sandbox?.message??'Configuration Sandbox non confirmée.'):'',
    !userToken?'Autorisez la gestion publicitaire Meta.':'',
    sandbox?.enabled&&d.adAccountId!==sandbox.accountId?'Sélectionnez le compte Sandbox dédié dans une nouvelle campagne.':'',
    d.objective!=='awareness'?'Choisissez l’objectif Visibilité.':'',
    d.platforms.length!==1||d.platforms[0]!=='facebook'?'Sélectionnez Facebook uniquement.':'',
    !d.publicationId?'Sélectionnez une publication Facebook de test.':'',
    !d.totalEurCents||d.totalEurCents>100000?'Renseignez un budget converti en EUR, entre 0,01 et 1 000 EUR.':'',
    d.duration>30?'Limitez la durée à 30 jours.':'',
  ].filter(Boolean);
  const reloadSandbox=async()=>{try{const {data}=await api.get<NonNullable<typeof sandbox>>('/shop/marketing/sandbox');setSandbox(data);setUserToken('');setAccounts([]);setAccountLoaded(false);setContentError('');}catch(e){setContentError(errorText(e));}};

  const [metrics,setMetrics]=useState<Record<string,{hasData:boolean;status:string|null;impressions:number|null;reach:number|null;clicks:number|null;spend:number|null;ctr:number|null;cpc:number|null;cpm:number|null}>>({});
  const [orderLinks,setOrderLinks]=useState<Record<string,OrderAssociations>>({});
  const [selectedOrders,setSelectedOrders]=useState<Record<string,string>>({});
  const showOrderLinks=async(d:Draft,orderId?:string,action?:'link'|'unlink')=>{
    if(busy)return;setBusy(true);setError('');
    try{
      if(action&&orderId)await api.post('/shop/marketing/drafts/'+d._id+'/order-links',{orderId,action});
      const {data}=await api.get<OrderAssociations>('/shop/marketing/drafts/'+d._id+'/order-links');
      setOrderLinks(old=>({...old,[d._id]:data}));setSelectedOrders(old=>({...old,[d._id]:''}));
    }catch(e){setError(errorText(e));}finally{setBusy(false);}
  };
  const [fee,setFee]=useState('10');
  const [fxDate,setFxDate]=useState('');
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
    void api.get<NonNullable<typeof sandbox>>('/shop/marketing/sandbox').then(({data})=>{if(active)setSandbox(data);}).catch(e=>{if(active)setContentError(errorText(e));});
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
  const advance=async(d:Draft)=>{
    if(busy||!userToken||!sandbox?.enabled)return;
    if(!window.confirm('Créer uniquement le prochain objet dans votre compte Sandbox dédié, sans diffusion ?'))return;
    setBusy(true);setError('');setNotice('');
    try{const {data}=await api.post<{stage:string}>('/shop/marketing/drafts/'+d._id+'/sandbox',{userAccessToken:userToken});setNotice('Étape Meta confirmée : '+data.stage+'. Aucune activation.');}
    catch(e){setError(errorText(e));}
    finally{try{await refresh();}catch(e){setError(errorText(e));}setBusy(false);}
  };
  const readMetrics=async(d:Draft)=>{
    if(busy||!userToken)return;setBusy(true);setError('');
    try{const {data}=await api.post<(typeof metrics)[string]>('/shop/marketing/drafts/'+d._id+'/insights',{userAccessToken:userToken});setMetrics(old=>({...old,[d._id]:data}));}
    catch(e){setMetrics(old=>{const next={...old};delete next[d._id];return next;});setError(errorText(e));}
    finally{setBusy(false);}
  };
  const suggest=async()=>{
    if(busy||!productId)return;setBusy(true);setError('');
    try{const {data}=await api.post<{text:string}>('/shop/marketing/suggest-content',{productId,objective});setCreativeText(data.text);setNotice('Suggestion IA à relire. Aucun contenu publié.');}catch(e){setError(errorText(e));}finally{setBusy(false);}
  };
  const loadRate=async()=>{
    if(busy)return;setBusy(true);setError('');
    try{const {data}=await axios.get<{result:string;base_code:string;rates?:{MGA?:number};time_last_update_unix?:number}>('https://open.er-api.com/v6/latest/EUR',{timeout:10000});
      const v=data.rates?.MGA;
      if(data.result!=='success'||data.base_code!=='EUR'||typeof v!=='number'||!Number.isFinite(v)||v<1||v>1000000||typeof data.time_last_update_unix!=='number'||Date.now()-data.time_last_update_unix*1000>172800000||data.time_last_update_unix*1000>Date.now()+300000)throw new Error('Taux non valide');
      setRate(String(v));setFxDate(new Date(data.time_last_update_unix*1000).toLocaleString('fr-FR'));
    }catch{setError('Taux automatique indisponible. Vous pouvez saisir un taux manuel vérifié.');}finally{setBusy(false);}
  };
  const connectAccounts = () => {
    setAccountError(''); setAdAccountId(''); setUserToken(''); setAccounts([]); setHasMore(false); setAccountLoaded(false);
    if (!window.FB) { setAccountError('Ouvrez les paramètres de la boutique pour initialiser Facebook Login, puis revenez ici.'); return; }
    setAccountBusy(true);
    window.FB.login(response => {
      const token = response.authResponse?.accessToken;
      if (!token) { setAccountError('Autorisation annulée ou refusée.'); setAccountBusy(false); return; }
      void api.post<{ accounts: AdAccount[]; hasMore: boolean }>('/shop/marketing/ad-accounts', { userAccessToken: token }).then(({ data }) => { setAccounts(data.accounts); setUserToken(token); setHasMore(data.hasMore); setAccountLoaded(true); }).catch(e => setAccountError(errorText(e))).finally(() => setAccountBusy(false));
    }, { scope: sandbox?.enabled ? 'ads_read,ads_management' : 'ads_read', return_scopes: true });
  };
  return <div className="space-y-5">
    <div className="rounded-2xl border border-lime-200 bg-lime-50 p-4 text-sm text-slate-800"><strong>Mode Sandbox / simulation</strong> — Aucun paiement ni diffusion. Les écritures Meta de test exigent un compte dédié confirmé.</div>
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Brouillons',overview?.rows.find(r=>r.status==='DRAFT')?.count??0],['Préparées',overview?.rows.find(r=>r.status==='PAUSED')?.count??0],['Archivées',overview?.rows.find(r=>r.status==='ARCHIVED')?.count??0],['Dépenses réelles','0 Ar']].map(([label,value])=><div key={String(label)} className="rounded-2xl border bg-white p-4"><p className="text-sm text-slate-600">{label}</p><p className="text-2xl font-bold">{overview||label==='Dépenses réelles'?value:'—'}</p></div>)}</section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <h2 className="font-bold">Comptes publicitaires Meta</h2>
      <p className="text-sm text-slate-600">{sandbox?.enabled?'Compte Sandbox dédié confirmé administrativement : autorisez la lecture et la gestion de test.':'Lecture uniquement : aucun compte Sandbox dédié confirmé.'} La connexion Facebook existante n’est pas modifiée.</p><button type="button" disabled={busy||accountBusy} onClick={()=>void reloadSandbox()} className="rounded-full border px-4 py-2 text-sm">Actualiser la configuration Sandbox</button>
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
      <label className="block space-y-1 text-sm">Taux indicatif : 1 EUR en Ariary<input type="number" min={1} max={1000000} step="any" placeholder="Saisir un taux vérifié" className={field} value={rate} onChange={e => {setRate(e.target.value);setFxDate('');}}/></label>
      <button type="button" disabled={busy} onClick={()=>void loadRate()} className="rounded-full border px-4 py-2 text-sm">Récupérer le taux indicatif du jour</button>
      {fxDate&&<p className="text-xs">Mis à jour : {fxDate} · <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a>. Vérifier le taux avant enregistrement.</p>}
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
      <button type="button" disabled={busy||!productId||!!editing} onClick={()=>void suggest()} className="rounded-full border px-4 py-2 text-sm">Proposer un texte avec l'IA</button>
      {creativeText.trim()&&<div className="rounded-xl border p-4"><p className="text-xs text-slate-500">Aperçu non publié</p><p className="whitespace-pre-wrap break-words">{creativeText}</p></div>}
      <div className="rounded-xl bg-[#f1f3ed] p-4"><p className="text-sm">Budget indicatif total</p><p className="text-2xl font-bold">{valid ? formatMoney(Number(budget) * Number(duration), 'MGA') : '—'}</p>{valid && rate && <p className="font-semibold">Équivalent indicatif : {formatMoney(Math.floor(Number(budget) * Number(duration) * 100 / Number(rate)) / 100, 'EUR')}</p>}<p className="text-sm">Taux indicatif, hors frais. Dépenses réelles : 0 Ar. Budget non validé par Meta.</p></div>
      <div className="rounded-xl border p-4 space-y-2"><label className="block text-sm">Simulation de frais de gestion (%)<input className={field} type="number" min={0} max={100} value={fee} onChange={e=>setFee(e.target.value)}/></label><p className="text-sm">Frais indicatifs : {valid&&fee!==''&&Number(fee)>=0&&Number(fee)<=100?formatMoney(Math.round(Number(budget)*Number(duration)*Number(fee)/100),'MGA'):'—'}. Aucun prélèvement ni facture.</p></div>
      <button disabled={!valid || busy || loading} className="rounded-xl bg-[#171914] px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Enregistrement…' : editing?'Enregistrer les modifications':'Enregistrer le brouillon'}</button>
      {editing&&<button type="button" disabled={busy} onClick={()=>{setEditing(null);setNotice('Modification annulée.');}} className="rounded-full border px-4 py-2">Annuler la modification</button>}
      {notice&&<p role="status" className="text-sm">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
      <h2 className="font-bold">Mes campagnes simulées</h2>
      <p className="text-sm text-slate-600">PAUSED local signifie préparée. Le parcours Meta est séparé : visibilité, Facebook uniquement, publication de la Page de test, compte EUR dédié et durée de 1 à 30 jours.</p>
      {loading ? <p>Chargement…</p> : !drafts.length ? <p>Aucun brouillon.</p> : drafts.map(d => <article key={d._id} className="rounded-xl border p-4"><strong>{d.name}</strong><p className="text-sm">{d.city} · {d.platforms.join(' / ')} · {d.duration} jours · {objectives[d.objective]??d.objective}</p><p className="font-semibold">{formatMoney(d.totalBudget, 'MGA')}</p>{d.totalEurCents !== undefined && <p className="text-sm">{formatMoney(d.totalEurCents / 100, 'EUR')} indicatifs · taux {d.mgaPerEur} Ar/EUR</p>}{d.adAccountId && <p className="text-xs">{d.adAccountId} · {d.adAccountCurrency}</p>}<p className="text-xs text-slate-600">Simulation · {d.status??'DRAFT'} · 0 Ar dépensé · {d.country??'MG'} · {d.ageMin??18}–{d.ageMax??65} ans</p><div className="mt-3 flex flex-wrap gap-2">{(d.status??'DRAFT')==='DRAFT'&&<><button type="button" disabled={busy} onClick={()=>edit(d)} className="rounded-full border px-3 py-2 text-sm">Modifier</button><button type="button" disabled={busy} onClick={()=>void act(d,'prepare')} className="rounded-full border px-3 py-2 text-sm">Préparer (PAUSED)</button></>}{d.status==='PAUSED'&&(!d.sandboxStage||d.sandboxStage==='NONE')&&<button type="button" disabled={busy} onClick={()=>void act(d,'reopen')} className="rounded-full border px-3 py-2 text-sm">Revenir au brouillon</button>}<button type="button" disabled={busy} onClick={()=>void act(d,'duplicate')} className="rounded-full border px-3 py-2 text-sm">Dupliquer</button><button type="button" disabled={busy} onClick={()=>void act(d,d.status==='ARCHIVED'?'restore':'archive')} className="rounded-full border px-3 py-2 text-sm">{d.status==='ARCHIVED'?'Restaurer':'Archiver'}</button></div>
      {d.status==='PAUSED'&&<div className="mt-3 space-y-2 border-t pt-3"><p className="text-sm font-semibold">Parcours Meta : {d.sandboxStage??'NONE'}</p><p className="text-xs">Campagne → Ad Set → Creative → annonce PAUSED. Le texte IA n'est pas appliqué à une publication existante.</p>
      {d.sandboxStage==='PENDING'?<p role="status" className="text-sm text-amber-800">Étape {d.sandboxPendingStep} non confirmée. Vérification administrateur nécessaire avant toute nouvelle tentative.</p>:d.sandboxStage==='AD'?<p className="text-sm">Annonce créée, statut demandé PAUSED.</p>:<button type="button" disabled={busy||sandboxBlockers(d).length>0} onClick={()=>void advance(d)} className="rounded-full border px-4 py-2 text-sm disabled:opacity-50">Créer l'étape suivante Sandbox</button>}
      {d.sandboxStage!=='AD'&&d.sandboxStage!=='PENDING'&&sandboxBlockers(d).length>0&&<ul className="list-disc space-y-1 pl-5 text-xs text-amber-800" role="status">{sandboxBlockers(d).map(reason=><li key={reason}>{reason}</li>)}</ul>}
      </div>}
      {d.sandboxCampaignId&&<div className="mt-3 space-y-2"><p className="text-xs break-all">Campagne Meta : {d.sandboxCampaignId}</p><button type="button" disabled={busy||!userToken||!sandbox?.enabled} onClick={()=>void readMetrics(d)} className="rounded-full border px-4 py-2 text-sm">Lire les statistiques Sandbox</button>
      {metrics[d._id]&&<div className="text-xs space-y-1"><p>Statut Meta : {metrics[d._id].status??'—'} · données test sur 30 jours</p>{metrics[d._id].hasData?<p>Impressions : {metrics[d._id].impressions??'—'} · Portée : {metrics[d._id].reach??'—'} · Clics : {metrics[d._id].clicks??'—'} · Dépenses : {metrics[d._id].spend??'—'} EUR · CTR : {metrics[d._id].ctr??'—'} % · CPC : {metrics[d._id].cpc??'—'} EUR · CPM : {metrics[d._id].cpm??'—'} EUR</p>:<p>Aucune donnée retournée.</p>}</div>}</div>}
      <div className="mt-3 space-y-2 border-t pt-3"><button type="button" disabled={busy} onClick={()=>void showOrderLinks(d)} className="rounded-full border px-4 py-2 text-sm">Commandes associées manuellement</button>
      {orderLinks[d._id]&&<div className="space-y-2 text-sm"><p className="text-xs text-slate-600">Association de test uniquement, pas une attribution publicitaire Meta ni une preuve de vente générée par cette campagne.</p>
      <label className="block">Commande<select className={field} value={selectedOrders[d._id]??''} onChange={e=>setSelectedOrders(old=>({...old,[d._id]:e.target.value}))}><option value="">Sélectionner une commande</option>{orderLinks[d._id].available.map(o=><option key={o._id} value={o._id}>{o._id.slice(-8)} · {formatMoney(o.totalAmount,o.currency)} · {o.status}</option>)}</select></label>
      <button type="button" disabled={busy||!selectedOrders[d._id]} onClick={()=>void showOrderLinks(d,selectedOrders[d._id],'link')} className="rounded-full border px-4 py-2">Associer manuellement</button>
      {orderLinks[d._id].linked.map(o=><div key={o._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2"><span>{o._id.slice(-8)} · {formatMoney(o.totalAmount,o.currency)}</span><button type="button" disabled={busy} onClick={()=>void showOrderLinks(d,o._id,'unlink')} className="rounded-full border px-3 py-1">Dissocier</button></div>)}
      <p>Commandes associées avec paiement vérifié : {orderLinks[d._id].verifiedOrders}. Montants : {formatMoney(orderLinks[d._id].totals.MGA,'MGA')} · {formatMoney(orderLinks[d._id].totals.EUR,'EUR')} (non attribués à Meta).</p>
      </div>}</div>
      </article>)}
    </section>
  </div>;
}
