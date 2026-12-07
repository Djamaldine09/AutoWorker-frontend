import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import {
  fetchMetaPublicationImports,
  syncMetaPublications,
} from '../services/api';
import type { MetaPublicationImport } from '../services/api';

export function MetaPublicationImportsPanel() {
  const [items, setItems] = useState<MetaPublicationImport[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await fetchMetaPublicationImports());
    } catch {
      setError('Impossible de charger les publications importées.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sync = async () => {
    setSyncing(true);
    setError(null);
    try {
      await syncMetaPublications();
      await load();
    } catch {
      setError('La synchronisation a échoué. Vérifiez les autorisations Meta.');
    } finally {
      setSyncing(false);
    }
  };

  const candidates = items.filter((item) => item.isProductCandidate && item.status === 'pending_review');
  const importedCount = items.filter((item) => item.status === 'imported').length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Publications détectées</h2>
          <p className="mt-1 text-xs text-slate-500">
            Les publications identifiées par Gemini sont analysées. Seuls les produits avec nom, prix explicitement en euros et confiance élevée sont ajoutés au catalogue avec un stock initial de zéro ; les autres restent à vérifier pour éviter toute conversion erronée.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void sync()}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Synchronisation…' : 'Synchroniser'}
        </button>
      </div>

      <p className="mt-3 text-xs text-slate-500">{importedCount} produit(s) ajouté(s) automatiquement au catalogue · {candidates.length} publication(s) à vérifier</p>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Chargement des publications…</p>
      ) : candidates.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">
          Aucune publication en attente de vérification.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {candidates.map((item) => (
            <article key={item._id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-violet-700">
                  {item.platform === 'facebook' ? 'Facebook' : 'Instagram'}
                </span>
                {item.permalink && (
                  <a
                    href={item.permalink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-violet-700"
                  >
                    Voir la publication <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">
                {item.extractedName || 'Produit à identifier'}
              </h3>
              {item.extractedPrice !== null && (
                <p className="mt-1 text-sm text-slate-700">Prix détecté : {item.extractedPrice} {item.extractedCurrency || '(devise inconnue)'}</p>
              )}
              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-xs text-slate-500">
                {item.extractedDescription || item.caption || 'Aucune description textuelle.'}
              </p>
              <p className="mt-2 text-[11px] text-amber-700">
                À vérifier · Confiance IA : {Math.round(item.extractionConfidence * 100)} %
                {item.extractedPrice === null ? ' · Prix non détecté : saisie manuelle nécessaire' : ''}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
