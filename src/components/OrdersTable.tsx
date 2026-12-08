import { PackageOpen, Plus, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { formatMoney, recognizeDeliveryAddress } from '../services/api';
import type {
  CreateOrderInput,
  DeliveryRecognitionResult,
  Order,
  OrderStatus,
  Product,
} from '../services/api';

interface OrdersTableProps {
  orders: Order[];
  products: Product[];
  canCreateOrders: boolean;
  canUpdateStatus: boolean;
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
  onCreateOrder,
  onStatusChange,
}: OrdersTableProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [customerSenderId, setCustomerSenderId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryRecognition, setDeliveryRecognition] = useState<DeliveryRecognitionResult | null>(null);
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
    setDeliveryRecognition(null);
    setRecognitionError(null);
    setItems([{ productId: '', quantity: 1 }]);
  };

  const createOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingOrder(true);
    try {
      const created = await onCreateOrder({
        customerSenderId: customerSenderId.trim(),
        customerName: customerName.trim(),
        deliveryAddress: deliveryAddress.trim(),
        items,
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
  const orderCurrency = [...selectedCurrencies][0] ?? 'EUR';
  const estimatedTotal = items.reduce((total, item) => {
    const product = products.find((candidate) => candidate._id === item.productId);
    return total + (product?.price ?? 0) * item.quantity;
  }, 0);

  return (
    <div className="min-w-0 w-full space-y-4">
      {canCreateOrders && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/30">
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
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-700 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800"
            >
              {showCreateForm ? <X size={16} /> : <Plus size={16} />}
              {showCreateForm ? 'Fermer' : 'Nouvelle commande'}
            </button>
          </div>
          {showCreateForm && (
            <form
              onSubmit={(event) => void createOrder(event)}
              className="space-y-4 border-t border-slate-100 bg-violet-50/40 p-5 sm:px-6"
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
                    className="w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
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
                    className="w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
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
                    onChange={(event) => { setDeliveryAddress(event.target.value); setDeliveryRecognition(null); setRecognitionError(null); }}
                    className="w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                  />
                  <button
                    type="button"
                    disabled={recognizingAddress || !deliveryAddress.trim()}
                    onClick={() => {
                      setRecognizingAddress(true);
                      setRecognitionError(null);
                      void recognizeDeliveryAddress(deliveryAddress)
                        .then(setDeliveryRecognition)
                        .catch((error: unknown) => setRecognitionError(error instanceof Error ? error.message : 'Reconnaissance impossible.'))
                        .finally(() => setRecognizingAddress(false));
                    }}
                    className="mt-2 rounded-lg border border-violet-200 px-3 py-2 text-xs font-semibold text-violet-700 disabled:opacity-50"
                  >
                    {recognizingAddress ? 'Analyse de l’adresse…' : 'Reconnaître la zone'}
                  </button>
                  {recognitionError && <p className="mt-1 text-xs text-rose-600">{recognitionError}</p>}
                  {deliveryRecognition && (
                    <p className={`mt-1 text-xs ${deliveryRecognition.deliveryAvailable ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {deliveryRecognition.message}
                      {deliveryRecognition.location && <span className="block min-w-0">{[deliveryRecognition.location.city, deliveryRecognition.location.region, deliveryRecognition.location.country].filter(Boolean).join(', ')}</span>}
                      {deliveryRecognition.deliveryZone && <span className="block font-semibold">Zone : {deliveryRecognition.deliveryZone.name} · Livraison : {formatMoney(deliveryRecognition.deliveryZone.fee, deliveryRecognition.deliveryZone.currency ?? 'EUR')}</span>}
                    </p>
                  )}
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
                    className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900 disabled:cursor-not-allowed disabled:opacity-50"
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
                          className="w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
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
                          className="w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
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
                        className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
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

              <div className="flex flex-col gap-3 border-t border-violet-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-slate-700">
                  {mixedCurrencies ? 'Créez une commande séparée pour chaque devise.' : `Total estimé : ${formatMoney(estimatedTotal, orderCurrency)}`}
                </p>
                <button
                  type="submit"
                  disabled={
                    savingOrder || mixedCurrencies ||
                    availableProducts.length === 0 ||
                    items.some((item) => !item.productId)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
                >
                  <Save size={16} />
                  {savingOrder ? 'Création…' : 'Créer la commande'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/30">
        {orders.length === 0 ? (
          <div className="grid min-h-72 place-items-center px-6 text-center">
            <div>
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                <PackageOpen size={22} />
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">Aucune commande</h3>
              <p className="mt-1 text-sm text-slate-500">
                Les commandes enregistrées apparaîtront ici.
              </p>
            </div>
          </div>
        ) : (
          <div className="min-w-0 max-w-full overflow-x-auto">
            <table className="block w-full text-left lg:table lg:min-w-[760px] lg:border-collapse">
              <thead className="hidden bg-slate-50/80 lg:table-header-group">
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-4">Commande</th>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Articles</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Montant</th>
                  <th className="px-6 py-4">Statut</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-slate-100 lg:table-row-group">
                {orders.map((order) => (
                  <tr key={order._id} className="grid min-w-0 grid-cols-1 gap-2 p-4 transition-colors hover:bg-slate-50/70 sm:grid-cols-2 lg:table-row lg:p-0">
                    <td className="block min-w-0 break-words lg:table-cell lg:px-6 lg:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">Commande</span>
                      <span className="font-semibold text-slate-800">
                        #{order._id.slice(-6).toUpperCase()}
                      </span>
                      <p className="mt-1 text-xs text-slate-400">
                        <span className="font-medium text-slate-500">Référence contact :</span> {order.customerSenderId}
                      </p>
                    </td>
                    <td className="block min-w-0 break-words lg:table-cell lg:px-6 lg:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">Client</span>
                      <p className="font-medium text-slate-800">{order.customerName}</p>
                      <p className="mt-1 break-words lg:max-w-48 lg:truncate text-xs text-slate-500">
                        {order.deliveryAddress}
                      </p>
                    </td>
                    <td className="block min-w-0 break-words lg:table-cell lg:px-6 lg:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">Articles</span>
                      <p className="break-words lg:max-w-52 lg:truncate text-sm text-slate-700">
                        {order.items.map((item) => item.productName).join(', ')}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {order.items.reduce((total, item) => total + item.quantity, 0)} article
                        {order.items.reduce((total, item) => total + item.quantity, 0) > 1
                          ? 's'
                          : ''}
                      </p>
                    </td>
                    <td className="block min-w-0 text-sm text-slate-600 lg:table-cell lg:whitespace-nowrap lg:px-6 lg:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">Date</span>
                      {dateFormatter.format(new Date(order.createdAt))}
                    </td>
                    <td className="block min-w-0 font-semibold text-slate-800 lg:table-cell lg:whitespace-nowrap lg:px-6 lg:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">Montant</span>
                      {formatMoney(order.totalAmount, order.currency)}
                    </td>
                    <td className="block min-w-0 break-words lg:table-cell lg:px-6 lg:py-4">
                      <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">Statut</span>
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
                              <option key={status} value={status}>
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-6">
          <span>
            {orders.length} commande{orders.length > 1 ? 's' : ''} chargée
            {orders.length > 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </div>
  );
}
