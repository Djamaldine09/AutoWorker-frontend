import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import {
  fetchMetaPublicationImports,
  syncMetaPublications,
} from '../services/api';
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
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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

  const sync = async () => {
    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      const result = await syncMetaPublications();
      await load();
      setNotice(`Synchronisation terminée : ${result.facebookImported} publication(s) Facebook, ${result.instagramImported} publication(s) Instagram, ${result.facebookCommentsImported} commentaire(s) Facebook et ${result.instagramCommentsImported} commentaire(s) Instagram récupéré(s). Ouvrez la rubrique Commentaires pour les consulter.`);
    } catch {
      setError('La synchronisation a échoué. Vérifiez la connexion Facebook/Instagram et les autorisations Meta.');
    } finally {
      setSyncing(false);
    }
  };

  const importedCount = items.filter((item) => item.status === 'imported').length;
  const candidatesCount = items.filter((item) => item.status === 'pending_review').length;
  const ignoredCount = items.filter((item) => item.status === 'ignored').length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Publications importées</h2>
          <p className="mt-1 text-xs text-slate-500">
            Les publications Facebook et Instagram sont récupérées automatiquement en arrière-plan. Cette page se met à jour toute seule ; vous n'avez pas besoin de l'ouvrir pour lancer l'importation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void sync()}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Synchronisation…' : 'Synchroniser maintenant'}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs text-emerald-700">Produits ajoutés</p><p className="mt-1 text-xl font-bold text-emerald-800">{importedCount}</p></div>
        <div className="rounded-xl bg-amber-50 p-3"><p className="text-xs text-amber-700">À vérifier</p><p className="mt-1 text-xl font-bold text-amber-800">{candidatesCount}</p></div>
        <div className="rounded-xl bg-slate-100 p-3"><p className="text-xs text-slate-600">Non reconnus</p><p className="mt-1 text-xl font-bold text-slate-800">{ignoredCount}</p></div>
      </div>

      {notice && <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Chargement des publications…</p>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">
          Aucune publication importée pour le moment. AutoWorker vérifiera automatiquement les nouveaux contenus dès que la connexion Meta sera disponible.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {items.map((item) => (
            <article key={item._id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-violet-700">
                    {item.platform === 'facebook' ? 'Facebook' : 'Instagram'}
                  </span>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusClass(item.status)}`}>
                    {statusLabel(item.status)}
                  </span>
                </div>
                {item.permalink && (
                  <a href={item.permalink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-violet-700">
                    Voir la publication <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{item.caption || item.extractedDescription || 'Publication sans texte.'}</p>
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
