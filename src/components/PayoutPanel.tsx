import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { api } from '../services/api';
type Provider='mvola'|'orange-money'|'airtel-money';
type Scenario='SUCCESS'|'NOT_FOUND'|'LIMIT'|'REFUSED';
type Settings={phoneNumber:string;provider:Provider|null;mode:string;liveEnabled:false};
type Simulation={reference:string;provider:Provider;amount:number;fee:number;totalDebit:number;status:string;errorCode:string|null;createdAt:string};
const names:Record<Provider,string>={mvola:'MVola','orange-money':'Orange Money','airtel-money':'Airtel Money'};
const money=(n:number)=>n.toLocaleString('fr-FR')+' Ar';
const errorText=(e:unknown)=>axios.isAxiosError(e)&&typeof e.response?.data?.message==='string'?e.response.data.message:'Une erreur est survenue. Réessayez.';
const field='w-full rounded-[35px] border border-slate-300 bg-transparent px-4 py-3 dark:border-slate-600';
const button='rounded-[35px] bg-indigo-600 px-5 py-3 font-medium text-white disabled:opacity-50';
export function PayoutPanel(){
  const [settings,setSettings]=useState<Settings|null>(null);
  const [phone,setPhone]=useState('');const [provider,setProvider]=useState<Provider>('mvola');
  const [amount,setAmount]=useState('5000');const [scenario,setScenario]=useState<Scenario>('SUCCESS');
  const [rows,setRows]=useState<Simulation[]>([]);const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);const [retry,setRetry]=useState<{reference:string;provider:Provider;amount:number;scenario:Scenario}|null>(null);
  const refresh=useCallback(async()=>{const {data}=await api.post<Simulation[]>('/shop/payout/simulations/refresh');setRows(data);},[]);
  useEffect(()=>{let mounted=true;void api.get<Settings>('/shop/payout/settings').then(({data})=>{if(mounted){setSettings(data);setPhone(data.phoneNumber);if(data.provider)setProvider(data.provider);}}).catch(e=>{if(mounted)setError(errorText(e));});
    void api.get<Simulation[]>('/shop/payout/simulations').then(({data})=>{if(mounted)setRows(data);}).catch(e=>{if(mounted)setError(errorText(e));});return()=>{mounted=false;};},[]);
  useEffect(()=>{if(!rows.some(r=>r.status==='PENDING'))return;const timer=window.setInterval(()=>{void refresh().catch(e=>setError(errorText(e)));},5000);return()=>window.clearInterval(timer);},[rows,refresh]);
  async function save(){setBusy(true);setError('');setNotice('');try{const {data}=await api.patch<Settings>('/shop/payout/settings',{phoneNumber:phone});setSettings(data);setPhone(data.phoneNumber);if(data.provider)setProvider(data.provider);setNotice('Numéro enregistré. Titulaire non vérifié.');}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  async function simulate(){setBusy(true);setError('');setNotice('');try{const payload=retry??{reference:'SIM-'+crypto.randomUUID(),provider,amount:Number(amount),scenario};setRetry(payload);await api.post('/shop/payout/simulations',payload);setRetry(null);setNotice('Simulation enregistrée. Aucun argent envoyé.');await refresh();}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  const n=Number(amount);const valid=Number.isSafeInteger(n)&&n>=500&&n<=1000000;
  return <div className="space-y-5">
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><strong>Simulation locale — aucun argent réel</strong><p>Les essais sont fictifs et ne modifient ni les commandes ni le solde Papi. Les reversements réels sont désactivés.</p></div>
    {error&&<p role="alert" className="text-red-600">{error}</p>}{notice&&<p role="status" className="text-emerald-600">{notice}</p>}
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-4 rounded-2xl border border-slate-200 p-5 dark:border-slate-700"><h2 className="text-lg font-semibold">Compte Mobile Money</h2><p className="text-sm opacity-75">Un seul numéro par boutique. Aucun compte Papi commerçant requis pour la simulation.</p>
      <label className="block space-y-2"><span>Numéro Mobile Money</span><input className={field} type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="034 12 300 01"/></label>
      <p className="text-sm">Opérateur enregistré : {settings?.provider?names[settings.provider]:'Non configuré'}</p><button className={button} disabled={busy||!phone.trim()||!settings} onClick={()=>void save()}>Enregistrer</button></section>
      <section className="space-y-4 rounded-2xl border border-slate-200 p-5 dark:border-slate-700"><h2 className="text-lg font-semibold">Tester un reversement</h2>
      <label className="block space-y-2"><span>Opérateur de test</span><select className={field} value={provider} disabled={!!retry} onChange={e=>setProvider(e.target.value as Provider)}>{Object.entries(names).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
      <label className="block space-y-2"><span>Montant fictif (Ar)</span><input className={field} type="number" min={500} max={1000000} step={1} value={amount} disabled={!!retry} onChange={e=>setAmount(e.target.value)}/></label>
      <label className="block space-y-2"><span>Résultat simulé</span><select className={field} value={scenario} disabled={!!retry} onChange={e=>setScenario(e.target.value as Scenario)}><option value="SUCCESS">Succès</option><option value="NOT_FOUND">Compte introuvable</option><option value="LIMIT">Limite atteinte</option><option value="REFUSED">Refus opérateur</option></select></label>
      <div className="rounded-xl bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-100">Frais fictifs : 50 Ar · Total : {valid?money(n+50):'—'}</div><button className={button} disabled={busy||(!valid&&!retry)} onClick={()=>void simulate()}>{retry?'Réessayer la même référence':'Simuler le reversement'}</button>{retry&&<button className="ml-2 text-sm underline" disabled={busy} onClick={()=>setRetry(null)}>Annuler la tentative locale</button>}</section>
    </div>
    <section className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Historique des simulations</h2><button className="rounded-[35px] border px-4 py-2" onClick={()=>void refresh().catch(e=>setError(errorText(e)))}>Actualiser</button></div>
    {rows.length===0?<p className="text-sm opacity-75">Aucun reversement de test.</p>:<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Date','Opérateur','Montant','Frais','Statut'].map(x=><th className="p-2" key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr className="border-t" key={r.reference}><td className="p-2">{new Date(r.createdAt).toLocaleString('fr-FR')}</td><td className="p-2">{names[r.provider]}</td><td className="p-2">{money(r.amount)}</td><td className="p-2">{money(r.fee)}</td><td className="p-2">{r.status==='SUCCESS'?'Réussi (test)':r.status==='PENDING'?'En attente':'Échec (test)'} {r.errorCode??''}</td></tr>)}</tbody></table></div>}</section>
  </div>;
}
