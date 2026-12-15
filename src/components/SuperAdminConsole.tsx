import { AnimatedNumber } from './AnimatedNumber';
import { BrandLogo } from './BrandLogo';
import axios from 'axios';
import {
  AlertCircle,
  Activity,
  ArrowRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Search,
  ShoppingBag,
  Users,
  Wallet,
  Copy,
  ExternalLink,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldAlert,
  Store,
  Webhook,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  api,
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

export function SuperAdminConsole({ name, onLogout }: { name: string; email: string; onLogout: () => void }) {
  const [sandbox, setSandbox] = useState<{accountId:string; currency:string|null; writesEnabled:boolean; confirmationConfigured?:boolean; confirmationMatches?:boolean}|null>(null);
  const [sandboxName, setSandboxName] = useState('Campagne de test');
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [sandboxMessage, setSandboxMessage] = useState('');
  const [sandboxCampaigns, setSandboxCampaigns] = useState<Array<{id:string;name:string;status:string|null}>>([]);
  const [adSets,setAdSets] = useState<Array<{id:string;name:string;status:string|null;campaignId:string|null;lifetimeBudget:string|null}>>([]);
  const [adSetForm,setAdSetForm] = useState({campaignId:'',name:'Ensemble de test',dailyMga:'10000',duration:'7',mgaPerEur:'',country:'MG',ageMin:'18',ageMax:'65',platforms:['facebook','instagram']});
  const updateAdSet = (key: string, value: string) => setAdSetForm(old=>({...old,[key]:value}));
  const totalMga = Number(adSetForm.dailyMga)*Number(adSetForm.duration);
  const totalEur = Number(adSetForm.mgaPerEur)>0 ? Math.floor(totalMga*100/Number(adSetForm.mgaPerEur))/100 : 0;
  const createAdSet = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sandbox?.writesEnabled || sandbox.currency !== 'EUR' || sandboxBusy || !adSetForm.campaignId || !adSetForm.platforms.length) return;
    if (!window.confirm('Créer un ensemble de test PAUSED, sans publicité ni diffusion ?')) return;
    setSandboxBusy(true);setSandboxMessage('');
    try {
      const {data}=await api.post<{id:string;requestedStatus:string}>('/admin/marketing/sandbox/adsets',{...adSetForm,accountId:sandbox.accountId,dailyMga:Number(adSetForm.dailyMga),duration:Number(adSetForm.duration),mgaPerEur:Number(adSetForm.mgaPerEur),ageMin:Number(adSetForm.ageMin),ageMax:Number(adSetForm.ageMax)});
      setSandboxMessage('Ad Set créé : '+data.id+' · statut demandé '+data.requestedStatus+'. Vérifiez la liste.');
      setSandbox(null);
    } catch(e) {setSandboxMessage(getErrorMessage(e));setSandbox(null);}
    finally {setSandboxBusy(false);}
  };
  const [assets,setAssets]=useState<{pageId:string|null;creatives:Array<{id:string;name:string;postId:string|null}>;ads:Array<{id:string;name:string;status:string|null;effectiveStatus:string|null}>;hasMore:boolean}|null>(null);
  const [insights,setInsights]=useState<{currency:string|null;hasData:boolean;impressions:number|null;reach:number|null;clicks:number|null;spend:number|null;ctr:number|null;recommendation:string}|null>(null);
  const [creativeName,setCreativeName]=useState('Contenu de test');
  const [postId,setPostId]=useState('');
  const [adName,setAdName]=useState('Annonce de test');
  const [adSetId,setAdSetId]=useState('');
  const [creativeId,setCreativeId]=useState('');
  const [assetError,setAssetError]=useState('');
  const [insightsError,setInsightsError]=useState('');
  const [insightsBusy,setInsightsBusy]=useState(false);
  const refreshInsights=async()=>{
    setInsightsBusy(true);setInsightsError('');setInsights(null);
    try {const {data}=await api.get<NonNullable<typeof insights>>('/admin/marketing/sandbox/insights');setInsights(data);}
    catch(e){setInsightsError(getErrorMessage(e));}
    finally{setInsightsBusy(false);}
  };
  const [feeRate,setFeeRate]=useState('10');
  const loadAssets=async()=>{
    setAssetError('');setInsightsError('');setAssets(null);setInsights(null);
    const results=await Promise.allSettled([
      api.get<NonNullable<typeof assets>>('/admin/marketing/sandbox/assets'),
      api.get<NonNullable<typeof insights>>('/admin/marketing/sandbox/insights')
    ]);
    if(results[0].status==='fulfilled')setAssets(results[0].value.data);
    if(results[1].status==='fulfilled')setInsights(results[1].value.data);
    if(results[0].status==='rejected')setAssetError(getErrorMessage(results[0].reason));
    if(results[1].status==='rejected')setInsightsError(getErrorMessage(results[1].reason));
  };
  const createAsset=async(event:FormEvent<HTMLFormElement>,kind:'creatives'|'ads')=>{
    event.preventDefault();
    if(!sandbox?.writesEnabled||sandboxBusy||!assets?.pageId)return;
    if(!window.confirm(kind==='ads'?'Créer une annonce Sandbox PAUSED, sans diffusion ?':'Créer le contenu à partir de la publication de la Page de test ?'))return;
    setSandboxBusy(true);setSandboxMessage('');
    try{
      const {data}=await api.post<{id:string;requestedStatus?:string}>('/admin/marketing/sandbox/'+kind,{accountId:sandbox.accountId,...(kind==='ads'?{name:adName,adSetId,creativeId}:{name:creativeName,postId:postId.trim()})});
      setSandboxMessage('Objet créé : '+data.id+(data.requestedStatus?' · statut demandé '+data.requestedStatus:'')+'. Vérifiez la liste.');
      await loadAssets();
    }catch(e){setSandboxMessage(getErrorMessage(e));setSandbox(null);}
    finally{setSandboxBusy(false);}
  };
  const loadSandbox = async () => {
    setSandboxBusy(true); setSandboxMessage(''); setSandbox(null); setAssets(null); setInsights(null); setSandboxCampaigns([]); setAdSets([]); setAdSetId(''); setCreativeId('');
    try {
      const {data} = await api.get<{accountId:string;currency:string|null;writesEnabled:boolean;confirmationConfigured?:boolean;confirmationMatches?:boolean}>('/admin/marketing/sandbox/status');
      setSandbox(data);
      const campaigns = await api.get<{campaigns:Array<{id:string;name:string;status:string|null}>}>('/admin/marketing/sandbox/campaigns');
      setSandboxCampaigns(campaigns.data.campaigns);
      const sets=await api.get<{adSets:typeof adSets}>('/admin/marketing/sandbox/adsets');
      setAdSets(sets.data.adSets);
      await loadAssets();
    } catch (e) { setSandboxMessage(getErrorMessage(e)); }
    finally { setSandboxBusy(false); }
  };
  const createSandbox = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sandbox?.writesEnabled || sandboxBusy || !sandboxName.trim()) return;
    if (!window.confirm('Créer uniquement une campagne de test PAUSED sur '+sandbox.accountId+' ? Aucun ensemble ni publicité ne sera créé.')) return;
    setSandboxBusy(true); setSandboxMessage('');
    try {
      const {data} = await api.post<{id:string;requestedStatus:string}>('/admin/marketing/sandbox/campaigns', {name:sandboxName,accountId:sandbox.accountId});
      setSandboxMessage('Campagne créée : '+data.id+' · statut demandé '+data.requestedStatus+'. Actualisez pour vérifier le statut Meta.');
      setSandbox(null);
    } catch (e) { setSandboxMessage(getErrorMessage(e)); setSandbox(null); }
    finally { setSandboxBusy(false); }
  };
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [users, setUsers] = useState<Array<{id:string; name:string; email:string; role:string; active:boolean}>>([]);
  const [activity, setActivity] = useState<{shops:Array<{_id:string;total:number}>;users:Array<{_id:string;total:number}>}>({shops:[],users:[]});
  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [shops, setShops] = useState<ManagedShop[]>([]);
  const [bindingShop,setBindingShop]=useState('');
  const [bindingAccount,setBindingAccount]=useState('');
  const [bindingConfirmed,setBindingConfirmed]=useState(false);
  const [bindingBusy,setBindingBusy]=useState(false);
  const [bindingStatus,setBindingStatus]=useState<{enabled:boolean;accountId:string|null;connectedPageId:string|null;message:string}|null>(null);
  const [bindingMessage,setBindingMessage]=useState('');
  const checkBinding=async()=>{
    if(!bindingShop||bindingBusy)return;
    setBindingBusy(true);setBindingMessage('');setBindingStatus(null);
    try{const {data}=await api.get<NonNullable<typeof bindingStatus>>('/admin/marketing/sandbox/shops/'+encodeURIComponent(bindingShop));setBindingStatus(data);setBindingAccount(data.accountId??'');}
    catch(e){setBindingMessage(getErrorMessage(e));}finally{setBindingBusy(false);}
  };
  const saveBinding=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(!bindingShop||!bindingStatus?.connectedPageId||!bindingConfirmed||bindingBusy)return;
    setBindingBusy(true);setBindingMessage('');
    try{const {data}=await api.post<NonNullable<typeof bindingStatus>>('/admin/marketing/sandbox/shops/'+encodeURIComponent(bindingShop),{accountId:bindingAccount.trim(),confirmedSandbox:true});setBindingStatus(data);setBindingConfirmed(false);setBindingMessage('Association enregistrée. Le commerçant doit ensuite autoriser Meta et choisir ce compte.');}
    catch(e){setBindingMessage(getErrorMessage(e));}finally{setBindingBusy(false);}
  };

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
      const [u, a] = await Promise.all([api.get('/admin/users'), api.get('/admin/activity')]);
      setUsers(u.data);
      setActivity(a.data);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(timer);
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

  const toggleUser = async (id: string, active: boolean) => {
    if (!window.confirm(active ? 'Réactiver cet utilisateur ?' : 'Désactiver cet utilisateur ?')) return;
    try { await api.patch('/admin/users/' + encodeURIComponent(id) + '/active', {active}); await load(); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  const billingShops = shops as Array<ManagedShop & {papiPeriodEnd?:string|null;subscriptionPeriodEnd?:string|null;papiLastPaymentReference?:string|null}>;
  const date = (value?:string|null) => value ? new Date(value).toLocaleDateString('fr-FR') : '—';
  const matches = (value:string) => value.toLowerCase().includes(search.toLowerCase());
  const months = Array.from(new Set([...activity.shops,...activity.users].map(x=>x._id))).sort();
  const maximum = Math.max(1,...activity.shops.map(x=>x.total),...activity.users.map(x=>x.total));
  const navigation = [
    { id: 'overview', label: 'Vue générale', icon: LayoutDashboard },
    { id: 'shops', label: 'Boutiques', icon: Store },
    { id: 'users', label: 'Utilisateurs', icon: Users },
    { id: 'subscriptions', label: 'Abonnements', icon: CreditCard },
    { id: 'payments', label: 'Paiements', icon: Wallet },
    { id: 'system', label: 'Surveillance', icon: Activity },
    { id: 'sandbox', label: 'Publicités Sandbox', icon: ShoppingBag },
  ];
  const openTab = (id: string) => { setTab(id); setSearch(''); };
  const initials = name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="min-h-screen w-full bg-white text-[#21152f]">
      <aside id="desktop-sidebar" className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-[#efedf2] bg-white md:flex motion-safe:transition-[width] motion-safe:duration-200 ${sidebarCollapsed ? 'w-[76px] p-3' : 'w-[224px] p-4'}`}>
        <div className={`mb-8 flex items-center gap-3 py-3 ${sidebarCollapsed ? 'justify-center' : 'px-2'}`}>
          <BrandLogo />
          {!sidebarCollapsed && <div className="min-w-0"><p className="font-bold tracking-tight">AutoWorker</p><p className="text-[11px] text-slate-500">Administration SaaS</p></div>}
        </div>
        <nav aria-label="Administration" className="space-y-1">
          {navigation.map(({id,label,icon:Icon})=><button type="button" key={id} onClick={()=>openTab(id)} aria-current={tab===id?'page':undefined} aria-label={label} title={sidebarCollapsed ? label : undefined} className={`flex w-full items-center rounded-xl py-3 text-left text-sm font-semibold transition ${sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${tab===id?'bg-[#21152f] text-white':'text-slate-600 hover:bg-[#f5f3f8]'}`}><Icon size={19} className="shrink-0" aria-hidden="true"/><span className={sidebarCollapsed ? 'sr-only' : 'min-w-0'}>{label}</span></button>)}
        </nav>
        <div className="mt-auto border-t border-[#efedf2] pt-4">
          <button type="button" onClick={onLogout} aria-label="Se déconnecter" title="Se déconnecter" className={`flex w-full items-center rounded-xl py-2 text-sm text-slate-600 hover:bg-rose-50 ${sidebarCollapsed ? 'justify-center' : 'gap-2 px-2'}`}><LogOut size={16} aria-hidden="true"/><span className={sidebarCollapsed ? 'sr-only' : ''}>Se déconnecter</span></button>
        </div>
      </aside>
      <div className={`min-w-0 motion-safe:transition-[padding-left] motion-safe:duration-200 ${sidebarCollapsed ? 'md:pl-[76px]' : 'md:pl-[224px]'}`}>
        <header className="sticky top-0 z-20 border-b border-[#efedf2] bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2 font-bold md:hidden"><BrandLogo className="size-8" />AutoWorker</div>
            <button type="button" onClick={() => setSidebarCollapsed(value => !value)} aria-controls="desktop-sidebar" aria-expanded={!sidebarCollapsed} aria-label={sidebarCollapsed ? 'Développer le menu latéral' : 'Réduire le menu latéral'} title={sidebarCollapsed ? 'Développer le menu latéral' : 'Réduire le menu latéral'} className="hidden size-9 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 md:grid">{sidebarCollapsed ? <PanelLeftOpen size={19} aria-hidden="true" /> : <PanelLeftClose size={19} aria-hidden="true" />}</button>
            <form onSubmit={e=>{e.preventDefault(); if(tab!=='users'&&tab!=='subscriptions'&&tab!=='shops')setTab('shops');}} className="order-last flex min-w-0 basis-full items-center gap-2 rounded-xl bg-[#f5f3f8] px-3 py-2 sm:order-none sm:max-w-md sm:flex-1 sm:basis-auto">
              <Search size={17} className="shrink-0 text-slate-500"/>
              <input aria-label="Rechercher" value={search} onChange={e=>{setSearch(e.target.value);if(tab!=='users'&&tab!=='subscriptions'&&tab!=='shops')setTab('shops');}} placeholder="Rechercher une boutique ou un utilisateur" className="min-w-0 flex-1 bg-transparent text-sm outline-none"/>
            </form>
            <div className="ml-auto flex items-center gap-3">
              <button type="button" onClick={()=>void load()} aria-label="Actualiser les données" className="grid size-9 place-items-center rounded-full hover:bg-[#f5f3f8]"><RefreshCw size={17} className={loading?'animate-spin':''}/></button>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f0e6fa] text-xs font-bold" title={name}>{initials||'A'}</span>
              <button type="button" onClick={onLogout} aria-label="Se déconnecter" className="grid size-9 place-items-center rounded-full bg-[#f5f3f8] md:hidden"><LogOut size={16}/></button>
            </div>
          </div>
          <nav aria-label="Administration mobile" className="flex gap-1 overflow-x-auto px-3 pb-3 md:hidden">
            {navigation.map(({id,label,icon:Icon})=><button type="button" key={id} onClick={()=>openTab(id)} aria-current={tab===id?'page':undefined} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${tab===id?'bg-[#21152f] text-white':'bg-[#f5f3f8] text-slate-600'}`}><Icon size={15}/>{label}</button>)}
          </nav>
        </header>
        <main className="mx-auto min-w-0 max-w-[1600px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{navigation.find(item=>item.id===tab)?.label}</h1>
            <span className="text-xs text-slate-500">Administration plateforme</span>
          </div>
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

      {tab === 'sandbox' && <section className="space-y-4 rounded-2xl border border-slate-200 p-4">
        <h2 className="font-semibold">Meta Sandbox — Administration</h2>
        <form onSubmit={saveBinding} className="space-y-3 rounded-2xl border p-4">
          <h3 className="font-semibold">Configuration Sandbox des boutiques</h3>
          <p className="text-sm text-slate-600">Associez uniquement un véritable compte Sandbox dédié, distinct du compte administrateur. Aucune diffusion. La Page est récupérée automatiquement depuis la boutique.</p>
          <label className="block text-sm">Boutique<select disabled={bindingBusy} required value={bindingShop} onChange={e=>{setBindingShop(e.target.value);setBindingStatus(null);setBindingAccount('');setBindingConfirmed(false);setBindingMessage('');}} className="mt-1 w-full rounded-full border p-3"><option value="">Sélectionner une boutique</option>{shops.filter(shop=>shop.status==='active').map(shop=><option key={shop.id} value={shop.id}>{shop.name}</option>)}</select></label>
          <button type="button" disabled={!bindingShop||bindingBusy} onClick={()=>void checkBinding()} className="rounded-full border px-4 py-2 text-sm disabled:opacity-50">Vérifier la boutique</button>
          {bindingStatus&&<><p className="text-sm">Page Facebook connectée : {bindingStatus.connectedPageId??'Aucune'}</p><p className="text-sm">{bindingStatus.message}</p>
          <label className="block text-sm">Compte Sandbox dédié<input required pattern="act_[0-9]+" disabled={bindingBusy} value={bindingAccount} onChange={e=>{setBindingAccount(e.target.value);setBindingConfirmed(false);}} placeholder="act_..." className="mt-1 w-full rounded-full border p-3"/></label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={bindingConfirmed} disabled={bindingBusy} onChange={e=>setBindingConfirmed(e.target.checked)}/>Je confirme que ce compte et cette Page sont réservés aux tests Sandbox Meta de cette boutique.</label>
          <button disabled={bindingBusy||!bindingStatus.connectedPageId||!bindingConfirmed||!/^act_[0-9]+$/.test(bindingAccount.trim())} className="rounded-full bg-[#21152f] px-4 py-2 text-white disabled:opacity-50">Enregistrer l'association Sandbox</button></>}
          {bindingMessage&&<p role="status" className="text-sm break-words">{bindingMessage}</p>}
        </form>
        <p className="text-sm text-slate-600">Campagnes, ensembles et annonces de test en pause uniquement. Budget fictif, aucune diffusion.</p>
        <button type="button" disabled={sandboxBusy} onClick={()=>void loadSandbox()} className="rounded-xl bg-[#21152f] px-4 py-2 text-white disabled:opacity-50">Vérifier le compte Sandbox</button>
        {sandbox && <form onSubmit={createSandbox} className="space-y-3">
          <p className="text-sm">Compte configuré : {sandbox.accountId} · {sandbox.currency ?? '—'}</p>
          {!sandbox.writesEnabled && <p className="text-sm text-amber-700">{sandbox.confirmationConfigured === false ? 'Variable META_ADS_SANDBOX_CONFIRMED_ACCOUNT_ID absente ou format invalide sur le serveur.' : sandbox.confirmationMatches === false ? 'La variable de confirmation ne correspond pas au compte configuré.' : 'Confirmation indisponible : vérifiez la version du backend.'}</p>}
          <label className="block text-sm">Nom de campagne<input required maxLength={100} value={sandboxName} onChange={e=>setSandboxName(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
          <button disabled={sandboxBusy || !sandbox.writesEnabled || !sandboxName.trim()} className="rounded-xl bg-[#21152f] px-4 py-2 text-white disabled:opacity-50">Créer une campagne Sandbox (PAUSED)</button>
        </form>}
        {sandbox && <form onSubmit={createAdSet} className="space-y-3 rounded-2xl border p-4">
          <h3 className="font-bold">Nouvel ensemble de publicités (Ad Set)</h3>
          <label className="block text-sm">Campagne en pause<select required value={adSetForm.campaignId} onChange={e=>updateAdSet('campaignId',e.target.value)} className="mt-1 w-full rounded-xl border p-3"><option value="">Sélectionner</option>{sandboxCampaigns.filter(c=>c.status==='PAUSED' && c.name.startsWith('[AutoWorker TEST] ')).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="block text-sm">Nom<input required maxLength={100} value={adSetForm.name} onChange={e=>updateAdSet('name',e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
          <div className="grid gap-3 sm:grid-cols-2">
          {([{key:'dailyMga',label:'Budget quotidien (Ar)',min:1,max:1000000,step:1},{key:'duration',label:'Durée (jours)',min:1,max:30,step:1},{key:'mgaPerEur',label:'Taux manuel (Ar pour 1 EUR)',min:1,max:1000000,step:'any'},{key:'ageMin',label:'Âge minimum',min:18,max:65,step:1},{key:'ageMax',label:'Âge maximum (65 = 65+)',min:18,max:65,step:1}] as const).map(f=><label key={f.key} className="block text-sm">{f.label}<input required type="number" min={f.min} max={f.max} step={f.step} value={adSetForm[f.key]} onChange={e=>updateAdSet(f.key,e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>)}
          <label className="block text-sm">Pays<select value={adSetForm.country} onChange={e=>updateAdSet('country',e.target.value)} className="mt-1 w-full rounded-xl border p-3">{[['MG','Madagascar'],['FR','France'],['MU','Maurice'],['KM','Comores'],['RE','La Réunion']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
          </div>
          <fieldset className="space-y-2 text-sm"><legend>Plateformes</legend>{['facebook','instagram'].map(p=><label key={p} className="flex items-center gap-2"><input type="checkbox" checked={adSetForm.platforms.includes(p)} onChange={e=>setAdSetForm(old=>({...old,platforms:e.target.checked?[...old.platforms,p]:old.platforms.filter(x=>x!==p)}))}/>{p}</label>)}</fieldset>
          <p className="rounded-xl bg-slate-50 p-3 text-sm">Budget total indicatif : {totalMga.toLocaleString('fr-FR')} Ar · {totalEur.toFixed(2)} EUR. Début prévu une heure après création. Statut PAUSED.</p>
          <button disabled={sandboxBusy||!sandbox.writesEnabled||sandbox.currency!=='EUR'||!adSetForm.campaignId||!adSetForm.platforms.length||totalEur<=0||totalEur>1000} className="rounded-xl bg-[#21152f] px-4 py-2 text-white disabled:opacity-50">Créer Ad Set Sandbox (PAUSED)</button>
        </form>}
        {adSets.map(a=><div key={a.id} className="rounded-xl border p-3 text-sm"><strong>{a.name}</strong><p>Ad Set {a.id} · {a.status ?? '—'} · {a.lifetimeBudget ?? '—'} centimes</p></div>)}
        {sandbox && <div className="space-y-4">
          <section className="space-y-3 rounded-2xl border p-4">
            <h3 className="font-bold">Contenus publicitaires (Ad Creatives)</h3>
            <p className="text-sm">Page de test : {assets?.pageId ?? 'Non configurée ou indisponible'}. Utilisez une publication Facebook existante de cette Page.</p>
            <form onSubmit={e=>void createAsset(e,'creatives')} className="space-y-3">
              <label className="block text-sm">Nom<input required maxLength={80} value={creativeName} onChange={e=>setCreativeName(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
              <label className="block text-sm">ID publication (PAGE_ID_POST_ID)<input required value={postId} onChange={e=>setPostId(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
              <button disabled={sandboxBusy||!sandbox.writesEnabled||!assets?.pageId||!postId.trim().startsWith(assets.pageId+'_')} className="rounded-xl bg-[#21152f] px-4 py-2 text-white disabled:opacity-50">Créer le contenu Sandbox</button>
            </form>
            {assets?.creatives.map(c=><p key={c.id} className="text-sm break-all">{c.name} · {c.id}</p>)}
          </section>
          <section className="space-y-3 rounded-2xl border p-4">
            <h3 className="font-bold">Nouvelle annonce (Ad)</h3>
            <form onSubmit={e=>void createAsset(e,'ads')} className="space-y-3">
              <label className="block text-sm">Nom<input required maxLength={80} value={adName} onChange={e=>setAdName(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
              <label className="block text-sm">Ad Set PAUSED<select required value={adSetId} onChange={e=>setAdSetId(e.target.value)} className="mt-1 w-full rounded-xl border p-3"><option value="">Sélectionner</option>{adSets.filter(a=>a.status==='PAUSED'&&a.name.startsWith('[AutoWorker TEST] ')).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
              <label className="block text-sm">Contenu<select required value={creativeId} onChange={e=>setCreativeId(e.target.value)} className="mt-1 w-full rounded-xl border p-3"><option value="">Sélectionner</option>{assets?.creatives.filter(c=>c.name.startsWith('[AutoWorker TEST] ')&&assets.pageId&&c.postId?.startsWith(assets.pageId+'_')).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              <button disabled={sandboxBusy||!sandbox.writesEnabled||!assets?.pageId||!adSetId||!creativeId} className="rounded-xl bg-[#21152f] px-4 py-2 text-white disabled:opacity-50">Créer annonce Sandbox (PAUSED)</button>
            </form>
            {assets?.ads.map(a=><p key={a.id} className="text-sm break-all">{a.name} · {a.id} · {a.status??'—'} · état effectif {a.effectiveStatus??'—'}</p>)}
            {assets?.hasMore&&<p className="text-xs">Liste limitée aux 25 premiers objets de chaque type.</p>}
          </section>
          <section className="space-y-3 rounded-2xl border p-4">
            <h3 className="font-bold">Statistiques Sandbox — 30 derniers jours</h3>
            <button type="button" disabled={insightsBusy||sandboxBusy} onClick={()=>void refreshInsights()} className="rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-50">{insightsBusy?'Actualisation…':'Actualiser les statistiques'}</button>
            <p className="text-sm text-slate-600">Données de test, non représentatives des performances réelles.</p>
            {insights?.hasData ? <div className="grid gap-2 sm:grid-cols-2">{[['Impressions',insights.impressions],['Portée',insights.reach],['Clics',insights.clicks],['Dépenses de test',insights.spend===null?null:insights.spend+' '+(insights.currency??'')],['CTR',insights.ctr===null?null:insights.ctr.toFixed(2)+' %']].map(([label,value])=><div key={String(label)} className="rounded-xl bg-slate-50 p-3"><p className="text-xs">{label}</p><p className="font-bold">{value??'—'}</p></div>)}</div>:<p className="text-sm">{insightsBusy||sandboxBusy?'Chargement des statistiques…':insightsError?'Statistiques indisponibles : lecture non confirmée.':insights?'Aucune donnée retournée par Meta pour cette période.':'Statistiques non chargées.'}</p>}
            {insights&&<p className="text-sm">{insights.recommendation}</p>}
            {insightsError&&<p role="status" className="text-sm text-amber-800">{insightsError}</p>}
            {assetError&&<p role="alert" className="text-sm text-red-700">{assetError}</p>}
          </section>
          <section className="space-y-3 rounded-2xl border p-4">
            <h3 className="font-bold">Simulation de frais AutoWorker</h3>
            <label className="block text-sm">Frais de gestion indicatifs (%)<input type="number" min={0} max={100} step="any" value={feeRate} onChange={e=>setFeeRate(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label>
            <p className="text-sm">Frais estimés : {feeRate!==''&&Number(feeRate)>=0&&Number(feeRate)<=100&&Number.isFinite(totalMga)?Math.round(Math.max(0,totalMga)*Number(feeRate)/100).toLocaleString('fr-FR'):'—'} Ar. Aucun prélèvement, aucune facture.</p>
          </section>
        </div>}
        {sandboxMessage && <p role="status" className="text-sm [overflow-wrap:anywhere]">{sandboxMessage}</p>}
        {sandboxCampaigns.map(c=><div key={c.id} className="rounded-xl border p-3 text-sm"><strong>{c.name}</strong><p>{c.id} · {c.status ?? 'Statut inconnu'}</p></div>)}
      </section>}
      {tab === 'users' && <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4">
        <h2 className="font-semibold">Gestion des utilisateurs</h2>
        <input className="w-full min-w-0 rounded-xl border p-3 text-sm" placeholder="Rechercher un utilisateur" value={search} onChange={e=>setSearch(e.target.value)} />
        {users.filter(u=>matches(u.name+' '+u.email)).map(u=><article key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3">
          <div className="min-w-0 [overflow-wrap:anywhere]"><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email} · {u.role} · {u.active?'Actif':'Inactif'}</p></div>
          {u.role!=='super_admin'&&<button className="rounded-lg border px-3 py-2 text-xs" onClick={()=>void toggleUser(u.id,!u.active)}>{u.active?'Désactiver':'Réactiver'}</button>}
        </article>)}
      </section>}
      {tab === 'subscriptions' && <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4">
        <h2 className="font-semibold">Suivi des abonnements</h2>
        <input className="w-full min-w-0 rounded-xl border p-3 text-sm" placeholder="Rechercher une boutique" value={search} onChange={e=>setSearch(e.target.value)} />
        {billingShops.filter(s=>matches(s.name+' '+s.ownerEmail)).map(s=><article key={s.id} className="space-y-1 border-b py-3 [overflow-wrap:anywhere]">
          <p className="font-medium">{s.name}</p><p className="text-sm">Stripe : {s.subscriptionStatus} · échéance : {date(s.subscriptionPeriodEnd)}</p>
          <p className="text-sm">PAPI : {s.papiPeriodEnd&&new Date(s.papiPeriodEnd)>new Date()?'Actif':s.papiPeriodEnd?'Expiré':'Non activé'} · échéance : {date(s.papiPeriodEnd)}</p>
        </article>)}
      </section>}
      {tab === 'payments' && <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4">
        <h2 className="font-semibold">Derniers paiements PAPI connus</h2>
        <p className="text-xs text-slate-500">Dernière référence enregistrée par boutique uniquement. Historique complet Stripe/PAPI et montants non disponibles.</p>
        {billingShops.filter(s=>s.papiLastPaymentReference).map(s=><article key={s.id} className="border-b py-3 [overflow-wrap:anywhere]"><p className="font-medium">{s.name}</p><p className="text-xs">{s.papiLastPaymentReference}</p></article>)}
        {!billingShops.some(s=>s.papiLastPaymentReference)&&<p className="text-sm text-slate-500">Aucune référence enregistrée.</p>}
      </section>}
      {tab === 'system' && <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4">
        <h2 className="font-semibold">Surveillance système</h2>
        <p className="text-sm">Boutiques Meta connectées : {overview?.connectedMetaPages??'—'}</p>
        <p className="text-sm">Accès aux données : {error?'Vérification impossible':overview?'Dernière vérification réussie':'En attente'}</p>
        {overview && Object.entries(overview.globalConfiguration).filter(([,v])=>typeof v==='boolean').map(([k,v])=><div key={k} className="flex flex-wrap justify-between gap-2 text-sm"><span>{k.replace('Configured','')}</span><StatusIndicator configured={v===true}/></div>)}
        <p className="text-xs text-slate-500">Une intégration configurée peut être temporairement indisponible.</p>
        {shops.filter(s=>s.metaConnected).map(s=><div key={s.id} className="border-t pt-2 text-sm [overflow-wrap:anywhere]">{s.name} · {s.lastWebhookStatus??'Aucun événement'} · {date(s.lastWebhookAt)}</div>)}
      </section>}
      {tab === 'overview' && <>
        <section className="grid min-w-0 gap-4 rounded-2xl bg-[#f7f5fa] p-4 sm:grid-cols-2 lg:grid-cols-4 lg:p-5">
          <div className="flex min-w-0 flex-col justify-center gap-3 p-2">
            <h2 className="text-2xl font-bold leading-tight [overflow-wrap:anywhere]">Bonjour, {name.split(' ')[0]} !</h2>
            <p className="text-sm leading-5 text-slate-600">Pilotez les boutiques, les utilisateurs et les abonnements AutoWorker.</p>
            <button type="button" onClick={()=>openTab('shops')} className="inline-flex w-fit items-center gap-2 rounded-full bg-[#21152f] px-4 py-2 text-xs font-semibold text-white">Gérer les boutiques <ArrowRight size={14}/></button>
          </div>
          {[
            {label:'Boutiques actives',value:overview?.activeShops,icon:Store,tab:'shops',tone:'from-[#fff4be] to-[#fff8dd]'},
            {label:'Utilisateurs actifs',value:overview?.totalUsers,icon:Users,tab:'users',tone:'from-[#d9f2ff] to-[#e9f7ff]'},
            {label:'Commandes générées',value:overview?.totalOrders,icon:ShoppingBag,tab:'',tone:'from-[#edddfa] to-[#f7edfd]'},
          ].map(({label,value,icon:Icon,tab:target,tone})=><article key={label} className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-br p-4 ${tone}`}>
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-16 size-40 rounded-full border-[18px] border-white/30"/>
            <div className="relative flex items-center gap-2 text-sm font-semibold"><Icon size={17} className="shrink-0"/>{label}</div>
            <p className="relative mt-4 text-3xl font-bold tabular-nums tracking-tight">{loading ? '—' : <AnimatedNumber value={value} />}</p>
            <p className="relative mt-1 text-xs text-slate-600">Données de la plateforme</p>
            {target&&<button type="button" onClick={()=>openTab(target)} className="relative mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#21152f] px-4 py-2 text-xs font-semibold text-white">Voir tout <ArrowRight size={14}/></button>}
          </article>)}
        </section>
        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
          <section className="grid min-w-0 grid-cols-2 gap-3">
            {[
              {label:'Messages traités',value:overview?.messagesProcessed,icon:MessageSquare,dark:true},
              {label:'Boutiques suspendues',value:overview?.suspendedShops,icon:Store,dark:false},
              {label:'Boutiques enregistrées',value:overview?.totalShops,icon:Store,dark:false},
              {label:'Pages Meta connectées',value:overview?.connectedMetaPages,icon:Webhook,dark:false},
            ].map(({label,value,icon:Icon,dark})=><article key={label} className={`min-w-0 rounded-xl p-4 ${dark?'bg-[#21152f] text-white':'bg-[#f5f3f8]'}`}><Icon size={17}/><p className={`mt-3 text-xs leading-4 ${dark?'text-white/80':'text-slate-600'}`}>{label}</p><p className="mt-2 text-2xl font-bold tabular-nums [overflow-wrap:anywhere]">{loading ? '—' : <AnimatedNumber value={value} />}</p></article>)}
          </section>
                <section className="min-w-0 rounded-2xl bg-[#f5f3f8] p-5">
        <h2 className="font-semibold">Inscriptions mensuelles (180 derniers jours)</h2>
        <p className="mt-1 text-sm text-slate-500">Utilisateurs actifs : {overview?.totalUsers??'—'}</p>
        {months.length===0&&<p className="mt-3 text-sm text-slate-500">Aucune inscription sur la période.</p>}
        {months.map(m=><div key={m} className="mt-3 text-xs"><p>{m}</p>{[['Boutiques',activity.shops.find(x=>x._id===m)?.total??0],['Utilisateurs',activity.users.find(x=>x._id===m)?.total??0]].map(([label,count])=><div key={label} className="mt-1 flex items-center gap-2"><span className="w-24 shrink-0">{label}</span><div className="h-2 flex-1 rounded bg-white"><div className="h-2 rounded bg-[#584073]" style={{width: (Number(count)/maximum*100)+'%'}}/></div><span>{count}</span></div>)}</div>)}
      </section>
          <section className="min-w-0 rounded-2xl bg-[#21152f] p-5 text-white lg:col-span-2 2xl:col-span-1">
            <h2 className="font-semibold">Surveillance de la plateforme</h2>
            <p className="mt-1 text-xs text-white/65">Configuration des intégrations</p>
            <div className="mt-4 space-y-2 rounded-xl bg-white/10 p-3">
              {overview ? Object.entries(overview.globalConfiguration).filter(([,v])=>typeof v==='boolean').map(([k,v])=><div key={k} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="[overflow-wrap:anywhere]">{k.replace('Configured','')}</span><span className={v?'text-emerald-200':'text-amber-200'}>{v?'Configuré':'À configurer'}</span></div>):<p className="text-xs">En attente des données</p>}
            </div>
            <button type="button" onClick={()=>openTab('system')} className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#21152f]">Voir la surveillance <ArrowRight size={14}/></button>
          </section>
        </div>
      </>}
      {(tab === 'overview' || tab === 'shops') && <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <section className="overflow-hidden rounded-2xl bg-[#f7f5fa]">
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
              shops.filter(shop=>tab==='overview'||matches(shop.name+' '+shop.ownerEmail)).map((shop) => (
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
          <section className="rounded-2xl bg-[#f7f5fa] p-5 sm:p-6">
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
                className="w-full rounded-xl bg-[#21152f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3c2954] disabled:opacity-60"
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

          <section className="rounded-2xl bg-[#f7f5fa] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
                <KeyRound size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Configuration globale</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Configuration sécurisée des intégrations.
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
              Les identifiants de connexion sont protégés. La configuration est réservée aux administrateurs techniques.
            </div>
          </section>

          <section className="rounded-2xl bg-[#f7f5fa] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <Webhook size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Activité des intégrations Meta</h2>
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
                : 'Aucun événement reçu.'}
            </p>
          </section>
        </div>
      </div>
      </>}
        </main>
      </div>
    </div>
  );
}
