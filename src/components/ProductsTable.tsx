import {
  Minus,
  Package,
  Pencil,
  Plus,
  Save,
  Search,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { formatMoney } from '../services/api';
import type { Currency, Product, ProductInput } from '../services/api';

interface ProductsTableProps {
  products: Product[];
  savingProductId: string | null;
  canManageProducts: boolean;
  onStockChange: (product: Product, nextStock: number) => void;
  onSaveProduct: (input: ProductInput, productId?: string) => Promise<boolean>;
}


export function ProductsTable({
  products,
  savingProductId,
  canManageProducts,
  onStockChange,
  onSaveProduct,
}: ProductsTableProps) {
  const [query, setQuery] = useState('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [stockQuantity, setStockQuantity] = useState('');
  const [linkedPostIds, setLinkedPostIds] = useState('');
  const [savingForm, setSavingForm] = useState(false);
  const filteredProducts = useMemo(
    () =>
      products.filter((product) =>
        product.name.toLocaleLowerCase('fr-FR').includes(query.toLocaleLowerCase('fr-FR')),
      ),
    [products, query],
  );

  const resetForm = () => {
    setEditingProductId(null);
    setName('');
    setPrice('');
    setCurrency('EUR');
    setStockQuantity('');
    setLinkedPostIds('');
  };

  const startEditing = (product: Product) => {
    setEditingProductId(product._id);
    setName(product.name);
    setPrice(String(product.price));
    setCurrency(product.currency ?? 'EUR');
    setStockQuantity(String(product.stockQuantity));
    setLinkedPostIds(product.linkedPostIds?.join('\n') ?? '');
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingForm(true);
    try {
      const saved = await onSaveProduct(
        {
          name: name.trim(),
          price: Number(price),
          currency,
          stockQuantity: Number(stockQuantity),
          linkedPostIds: [
            ...new Set(
              linkedPostIds
                .split(/[,\r\n]+/)
                .map((postId) => postId.trim())
                .filter(Boolean),
            ),
          ],
        },
        editingProductId ?? undefined,
      );
      if (saved) resetForm();
    } finally {
      setSavingForm(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/30">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-semibold text-slate-900">Catalogue produits</h2>
          <p className="mt-1 text-sm text-slate-500">
            {canManageProducts
              ? 'Ajoutez des produits, modifiez leurs informations et ajustez le stock.'
              : 'Ajustez les quantités disponibles en temps réel.'}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative block w-full sm:max-w-xs">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un produit"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
            />
          </label>
          {canManageProducts && (
            <button
              type="button"
              onClick={() => {
                if (editingProductId === '') {
                  resetForm();
                } else {
                  setEditingProductId('');
                  setName('');
                  setPrice('');
    setCurrency('EUR');
                  setStockQuantity('');
                  setLinkedPostIds('');
                }
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-700 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800"
            >
              {editingProductId === '' ? <X size={16} /> : <Plus size={16} />}
              {editingProductId === '' ? 'Fermer' : 'Ajouter un produit'}
            </button>
          )}
        </div>
      </div>

      {canManageProducts && editingProductId !== null && (
        <form
          onSubmit={(event) => void saveProduct(event)}
          className="grid gap-3 border-b border-slate-100 bg-violet-50/40 p-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr]"
        >
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Nom du produit
            </span>
            <input
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Prix
            </span>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Devise</span>
            <select value={currency} onChange={(event) => setCurrency(event.target.value as Currency)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="EUR">Euro (€)</option>
              <option value="MGA">Ariary (Ar)</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Quantité en stock
            </span>
            <input
              required
              type="number"
              min="0"
              step="1"
              value={stockQuantity}
              onChange={(event) => setStockQuantity(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block sm:col-span-2 lg:col-span-4">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              IDs des publications Meta (facultatif)
            </span>
            <textarea
              rows={2}
              value={linkedPostIds}
              onChange={(event) => setLinkedPostIds(event.target.value)}
              placeholder="Un ID par ligne ou séparés par des virgules"
              aria-describedby="linked-post-ids-help"
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
            <span
              id="linked-post-ids-help"
              className="mt-1 block text-xs text-slate-500"
            >
              Les commentaires sur ces publications pourront être associés à ce produit.
            </span>
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingForm}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
            >
              <Save size={16} />
              {savingForm
                ? 'Enregistrement…'
                : editingProductId
                  ? 'Enregistrer'
                  : 'Créer le produit'}
            </button>
          </div>
        </form>
      )}

      {filteredProducts.length === 0 ? (
        <div className="grid min-h-72 place-items-center px-6 text-center">
          <div>
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
              <Package size={22} />
            </span>
            <h3 className="mt-4 font-semibold text-slate-900">
              {products.length === 0 ? 'Aucun produit au catalogue' : 'Aucun résultat'}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {products.length === 0
                ? 'Les produits de votre catalogue apparaîtront ici.'
                : 'Essayez un autre nom de produit.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredProducts.map((product) => {
            const isSaving = savingProductId === product._id;
            const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 5;

            return (
              <article
                key={product._id}
                className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700">
                    <Package size={20} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-slate-800">
                      {product.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatMoney(product.price, product.currency)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end sm:gap-5">
                  <div className="min-w-24">
                    <span
                      className={`inline-flex items-center gap-1.5 text-sm font-medium ${
                        product.stockQuantity === 0
                          ? 'text-rose-600'
                          : isLowStock
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {isLowStock || product.stockQuantity === 0 ? (
                        <TriangleAlert size={15} />
                      ) : (
                        <span className="size-2 rounded-full bg-emerald-500" />
                      )}
                      {product.stockQuantity === 0
                        ? 'Rupture'
                        : isLowStock
                          ? 'Stock faible'
                          : 'En stock'}
                    </span>
                    <p className="mt-1 text-xs text-slate-500">
                      {product.stockQuantity} unité{product.stockQuantity > 1 ? 's' : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Retirer une unité de ${product.name}`}
                      disabled={isSaving || product.stockQuantity === 0}
                      onClick={() => onStockChange(product, product.stockQuantity - 1)}
                      className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Ajouter une unité à ${product.name}`}
                      disabled={isSaving}
                      onClick={() => onStockChange(product, product.stockQuantity + 1)}
                      className="grid size-9 place-items-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-700 disabled:cursor-wait disabled:opacity-50"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  {canManageProducts && (
                    <button
                      type="button"
                      onClick={() => startEditing(product)}
                      aria-label={`Modifier ${product.name}`}
                      className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <div className="border-t border-slate-100 px-6 py-3 text-xs text-slate-500">
        {filteredProducts.length} produit{filteredProducts.length > 1 ? 's' : ''} affiché{filteredProducts.length > 1 ? 's' : ''}
      </div>
    </section>
  );
}
