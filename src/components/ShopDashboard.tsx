import { useEffect, useState } from 'react';
import { ArrowUpRight, Bot, ClipboardList, CreditCard, MessageCircle } from 'lucide-react';
import { api, formatMoney } from '../services/api';
import type { Currency, Order } from '../services/api';
import { AnimatedNumber } from './AnimatedNumber';

type Days = 7 | 30 | 90;
type DashboardData = {
  days: number;
  asOf: string;
  orders: Array<{ _id: { day: string; status: string }; count: number }>;
  paid: Array<{ _id: { day: string; currency: string }; amount: number; count: number }>;
  messages: Array<{ _id: string; count: number }>;
  statuses: Array<{ _id: string; count: number }>;
  recent: Order[];
};

const statuses: Record<string, string> = { pending: 'En attente', confirmed: 'Confirmée', delivered: 'Livrée', cancelled: 'Annulée' };
const panel = 'min-w-0 rounded-2xl border border-[#e4e6df] bg-white p-4 sm:p-6';
const number = (value: number) => value.toLocaleString('fr-FR');

export function ShopDashboard({ onOrders, onConversations }: { onOrders: () => void; onConversations: () => void }) {
  const [days, setDays] = useState<Days>(30);
  const [currency, setCurrency] = useState<Currency>('MGA');
  const [metric, setMetric] = useState<'orders' | 'revenue'>('revenue');
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let running = false;
    const load = async () => {
      if (running) return;
      running = true;
      try {
        const { data: result } = await api.get<DashboardData>('/shop/dashboard', { params: { days } });
        if (active) { setData(result); setError(false); }
      } catch {
        if (active) setError(true);
      } finally { running = false; }
    };
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [days, retry]);

  const ready = data?.days === days;
  const view = ready ? data : null;
  const orderCount = view?.orders.reduce((sum, row) => sum + row.count, 0) ?? 0;
  const paidRows = view?.paid.filter(row => row._id.currency === currency) ?? [];
  const revenue = paidRows.reduce((sum, row) => sum + row.amount, 0);
  const sales = view?.paid.reduce((sum, row) => sum + row.count, 0) ?? 0;
  const replies = view?.messages.find(row => row._id === 'assistant')?.count ?? 0;
  const incoming = view?.messages.find(row => row._id === 'user')?.count ?? 0;
  const statusCount = (status: string) => view?.statuses.find(row => row._id === status)?.count ?? 0;
  const points = Array.from({ length: days }, (_, index) => {
    const end = new Date(view?.asOf ?? Date.now());
    const date = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate() - days + index + 1));
    const day = date.toISOString().slice(0, 10);
    return {
      day,
      label: date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' }),
      value: metric === 'orders'
        ? (view?.orders.filter(row => row._id.day === day).reduce((sum, row) => sum + row.count, 0) ?? 0)
        : paidRows.filter(row => row._id.day === day).reduce((sum, row) => sum + row.amount, 0),
    };
  });
  const max = Math.max(1, ...points.map(point => point.value));
  const focused = points.find(point => point.day === selected) ?? points[points.length - 1];
  const format = (value: number) => metric === 'orders' ? number(value) : formatMoney(value, currency);
  const cards = [
    { label: 'Commandes créées', value: orderCount, icon: ClipboardList, color: 'bg-[#e9f4c8]', detail: 'Toutes les commandes de la période' },
    { label: 'Ventes payées', value: sales, icon: CreditCard, color: 'bg-[#e1f0fb]', detail: 'Paiements vérifiés, hors annulations' },
    { label: 'Revenus vérifiés', value: revenue, icon: CreditCard, color: 'bg-[#f8edca]', detail: 'Encaissements en ' + currency, currency },
    { label: 'Réponses assistant', value: replies, icon: Bot, color: 'bg-[#eee7fa]', detail: 'Messages assistant enregistrés' },
  ];

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-semibold">Performances de votre boutique</p><p className="mt-1 text-xs text-slate-500">Période en UTC · Actualisation toutes les 30 secondes</p></div>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-xl border border-[#e4e6df] bg-white p-1" aria-label="Période">
            {([7, 30, 90] as const).map(period => <button key={period} type="button" aria-pressed={days === period} onClick={() => { setDays(period); setSelected(null); }} className={'rounded-lg px-3 py-2 text-xs font-semibold ' + (days === period ? 'bg-[#171914] text-white' : 'text-slate-600 hover:bg-[#f5f6f2]')}>{period} j</button>)}
          </div>
          <select aria-label="Devise" value={currency} onChange={event => setCurrency(event.target.value as Currency)} className="rounded-xl border border-[#e4e6df] bg-white px-3 text-sm font-medium"><option value="MGA">MGA · Ar</option><option value="EUR">EUR · €</option></select>
        </div>
      </div>
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><span>Impossible d’actualiser les statistiques. {ready ? 'Dernières données conservées.' : 'Veuillez réessayer.'}</span><button type="button" onClick={() => setRetry(value => value + 1)} className="font-semibold underline">Réessayer</button></div>}
      <section aria-label="Indicateurs commerciaux" className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color, detail, currency: cardCurrency }) => <article key={label} className={'min-w-0 rounded-2xl p-4 sm:p-5 ' + color}>
          <div className="flex items-start gap-2 text-xs font-semibold sm:text-sm"><Icon size={17} className="shrink-0" aria-hidden="true" /><span>{label}</span></div>
          <p className="mt-5 text-xl font-bold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-3xl">{ready ? <AnimatedNumber value={value} currency={cardCurrency} /> : '—'}</p>
          <p className="mt-2 text-xs leading-5 text-slate-600">{detail}</p>
        </article>)}
      </section>
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Évolution de l’activité</h2>
            <div className="flex rounded-lg bg-[#f5f6f2] p-1">
              {(['revenue', 'orders'] as const).map(item => <button key={item} type="button" aria-pressed={metric === item} onClick={() => setMetric(item)} className={'rounded-md px-3 py-2 text-xs font-semibold ' + (metric === item ? 'bg-white shadow-sm' : 'text-slate-500')}>{item === 'revenue' ? 'Revenus' : 'Commandes'}</button>)}
            </div>
          </div>
          {!ready ? <div className="mt-6 h-48 animate-pulse rounded-xl bg-[#f5f6f2]" /> : <>
            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2"><p className="text-2xl font-bold tabular-nums [overflow-wrap:anywhere]">{format(focused.value)}</p><p className="text-xs text-slate-500">{focused.label} · {metric === 'revenue' ? 'Paiements vérifiés' : 'Commandes créées'}</p></div>
            <div className="relative mt-5 border-b border-[#e4e6df]">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">{[0, 1, 2, 3].map(line => <span key={line} className="border-t border-dashed border-[#e4e6df]" />)}</div>
              <div className="relative flex h-44 items-end gap-px sm:gap-1" role="group" aria-label="Graphique quotidien interactif">
                {points.map(point => <button key={point.day} type="button" onMouseEnter={() => setSelected(point.day)} onFocus={() => setSelected(point.day)} onClick={() => setSelected(point.day)} aria-label={point.label + ' : ' + format(point.value)} aria-pressed={focused.day === point.day} className="group flex h-full min-w-0 flex-1 items-end justify-center focus-visible:outline-2 focus-visible:outline-[#56721b]"><span style={{ height: Math.max(2, point.value / max * 100) + '%' }} className={'w-full max-w-10 rounded-t-sm motion-safe:transition-[height] motion-safe:duration-300 ' + (focused.day === point.day ? 'bg-[#171914]' : 'bg-[#B5F000] group-hover:bg-[#789f00]')} /></button>)}
              </div>
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-slate-500"><span>{points[0].label}</span><span>{points[Math.floor(points.length / 2)].label}</span><span>{points[points.length - 1].label}</span></div>
            {points.every(point => point.value === 0) && <p className="mt-4 text-center text-xs text-slate-500">Aucune activité pour cet indicateur sur la période.</p>}
          </>}
        </section>
        <section className={panel}>
          <div className="flex items-center gap-2"><Bot size={19} className="text-[#56721b]" /><h2 className="font-semibold">Activité de l’assistant IA</h2></div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Messages privés sur la période et état actuel des conversations.</p>
          <div className="mt-5 space-y-4">
            {[{ label: 'Messages clients', value: incoming }, { label: 'Réponses assistant', value: replies }, { label: 'Gérées par l’IA', value: statusCount('ai_handling') }, { label: 'Intervention humaine', value: statusCount('human_needed') }, { label: 'Conversations clôturées', value: statusCount('closed') }].map(row => <div key={row.label} className="flex items-center justify-between gap-3 border-b border-[#f0f1ed] pb-3 text-sm"><span className="text-slate-600">{row.label}</span><span className="font-bold tabular-nums">{ready ? <AnimatedNumber value={row.value} /> : '—'}</span></div>)}
          </div>
          <button type="button" onClick={onConversations} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold"><MessageCircle size={16} /> Voir les conversations <ArrowUpRight size={15} /></button>
        </section>
      </div>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Commandes récentes</h2><button type="button" onClick={onOrders} className="inline-flex items-center gap-1 text-sm font-semibold">Toutes les commandes <ArrowUpRight size={16} /></button></div>
        <div className="mt-4 divide-y divide-[#eef0ea]">
          {!ready ? <p className="py-5 text-sm text-slate-500">Chargement…</p> : !view?.recent.length ? <p className="py-5 text-sm text-slate-500">Aucune commande sur cette période.</p> : view.recent.map(order => <article key={order._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{order.customerName || 'Client'}</p><p className="mt-1 text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString('fr-FR')}</p></div>
            <div className="flex flex-wrap items-center justify-end gap-3"><span className={'rounded-full px-3 py-1 text-xs font-medium ' + (order.status === 'cancelled' ? 'bg-rose-50 text-rose-700' : order.status === 'delivered' ? 'bg-[#e9f4c8] text-[#374e16]' : 'bg-[#f5f6f2] text-slate-700')}>{statuses[order.status] ?? order.status}</span><span className="text-sm font-semibold tabular-nums">{formatMoney(order.totalAmount, order.currency)}</span></div>
          </article>)}
        </div>
      </section>
    </div>
  );
}
