import { useCallback, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { fetchMetaPublicationImports } from '../services/api';
import type { MetaPublicationImport } from '../services/api';

function statusLabel(status: MetaPublicationImport['status']): string {
  if (status === 'imported') return 'Produit ajouté';
  if (status === 'pending_review') return 'À vérifier';
  return 'À analyser';
}

function statusClass(status: MetaPublicationImport['status']): string {
  if (status === 'imported') return 'bg-emerald-50 text-emerald-700';
  if (status === 'pending_review') return 'bg-amber-50 text-amber-700';
  return 'bg-slate-100 text-slate-600';
}

export function MetaPublicationImportsPanel() {
  const [items, setItems] = useState<MetaPublicationImport[]>([]);
  const [loading, setLoading] = useState(true);
  const [platform, setPlatform] = useState<'all' | 'facebook' | 'instagram'>('all');
  const [status, setStatus] = useState<'all' | MetaPublicationImport['status']>('all');
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await fetchMetaPublicationImports());
    } catch {
      setError('Impossible de charger les publications importées. Vérifiez que vous êtes connecté avec un compte propriétaire de boutique.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // The backend imports publications independently; this only refreshes the view.
    const intervalId = window.setInterval(() => {
      void load();
    }, 10000);
    return () => window.clearInterval(intervalId);
  }, [load]);

  const importedCount = items.filter((item) => item.status === 'imported').length;
  const candidatesCount = items.filter((item) => item.status === 'pending_review').length;
  const ignoredCount = items.filter((item) => item.status === 'ignored').length;
  const filtered = items.filter(item => (platform === 'all' || item.platform === platform) && (status === 'all' || item.status === status) && [item.caption, item.extractedName, item.extractedDescription].some(value => (value ?? '').toLocaleLowerCase('fr-FR').includes(query.trim().toLocaleLowerCase('fr-FR'))));

  return (
    <section className="min-w-0 rounded-xl border border-[#e4e6df] bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Publications importées</h2>
          <p className="mt-1 text-xs text-slate-500">
            Importation automatique des publications et détection des produits par l’IA. Actualisation toutes les 10 secondes.
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3 sm:p-4"><p className="text-xs text-emerald-700">Produits ajoutés</p><p className="mt-1 text-xl font-bold text-emerald-800">{importedCount}</p></div>
        <div className="rounded-lg border border-amber-100 bg-amber-50/60 p-3 sm:p-4"><p className="text-xs text-amber-700">À vérifier</p><p className="mt-1 text-xl font-bold text-amber-800">{candidatesCount}</p></div>
        <div className="rounded-lg border border-[#e4e6df] bg-slate-50 p-3 sm:p-4"><p className="text-xs text-slate-600">Non reconnus</p><p className="mt-1 text-xl font-bold text-slate-800">{ignoredCount}</p></div>
      </div>

      <div className="mt-5 grid gap-2 border-y border-[#eceee7] py-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_180px]">
        <input type="search" aria-label="Rechercher une publication" value={query} onChange={event => setQuery(event.target.value)} placeholder="Rechercher une publication…" className="min-w-0 rounded-lg border border-[#e4e6df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]" />
        <select aria-label="Plateforme" value={platform} onChange={event => setPlatform(event.target.value as typeof platform)} className="min-w-0 rounded-lg border border-[#e4e6df] bg-white px-3 py-2.5 text-sm"><option value="all">Toutes les plateformes</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option></select>
        <select aria-label="Statut de la publication" value={status} onChange={event => setStatus(event.target.value as typeof status)} className="min-w-0 rounded-lg border border-[#e4e6df] bg-white px-3 py-2.5 text-sm"><option value="all">Tous les statuts</option><option value="imported">Produit ajouté</option><option value="pending_review">À vérifier</option><option value="ignored">Non reconnu</option></select>
      </div>
      <p className="mt-3 text-xs text-slate-500">{filtered.length} publication(s) affichée(s)</p>
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Chargement des publications…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">
          {items.length === 0 ? 'Aucune publication importée pour le moment. Les nouveaux contenus apparaîtront automatiquement.' : 'Aucune publication ne correspond à vos filtres.'}
        </p>
      ) : (
        <div className="mt-4 grid min-w-0 gap-3 xl:grid-cols-2">
          {filtered.map((item) => (
            <article key={item._id} className="min-w-0 rounded-xl border border-[#e4e6df] bg-white p-4 transition hover:border-[#b9ca9b]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <img
                    src={import.meta.env.BASE_URL + (item.platform === 'facebook' ? 'facebook-wordmark.svg' : 'instagram-wordmark.svg')}
                    alt={item.platform === 'facebook' ? 'Facebook' : 'Instagram'}
                    className="h-6 w-[88px] shrink-0 object-contain object-left"
                  />
                  <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusClass(item.status)}`}>
                    {statusLabel(item.status)}
                  </span>
                </div>
                {item.permalink && (
                  <a href={item.permalink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#374e16]">
                    Voir la publication <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800 [overflow-wrap:anywhere]">{item.caption || item.extractedDescription || 'Publication sans texte.'}</p>
              {item.extractedName && <p className="mt-2 text-sm font-semibold text-slate-900">Produit détecté : {item.extractedName}</p>}
              {item.extractedPrice !== null && <p className="mt-1 text-sm text-slate-700">Prix détecté : {item.extractedPrice} {item.extractedCurrency || '(devise inconnue)'}</p>}
              {item.status === 'pending_review' && <p className="mt-2 text-[11px] text-amber-700">Confiance IA : {Math.round(item.extractionConfidence * 100)} % · Vérification manuelle nécessaire</p>}
              {item.status === 'ignored' && <p className="mt-2 text-[11px] text-slate-500">La détection automatique n'a pas confirmé qu'il s'agit d'un produit. Cette publication n'a pas été ajoutée au catalogue.</p>}
              {item.publishedAt && <p className="mt-2 text-[11px] text-slate-400">Publié le {new Date(item.publishedAt).toLocaleString('fr-FR')}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
