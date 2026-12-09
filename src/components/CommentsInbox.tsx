import { Bot, MessageCircle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SocialComment } from '../services/api';

interface CommentsInboxProps {
  comments: SocialComment[];
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export function CommentsInbox({ comments }: CommentsInboxProps) {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<'all' | 'facebook' | 'instagram'>('all');
  const [status, setStatus] = useState<'all' | 'pending' | 'responded' | 'failed'>('all');

  const filtered = useMemo(() => comments.filter((comment) => {
    const matchesQuery = [comment.message, comment.commenterName, comment.postId ?? '']
      .some((value) => (value ?? '').toLocaleLowerCase('fr-FR').includes(query.trim().toLocaleLowerCase('fr-FR')));
    return matchesQuery && (platform === 'all' || comment.platform === platform) &&
      (status === 'all' || comment.status === status);
  }), [comments, platform, query, status]);

  const pending = comments.filter((comment) => comment.status === 'pending' || comment.status === 'failed').length;
  const responded = comments.filter((comment) => comment.status === 'responded').length;

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e4e6df] bg-white p-4"><p className="text-sm text-slate-500">Tous les commentaires</p><p className="mt-1 text-2xl font-bold text-slate-900">{comments.length}</p></div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4"><p className="text-sm text-amber-700">À traiter</p><p className="mt-1 text-2xl font-bold text-amber-900">{pending}</p></div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4"><p className="text-sm text-emerald-700">Réponses IA publiées</p><p className="mt-1 text-2xl font-bold text-emerald-900">{responded}</p></div>
      </div>

      <div className="grid min-w-0 gap-3 rounded-xl border border-[#e4e6df] bg-white p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_180px]">
        <label className="relative min-w-0 flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input aria-label="Rechercher un commentaire" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un commentaire..." className="w-full rounded-xl border border-[#e4e6df] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba]" />
        </label>
        <select aria-label="Filtrer par plateforme" value={platform} onChange={(event) => setPlatform(event.target.value as typeof platform)} className="rounded-xl border border-[#e4e6df] bg-white px-3 py-2.5 text-sm text-slate-700">
          <option value="all">Toutes les plateformes</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option>
        </select>
        <select aria-label="Filtrer par statut" value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="rounded-xl border border-[#e4e6df] bg-white px-3 py-2.5 text-sm text-slate-700">
          <option value="all">Tous les statuts</option><option value="pending">En attente</option><option value="responded">Répondu par IA</option><option value="failed">Échec de réponse</option>
        </select>
      </div>

      <div className="min-w-0 overflow-hidden rounded-xl border border-[#e4e6df] bg-white">
        <div className="flex items-center justify-between border-b border-[#eceee7] px-5 py-4">
          <div><h2 className="font-semibold text-slate-900">Commentaires reçus</h2><p className="mt-1 text-xs text-slate-500">{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</p></div>
          <MessageCircle size={19} className="text-slate-400" />
        </div>
        {filtered.length === 0 ? (
          <div className="px-5 py-16 text-center"><MessageCircle size={28} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Aucun commentaire trouvé</p><p className="mt-1 text-sm text-slate-500">Les nouveaux commentaires Facebook et Instagram apparaîtront ici automatiquement.</p></div>
        ) : filtered.map((comment) => (
          <article key={comment._id} className="min-w-0 border-b border-[#eceee7] p-4 last:border-b-0 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${comment.platform === 'facebook' ? 'bg-blue-50 text-[#0866ff]' : 'bg-pink-50 text-pink-700'}`}>
                <img src={import.meta.env.BASE_URL + (comment.platform === 'facebook' ? 'facebook-icon.svg' : 'instagram-icon.svg')} alt="" width={18} height={18} className="size-[18px] shrink-0 object-contain" />
                {comment.platform === 'facebook' ? 'Facebook' : 'Instagram'}
              </span>
              <span className="text-sm font-semibold text-slate-800">{comment.commenterName || 'Client'}</span>
              <time className="ml-auto text-xs text-slate-400">{dateFormatter.format(new Date(comment.receivedAt))}</time>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700 [overflow-wrap:anywhere]">{comment.message}</p>
            {comment.postId && <p className="mt-2 truncate text-xs text-slate-400">Publication : {comment.postId}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${comment.status === 'responded' ? 'bg-emerald-50 text-emerald-700' : comment.status === 'failed' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                {comment.status === 'responded' ? 'Répondu par IA' : comment.status === 'failed' ? 'Échec de réponse' : 'En attente'}
              </span>
              {comment.status === 'responded' && <span className="inline-flex items-center gap-1 text-xs text-[#374e16]"><Bot size={13} /> Assistant IA</span>}
            </div>
            {comment.aiReply && <div className="mt-3 rounded-xl border border-[#e0e9cb] bg-[#f0f6df]/70 p-3"><p className="mb-1 text-xs font-semibold text-[#374e16]">Réponse publiée par l’IA</p><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700 [overflow-wrap:anywhere]">{comment.aiReply}</p></div>}
            {comment.error && <p className="mt-2 text-xs text-rose-600">Erreur : {comment.error}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}