import { useEffect, useState } from 'react';
import { Search, Users, UserPlus, Heart, MessageCircle, X, Save, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, formatMoney } from '../services/api';
import type { Order, Conversation } from '../services/api';
import { AnimatedNumber } from './AnimatedNumber';

type Segment = 'prospect' | 'new' | 'loyal';
type Client = { _id: string; name: string; orderCount: number; paidCount: number; eur: number; mga: number; lastActivity: string; segment: Segment; tags: string[] };
type ClientList = { page: number; total: number; stats: { _id: Segment; count: number }[]; items: Client[] };
type Detail = { orders: Order[]; orderCount: number; conversation: Pick<Conversation, 'status' | 'messages' | 'updatedAt'> | null; note: string; tags: string[] };
const labels: Record<Segment, string> = { prospect: 'Prospect', new: 'Nouveau client', loyal: 'Client fidèle' };
const tones: Record<Segment, string> = { prospect: 'bg-[#eee7fa] text-[#584073]', new: 'bg-[#e1f0fb] text-[#225988]', loyal: 'bg-[#e9f4c8] text-[#374e16]' };
const orderLabels: Record<string,string> = { pending: 'En attente', confirmed: 'Confirmée', delivered: 'Livrée', cancelled: 'Annulée' };
const date = (value: string) => new Date(value).toLocaleDateString('fr-FR');
const panel = 'min-w-0 rounded-2xl border border-[#e4e6df] bg-white p-4 sm:p-6';
const field = 'w-full min-w-0 rounded-xl border border-[#e4e6df] bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-[#789f00]';

export function ClientsCrm() {
  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState<Segment | ''>('');
  const [page, setPage] = useState(1);
  const [list, setList] = useState<ClientList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<Client | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      void api.get<ClientList>('/shop/clients', { params: { q: query.trim(), segment: segment || undefined, page } })
        .then(({ data }) => { if (active) setList(data); })
        .catch(() => { if (active) { setError('Impossible de charger les clients.'); setList(null); } })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, segment, page, revision]);

  const count = (key: Segment) => list?.stats.find(row => row._id === key)?.count ?? 0;
  const cards = [
    { title: 'Contacts', value: list?.stats.reduce((sum, row) => sum + row.count, 0) ?? 0, icon: Users, tone: 'bg-[#e9f4c8]' },
    { title: 'Prospects', value: count('prospect'), icon: MessageCircle, tone: 'bg-[#eee7fa]' },
    { title: 'Nouveaux clients', value: count('new'), icon: UserPlus, tone: 'bg-[#e1f0fb]' },
    { title: 'Clients fidèles', value: count('loyal'), icon: Heart, tone: 'bg-[#f8edca]' },
  ];

  return <div className="min-w-0 space-y-5">
    <section aria-label="Indicateurs CRM" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map(({title,value,icon:Icon,tone}) => <article key={title} className={'min-w-0 rounded-2xl p-4 ' + tone}><div className="flex items-center gap-2 text-xs font-semibold"><Icon size={18} aria-hidden="true"/>{title}</div><p className="mt-4 text-3xl font-bold tabular-nums">{list ? <AnimatedNumber value={value}/> : '—'}</p></article>)}
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Répertoire clients</h2><p className="mt-1 text-xs text-slate-500">Contacts issus des commandes et des conversations privées.</p></div><button type="button" onClick={() => setRevision(v => v + 1)} className="rounded-xl border border-[#e4e6df] px-3 py-2 text-sm">Actualiser</button></div>
      <div className="mt-5 flex flex-wrap gap-2"><div className="relative min-w-0 flex-1 basis-48"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input aria-label="Rechercher un contact" className={field + ' pl-9'} placeholder="Nom ou identifiant du contact" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></div><select aria-label="Segment client" value={segment} onChange={e => { setSegment(e.target.value as Segment | ''); setPage(1); }} className="max-w-full rounded-xl border border-[#e4e6df] bg-white px-3 py-2 text-sm"><option value="">Tous les segments</option>{Object.entries(labels).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></div>
      {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
      <div className="mt-4 divide-y divide-[#eef0ea]" aria-busy={loading}>
        {loading ? <p className="py-8 text-sm text-slate-500">Chargement…</p> : !list?.items.length ? <p className="py-8 text-sm text-slate-500">Aucun contact trouvé.</p> : list.items.map(client => <button type="button" key={client._id} onClick={() => setSelected(client)} className="flex w-full min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-4 text-left hover:bg-[#f5f6f2] focus-visible:outline-2 focus-visible:outline-[#789f00]">
          <div className="flex min-w-0 flex-1 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#eef5dc] text-sm font-bold">{client.name?.trim().slice(0,2).toUpperCase() || '?'}</span><div className="min-w-0"><p className="font-semibold [overflow-wrap:anywhere]">{client.name || 'Contact sans nom'}</p><p className="mt-1 text-xs text-slate-500 [overflow-wrap:anywhere]">{client._id} · {date(client.lastActivity)}</p><div className="mt-1 flex flex-wrap gap-1">{client.tags.map(tag => <span key={tag} className="rounded-md bg-[#f1f3ed] px-2 py-0.5 text-xs">{tag}</span>)}</div></div></div>
          <div className="min-w-0 text-right text-xs"><span className={'inline-block rounded-full px-2 py-1 font-medium ' + tones[client.segment]}>{labels[client.segment]}</span><p className="mt-1 text-slate-600">{client.paidCount} achat(s) payé(s)</p><p className="mt-1 font-semibold [overflow-wrap:anywhere]">{formatMoney(client.mga, 'MGA')} · {formatMoney(client.eur, 'EUR')}</p></div>
          <ChevronRight size={16} className="shrink-0 text-slate-400"/>
        </button>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef0ea] pt-4 text-xs text-slate-600"><span>{list?.total ?? 0} contact(s) · Page {page}</span><div className="flex gap-2"><button type="button" aria-label="Page précédente" disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)} className="rounded-lg border p-2 disabled:opacity-40"><ChevronLeft size={16}/></button><button type="button" aria-label="Page suivante" disabled={loading || !list || page * 20 >= list.total} onClick={() => setPage(p => p + 1)} className="rounded-lg border p-2 disabled:opacity-40"><ChevronRight size={16}/></button></div></div>
    </section>
    {selected && <ClientProfile key={selected._id} client={selected} onClose={() => setSelected(null)} onSaved={() => setRevision(v => v + 1)}/>}
    <p className="text-xs leading-5 text-slate-500">Segments : prospect = aucun achat vérifié ; nouveau = un achat ; fidèle = au moins deux. Les paiements annulés sont exclus. Les identifiants de contact existants ne sont pas fusionnés par nom.</p>
  </div>;
}

function ClientProfile({ client, onClose, onSaved }: { client: Client; onClose: () => void; onSaved: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [note, setNote] = useState('');
  const [tags, setTags] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const endpoint = '/shop/clients/' + encodeURIComponent(client._id);
  useEffect(() => {
    let active = true;
    void api.get<Detail>(endpoint).then(({data}) => { if (active) { setDetail(data); setNote(data.note); setTags(data.tags.join(', ')); } }).catch(() => { if (active) setError('Impossible de charger la fiche.'); });
    return () => { active = false; };
  }, [endpoint]);
  const save = async () => {
    setSaving(true); setError(''); setSaved(false);
    try { await api.patch(endpoint, { note, tags: tags.split(',').map(t => t.trim()).filter(Boolean) }); setSaved(true); onSaved(); }
    catch { setError('Enregistrement impossible. Maximum : 10 étiquettes de 40 caractères et 4 000 caractères de note.'); }
    finally { setSaving(false); }
  };
  return <section className={panel + ' scroll-mt-24'} aria-label="Fiche client">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-medium text-slate-500">Fiche client</p><h2 className="mt-1 text-xl font-bold [overflow-wrap:anywhere]">{client.name || 'Contact sans nom'}</h2><p className="text-xs text-slate-500 [overflow-wrap:anywhere]">{client._id}</p></div><button type="button" aria-label="Fermer la fiche" onClick={onClose} className="rounded-lg p-2 hover:bg-[#f5f6f2]"><X size={20}/></button></div>
    {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
    {!detail ? <p className="mt-5 text-sm text-slate-500">Chargement de la fiche…</p> : <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-2">
      <div className="space-y-4"><h3 className="font-semibold">Historique commercial ({detail.orderCount})</h3><p className="text-sm">{formatMoney(client.mga, 'MGA')} · {formatMoney(client.eur, 'EUR')} de paiements vérifiés</p><div className="max-h-80 space-y-2 overflow-y-auto">{detail.orders.length ? detail.orders.map(order => <article key={order._id} className="rounded-xl bg-[#f5f6f2] p-3 text-sm"><p className="font-semibold">{date(order.createdAt)} · {formatMoney(order.totalAmount, order.currency)}</p><p className="text-xs text-slate-600">{orderLabels[order.status] || order.status} · {order.paymentStatus === 'verified' ? 'Paiement vérifié' : 'Paiement non vérifié'}</p><p className="mt-1 text-xs [overflow-wrap:anywhere]">{order.items?.map(item => item.productName + ' × ' + item.quantity).join(', ')}</p></article>) : <p className="text-sm text-slate-500">Aucune commande.</p>}</div><p className="text-xs text-slate-500">30 dernières commandes au maximum.</p></div>
      <div className="min-w-0 space-y-4"><h3 className="font-semibold">Notes internes et étiquettes</h3><label className="block text-sm">Étiquettes (séparées par des virgules)<input value={tags} onChange={e => { setTags(e.target.value); setSaved(false); }} className={field + ' mt-2'} maxLength={409} placeholder="VIP, À rappeler…"/></label><label className="block text-sm">Note privée<textarea value={note} onChange={e => { setNote(e.target.value); setSaved(false); }} maxLength={4000} rows={4} className={field + ' mt-2'} placeholder="Informations utiles au suivi client…"/></label><button type="button" disabled={saving} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-full bg-[#171914] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>{saved && <p role="status" className="text-sm text-[#374e16]">Fiche enregistrée.</p>}</div>
      <div className="min-w-0 xl:col-span-2"><h3 className="font-semibold">Derniers échanges privés</h3><div className="mt-3 max-h-72 space-y-2 overflow-y-auto">{detail.conversation?.messages.length ? detail.conversation.messages.map((message,index) => <article key={index} className={'rounded-xl p-3 text-sm [overflow-wrap:anywhere] ' + (message.role === 'assistant' ? 'bg-[#eef5dc]' : 'bg-[#f5f6f2]')}><p className="text-xs font-semibold">{message.role === 'assistant' ? 'Assistant' : 'Client'} · {date(message.timestamp)}</p><p className="mt-1 whitespace-pre-wrap">{message.content}</p></article>) : <p className="text-sm text-slate-500">Aucune conversation enregistrée.</p>}</div><p className="mt-2 text-xs text-slate-500">Historique disponible dans AutoWorker : 30 derniers messages conservés.</p></div>
    </div>}
  </section>;
}
