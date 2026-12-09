import { PackageOpen, Plus, Save, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { fetchPaymentProof, formatMoney, quoteOrder, reviewOrderPayment } from '../services/api';
import type {
  CreateOrderInput,
  OrderQuote,
  Order,
  OrderStatus,
  Product,
} from '../services/api';

interface OrdersTableProps {
  orders: Order[];
  products: Product[];
  canCreateOrders: boolean;
  canUpdateStatus: boolean;
  canReviewPayments: boolean;
  onPaymentReviewed: (order: Order) => void;
  onCreateOrder: (input: CreateOrderInput) => Promise<boolean>;
  onStatusChange: (orderId: string, status: OrderStatus) => Promise<boolean>;
}

const statusLabels: Record<OrderStatus, string> = {
  pending: 'À traiter',
  confirmed: 'Confirmée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

const statusStyles: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  confirmed: 'bg-sky-50 text-sky-700 ring-sky-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};


const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function OrdersTable({
  orders,
  products,
  canCreateOrders,
  canUpdateStatus,
  canReviewPayments,
  onPaymentReviewed,
  onCreateOrder,
  onStatusChange,
}: OrdersTableProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const filteredOrders = orders.filter(order => (orderStatusFilter === 'all' || order.status === orderStatusFilter) && [order._id, order.customerName, order.customerSenderId, order.deliveryAddress, ...order.items.map(item => item.productName)].some(value => String(value ?? '').toLocaleLowerCase('fr-FR').includes(orderQuery.trim().toLocaleLowerCase('fr-FR'))));
  const [paymentError, setPaymentError] = useState('');
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [proofPreview, setProofPreview] = useState<{ orderId: string; hash: string; url: string } | null>(null);
  const [fundsReceived, setFundsReceived] = useState(false);
  useEffect(() => {
    const url = proofPreview?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [proofPreview]);
  const openProof = async (order: Order) => {
    if (!order.paymentProofHash) return;
    setPaymentError('');
    setPaymentBusy(true);
    setFundsReceived(false);
    try {
      const blob = await fetchPaymentProof(order._id);
      setProofPreview({ orderId: order._id, hash: order.paymentProofHash, url: URL.createObjectURL(blob) });
    } catch { setPaymentError('Impossible de charger la capture. Actualisez les commandes.'); }
    finally { setPaymentBusy(false); }
  };
  const reviewProof = async (decision: 'verified' | 'rejected') => {
    if (!proofPreview || (decision === 'verified' && !fundsReceived)) return;
    setPaymentBusy(true);
    setPaymentError('');
    try {
      const updated = await reviewOrderPayment(proofPreview.orderId, proofPreview.hash, decision);
      onPaymentReviewed(updated);
      setProofPreview(null);
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      setPaymentError(typeof message === 'string' ? message : 'Impossible de vérifier ce paiement.');
    } finally { setPaymentBusy(false); }
  };
  const previewOrder = proofPreview ? orders.find(order => order._id === proofPreview.orderId && order.paymentProofHash === proofPreview.hash) : undefined;
  const [customerSenderId, setCustomerSenderId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderQuote, setOrderQuote] = useState<OrderQuote | null>(null);
  const [quoteKey, setQuoteKey] = useState('');
  const [recognizingAddress, setRecognizingAddress] = useState(false);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);
  const [items, setItems] = useState([{ productId: '', quantity: 1 }]);
  const [savingOrder, setSavingOrder] = useState(false);
  const [savingOrderIds, setSavingOrderIds] = useState<Set<string>>(
    () => new Set(),
  );

  const resetForm = () => {
    setCustomerSenderId('');
    setCustomerName('');
    setDeliveryAddress('');
    setOrderQuote(null);
    setRecognitionError(null);
    setItems([{ productId: '', quantity: 1 }]);
  };

  const createOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validQuote) return;
    setSavingOrder(true);
    try {
      const created = await onCreateOrder({
        customerSenderId: customerSenderId.trim(),
        customerName: customerName.trim(),
        deliveryAddress: deliveryAddress.trim(),
        items,
        expectedTotal: validQuote.totalAmount,
        expectedCurrency: validQuote.currency,
      });
      if (created) {
        resetForm();
        setShowCreateForm(false);
      }
    } finally {
      setSavingOrder(false);
    }
  };

  const changeStatus = async (orderId: string, status: OrderStatus) => {
    setSavingOrderIds((current) => new Set(current).add(orderId));
    try {
      await onStatusChange(orderId, status);
    } finally {
      setSavingOrderIds((current) => {
        const next = new Set(current);
        next.delete(orderId);
        return next;
      });
    }
  };

  const availableProducts = products.filter((product) => product.isAvailable);
  const selectedCurrencies = new Set(items.flatMap(item => {
    const product = products.find(candidate => candidate._id === item.productId);
    return product ? [product.currency ?? 'EUR'] : [];
  }));
  const mixedCurrencies = selectedCurrencies.size > 1;
  const currentQuoteKey = JSON.stringify([deliveryAddress.trim(), items]);
  const validQuote = quoteKey === currentQuoteKey ? orderQuote : null;
  const calculateQuote = async () => {
    const requestedKey = currentQuoteKey;
    setRecognizingAddress(true);
    setRecognitionError(null);
    setOrderQuote(null);
    try {
      const result = await quoteOrder({ deliveryAddress: deliveryAddress.trim(), items });
      setOrderQuote(result);
      setQuoteKey(requestedKey);
    } catch (error: unknown) {
      const response = (error as { response?: { data?: { message?: string | string[] } } }).response;
      const message = response?.data?.message;
      setRecognitionError(Array.isArray(message) ? message.join(', ') : message || (error instanceof Error ? error.message : 'Calcul impossible.'));
    } finally {
      setRecognizingAddress(false);
    }
  };

  return (
    <div className="min-w-0 w-full space-y-4">
      {paymentError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{paymentError}</p>}
      {proofPreview && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Justificatif de paiement">
          <div className="max-h-[90vh] w-full max-w-xl overflow-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Capture de paiement</h3>
              <button type="button" disabled={paymentBusy} onClick={() => setProofPreview(null)} aria-label="Fermer" className="rounded-lg p-2"><X size={20}/></button>
            </div>
            <img src={proofPreview.url} alt="Justificatif envoyé par le client" className="mx-auto max-h-[45vh] max-w-full object-contain"/>
            {paymentError && <p role="alert" className="mt-2 text-sm text-rose-700">{paymentError}</p>}
            {previewOrder && <div className="mt-3 space-y-1 text-sm text-slate-700">
              <p>Total attendu : {formatMoney(previewOrder.totalAmount, previewOrder.currency)}</p>
              <p>Référence lue : {previewOrder.paymentReference || 'Non reconnue'}</p>
              <p>Montant lu : {previewOrder.paymentProofAmount != null && previewOrder.paymentProofCurrency ? formatMoney(previewOrder.paymentProofAmount, previewOrder.paymentProofCurrency) : 'Non reconnu'}</p>
              {previewOrder.paymentReviewReason && <p className="text-amber-700">{previewOrder.paymentReviewReason}</p>}
            </div>}
            {previewOrder?.papiOrderReference && <p className="mt-3 text-sm text-slate-600">Cette commande est liée à Papi. Seul le statut de paiement confirmé par Papi permet de valider la commande.</p>}
            {previewOrder?.paymentStatus === 'review' && previewOrder.status === 'pending' && !previewOrder.papiOrderReference && (
              <div className="mt-4 space-y-3 border-t border-[#e4e6df] pt-3">
                <p className="text-sm text-slate-600">Une capture ne prouve pas la réception des fonds. Vérifiez la transaction directement dans votre compte de paiement.</p>
                <label className="flex gap-2 text-sm"><input type="checkbox" checked={fundsReceived} onChange={event => setFundsReceived(event.target.checked)}/> J’ai vérifié la réception réelle du montant et de la référence sur le compte de la boutique.</label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={paymentBusy || !fundsReceived || !previewOrder.paymentReference || previewOrder.paymentProofAmount !== previewOrder.totalAmount || previewOrder.paymentProofCurrency !== (previewOrder.currency ?? 'EUR')} onClick={() => void reviewProof('verified')} className="rounded-xl bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirmer le paiement</button>
                  <button type="button" disabled={paymentBusy} onClick={() => void reviewProof('rejected')} className="rounded-xl border border-rose-200 px-3 py-2 text-sm text-rose-700">Refuser le justificatif</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {canCreateOrders && (
        <section className="overflow-hidden rounded-2xl border border-[#e4e6df] bg-white shadow-sm">
          <div className="flex flex-col items-stretch gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-semibold text-slate-900">Gestion des commandes</h2>
              <p className="mt-1 text-sm text-slate-500">
                Créez une commande client à partir des produits disponibles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (showCreateForm) resetForm();
                setShowCreateForm((current) => !current);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[35px] bg-[#171914] px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#30362a]"
            >
              {showCreateForm ? <X size={16} /> : <Plus size={16} />}
              {showCreateForm ? 'Fermer' : 'Nouvelle commande'}
            </button>
          </div>
          {showCreateForm && (
            <form
              onSubmit={(event) => void createOrder(event)}
              className="space-y-4 border-t border-[#eceee7] bg-[#f0f6df]/40 p-5 sm:px-6"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">
                    Identifiant du contact
                  </span>
                  <input
                    required
                    maxLength={200}
                    value={customerSenderId}
                    onChange={(event) => setCustomerSenderId(event.target.value)}
                    className="w-full min-w-0 max-w-full rounded-xl border border-[#e4e6df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]"
                  />
                  <span className="mt-1 block text-[11px] text-slate-500">Pour les commandes créées par l’IA depuis Messenger ou Instagram, cet identifiant est rempli automatiquement.</span>
                </label>
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">
                    Nom du client
                  </span>
                  <input
                    required
                    maxLength={120}
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    className="w-full min-w-0 max-w-full rounded-xl border border-[#e4e6df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]"
                  />
                </label>
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">
                    Adresse de livraison
                  </span>
                  <input
                    required
                    maxLength={300}
                    value={deliveryAddress}
                    onChange={(event) => { setDeliveryAddress(event.target.value); setOrderQuote(null); setRecognitionError(null); }}
                    className="w-full min-w-0 max-w-full rounded-xl border border-[#e4e6df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">Articles</span>
                  <button
                    type="button"
                    disabled={availableProducts.length === 0}
                    onClick={() =>
                      setItems((current) => [
                        ...current,
                        { productId: '', quantity: 1 },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#374e16] hover:text-[#23350a] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus size={14} /> Ajouter un article
                  </button>
                </div>
                {items.map((item, index) => {
                  const selectedProduct = products.find(
                    (product) => product._id === item.productId,
                  );
                  return (
                    <div
                      key={index}
                      className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px_auto]"
                    >
                      <label className="block min-w-0">
                        <span className="sr-only">Produit {index + 1}</span>
                        <select
                          required
                          value={item.productId}
                          onChange={(event) =>
                            setItems((current) =>
                              current.map((entry, itemIndex) =>
                                itemIndex === index
                                  ? { ...entry, productId: event.target.value }
                                  : entry,
                              ),
                            )
                          }
                          className="w-full min-w-0 max-w-full rounded-xl border border-[#e4e6df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]"
                        >
                          <option value="">Choisir un produit disponible</option>
                          {availableProducts.map((product) => (
                            <option key={product._id} value={product._id}>
                              {product.name} · {formatMoney(product.price, product.currency)} ·{' '}
                              {product.stockQuantity} en stock
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block min-w-0">
                        <span className="sr-only">Quantité de l’article {index + 1}</span>
                        <input
                          required
                          type="number"
                          min="1"
                          max={selectedProduct?.stockQuantity}
                          step="1"
                          value={item.quantity}
                          onChange={(event) =>
                            setItems((current) =>
                              current.map((entry, itemIndex) =>
                                itemIndex === index
                                  ? { ...entry, quantity: Number(event.target.value) }
                                  : entry,
                              ),
                            )
                          }
                          aria-label={`Quantité de l’article ${index + 1}`}
                          className="w-full min-w-0 max-w-full rounded-xl border border-[#e4e6df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={items.length === 1}
                        onClick={() =>
                          setItems((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                        aria-label={`Supprimer l’article ${index + 1}`}
                        className="grid size-10 place-items-center rounded-xl border border-[#e4e6df] text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
                {availableProducts.length === 0 && (
                  <p className="text-xs text-amber-700">
                    Ajoutez d’abord un produit avec du stock pour créer une commande.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-3 border-t border-[#e0e9cb] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 text-sm text-slate-700">
                  {mixedCurrencies ? <p className="text-rose-600">Créez une commande séparée pour chaque devise.</p> : validQuote ? (
                    <>
                      <p>Sous-total : {formatMoney(validQuote.subtotal, validQuote.currency)}</p>
                      <p>Livraison{validQuote.deliveryZoneName ? ` (${validQuote.deliveryZoneName})` : ''} : {formatMoney(validQuote.deliveryFee, validQuote.currency)}</p>
                      <p className="font-semibold">Total à payer : {formatMoney(validQuote.totalAmount, validQuote.currency)}</p>
                    </>
                  ) : <p>Calculez le total avec les frais de livraison avant de créer la commande.</p>}
                  {recognitionError && <p className="text-xs text-rose-600">{recognitionError}</p>}
                  <button type="button" disabled={recognizingAddress || savingOrder || recognizingAddress || !validQuote || mixedCurrencies || !deliveryAddress.trim() || items.some(item => !item.productId || !Number.isInteger(item.quantity) || item.quantity < 1)} onClick={() => void calculateQuote()} className="rounded-lg border border-[#d7e7b6] px-3 py-2 text-xs font-semibold text-[#374e16] disabled:opacity-50">
                    {recognizingAddress ? 'Calcul en cours…' : 'Calculer le total'}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={
                    savingOrder || mixedCurrencies ||
                    availableProducts.length === 0 ||
                    items.some((item) => !item.productId)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#30362a] disabled:cursor-wait disabled:opacity-60"
                >
                  <Save size={16} />
                  {savingOrder ? 'Création…' : 'Créer la commande'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <div className="min-w-0 overflow-hidden rounded-xl border border-[#e4e6df] bg-white">
        <div className="flex min-w-0 flex-col gap-3 border-b border-[#eceee7] p-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
          <div><h2 className="font-semibold text-slate-900">Liste des commandes</h2><p className="mt-1 text-xs text-slate-500">{filteredOrders.length} sur {orders.length} commande(s) chargée(s)</p></div>
          <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_160px]">
            <input aria-label="Rechercher une commande" type="search" value={orderQuery} onChange={event => setOrderQuery(event.target.value)} placeholder="Client, référence, article…" className="min-w-0 rounded-lg border border-[#e4e6df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]" />
            <select aria-label="Filtrer les commandes" value={orderStatusFilter} onChange={event => setOrderStatusFilter(event.target.value as typeof orderStatusFilter)} className="min-w-0 rounded-lg border border-[#e4e6df] bg-white px-3 py-2.5 text-sm"><option value="all">Tous les statuts</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </div>
        </div>
        {filteredOrders.length === 0 ? (
          <div className="grid min-h-72 place-items-center px-6 text-center">
            <div>
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                <PackageOpen size={22} />
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">{orders.length === 0 ? "Aucune commande" : "Aucun résultat"}</h3>
              <p className="mt-1 text-sm text-slate-500">
                {orders.length === 0 ? 'Les commandes enregistrées apparaîtront ici.' : 'Modifiez votre recherche ou le filtre de statut.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="min-w-0 max-w-full overflow-x-auto">
            <table className="block w-full text-left xl:table xl:min-w-[760px] xl:border-collapse">
              <thead className="hidden bg-slate-50/80 xl:table-header-group">
                <tr className="border-b border-[#e4e6df] text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Commande</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Articles</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Montant</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-[#eceee7] xl:table-row-group">
                {filteredOrders.map((order) => (
                  <tr key={order._id} className="grid min-w-0 grid-cols-1 gap-4 p-4 transition-colors hover:bg-slate-50/70 sm:grid-cols-2 xl:table-row xl:p-0">
                    <td className="block min-w-0 break-words xl:table-cell xl:px-4 xl:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 xl:hidden">Commande</span>
                      <span className="font-semibold text-slate-800">
                        #{order._id.slice(-6).toUpperCase()}
                      </span>
                      <p className="mt-1 text-xs text-slate-400">
                        <span className="font-medium text-slate-500">Référence contact :</span> {order.customerSenderId}
                      </p>
                    </td>
                    <td className="block min-w-0 break-words xl:table-cell xl:px-4 xl:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 xl:hidden">Client</span>
                      <p className="font-medium text-slate-800">{order.customerName}</p>
                      <p className="mt-1 break-words xl:max-w-48 xl:truncate text-xs text-slate-500">
                        {order.deliveryAddress}
                      </p>
                    </td>
                    <td className="block min-w-0 break-words xl:table-cell xl:px-4 xl:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 xl:hidden">Articles</span>
                      <p className="break-words xl:max-w-52 xl:truncate text-sm text-slate-700">
                        {order.items.map((item) => item.productName).join(', ')}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {order.items.reduce((total, item) => total + item.quantity, 0)} article
                        {order.items.reduce((total, item) => total + item.quantity, 0) > 1
                          ? 's'
                          : ''}
                      </p>
                    </td>
                    <td className="block min-w-0 text-sm text-slate-600 xl:table-cell xl:whitespace-nowrap xl:px-4 xl:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 xl:hidden">Date</span>
                      {dateFormatter.format(new Date(order.createdAt))}
                    </td>
                    <td className="block min-w-0 font-semibold text-slate-800 xl:table-cell xl:whitespace-nowrap xl:px-4 xl:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 xl:hidden">Montant</span>
                      {order.subtotal !== undefined && <p className="text-xs font-normal text-slate-500">Articles : {formatMoney(order.subtotal, order.currency)}</p>}
                      {order.deliveryFee !== undefined && <p className="text-xs font-normal text-slate-500">Livraison : {formatMoney(order.deliveryFee, order.currency)}</p>}
                      {formatMoney(order.totalAmount, order.currency)}
                    </td>
                    <td className="block min-w-0 break-words xl:table-cell xl:px-4 xl:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 xl:hidden">Statut</span>
                      {canUpdateStatus ? (
                        <label className="block min-w-0">
                          <span className="sr-only">
                            Statut de la commande {order._id.slice(-6)}
                          </span>
                          <select
                            value={order.status}
                            disabled={savingOrderIds.has(order._id)}
                            onChange={(event) =>
                              void changeStatus(
                                order._id,
                                event.target.value as OrderStatus,
                              )
                            }
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset outline-none disabled:cursor-wait disabled:opacity-60 ${statusStyles[order.status]}`}
                          >
                            {Object.entries(statusLabels).map(([status, label]) => (
                              <option key={status} value={status} disabled={Boolean((order.paymentStatus && order.paymentStatus !== 'verified' && (status === 'confirmed' || status === 'delivered')) || (order.papiOrderReference && ((status === 'cancelled' && !['EXPIRED', 'DISABLED'].includes(order.papiLinkStatus ?? '')) || (status === 'pending' && order.paymentStatus === 'verified'))))}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[order.status]}`}
                        >
                          <span className="size-1.5 rounded-full bg-current" />
                          {statusLabels[order.status]}
                        </span>
                      )}
                      {order.paymentStatus && (
                        <div className="mt-2 space-y-1 text-xs">
                          <p className={order.paymentStatus === 'verified' ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                            {{ awaiting: 'Paiement en attente', review: 'Capture à vérifier', rejected: 'Justificatif refusé', verified: 'Paiement vérifié' }[order.paymentStatus]}
                          </p>
                          {order.papiOrderReference && <p className="text-slate-500">Papi : {order.paymentStatus === 'verified' ? 'paiement réel confirmé' : order.papiLinkStatus === 'EXPIRED' ? 'lien expiré' : order.papiLinkStatus === 'DISABLED' ? 'lien désactivé' : 'vérification automatique'}</p>}
                          {order.papiOrderReference && order.paymentStatus === 'verified' && <p className="text-slate-500">{order.papiNotificationSentAt ? 'Client notifié' : 'Notification client en attente'}</p>}
                          {order.paymentVerifiedBy && <p className="text-slate-500">{order.paymentVerifiedBy === 'provider' ? 'Vérifié par le prestataire' : 'Vérifié par la boutique'}</p>}
                          {canReviewPayments && order.paymentProofHash && <button type="button" disabled={paymentBusy} onClick={() => void openProof(order)} className="rounded-lg border border-[#d7e7b6] px-2 py-1 font-medium text-[#374e16] disabled:opacity-50">Voir la capture</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eceee7] px-4 py-3 text-xs text-slate-500 sm:px-6">
          <span>
            {filteredOrders.length} commande{filteredOrders.length > 1 ? 's' : ''} affichée{filteredOrders.length > 1 ? 's' : ''} sur {orders.length}
          </span>
        </div>
      </div>
    </div>
  );
}
