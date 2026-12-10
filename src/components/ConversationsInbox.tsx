import { AnimatedNumber } from './AnimatedNumber';
import { Bot, CheckCircle2, MessageCircle, PauseCircle, PlayCircle, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Conversation, ConversationStatus } from '../services/api';

interface ConversationsInboxProps {
  conversations: Conversation[];
  onStatusChange: (conversationId: string, status: ConversationStatus) => void;
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

const statusLabels: Record<ConversationStatus, string> = {
  ai_handling: 'Assistant IA',
  human_needed: 'À reprendre',
  closed: 'Terminée',
};

const statusClasses: Record<ConversationStatus, string> = {
  ai_handling: 'bg-[#f0f6df] text-[#374e16]',
  human_needed: 'bg-amber-50 text-amber-700',
  closed: 'bg-slate-100 text-slate-600',
};

function CustomerAvatar({ conversation, small = false }: { conversation: Conversation; small?: boolean }) {
  const url = conversation.profilePictureUrl;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const initials = conversation.customerName?.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join('');
  return <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#e8f5bd] text-[#374e16] font-semibold ${small ? 'size-7 text-[10px]' : 'size-10 text-xs'}`}>
    {url && url !== failedUrl ? <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(url)} className="absolute inset-0 size-full object-cover" /> : initials || <UserRound size={small ? 15 : 18} aria-hidden="true" />}
  </span>;
}

export function ConversationsInbox({ conversations, onStatusChange }: ConversationsInboxProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ConversationStatus>('all');
  const filteredConversations = useMemo(
    () =>
      conversations.filter((conversation) =>
        (statusFilter === 'all' || conversation.status === statusFilter) && [conversation.senderId, conversation.customerName ?? ''].some(value => value.toLocaleLowerCase('fr-FR').includes(query.trim().toLocaleLowerCase('fr-FR'))),
      ),
    [conversations, query, statusFilter],
  );
  const selectedConversation =
    filteredConversations.find((conversation) => conversation._id === selectedId) ??
    filteredConversations[0];

  return (
    <section className="grid min-w-0 w-full grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-[#e4e6df] bg-white lg:h-[min(760px,calc(100dvh_-_190px))] lg:min-h-[540px] lg:grid-cols-[minmax(230px,34%)_minmax(0,1fr)]">
      <div className="flex min-h-0 min-w-0 flex-col border-b border-[#e4e6df] lg:border-b-0 lg:border-r">
        <div className="shrink-0 border-b border-[#eceee7] p-4">
          <h2 className="font-semibold text-slate-900">Conversations</h2>
          <p className="mt-1 text-sm text-slate-500">
            <AnimatedNumber value={conversations.length} /> historique{conversations.length > 1 ? 's' : ''} enregistré{conversations.length > 1 ? 's' : ''}
          </p>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Rechercher un contact"
            placeholder="Rechercher un contact"
            className="mt-4 w-full min-w-0 rounded-xl border border-[#e4e6df] bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-[#88a44b] focus:bg-white focus:ring-2 focus:ring-[#d9e9ba]"
          />
          <select aria-label="Statut des conversations" value={statusFilter} onChange={event => setStatusFilter(event.target.value as typeof statusFilter)} className="mt-2 w-full min-w-0 rounded-lg border border-[#e4e6df] bg-white px-3 py-2 text-xs text-slate-700">
            <option value="all">Tous les statuts</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        <div className="max-h-[260px] min-w-0 flex-1 overflow-y-auto overscroll-contain lg:max-h-none">
          {filteredConversations.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <MessageCircle size={22} className="mx-auto text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                Aucune conversation
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Les échanges entrants seront listés ici.
              </p>
            </div>
          ) : (
            filteredConversations.map((conversation) => {
              const lastMessage = conversation.messages.at(-1);
              const isSelected = selectedConversation?._id === conversation._id;

              return (
                <button
                  type="button"
                  key={conversation._id}
                  onClick={() => setSelectedId(conversation._id)}
                  aria-pressed={isSelected}
                  className={`w-full min-w-0 border-b border-[#eceee7] px-3 py-4 sm:px-5 text-left transition ${
                    isSelected ? 'border-l-[3px] border-l-[#B5F000] bg-[#f0f6df]/70' : 'border-l-[3px] border-l-transparent hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <CustomerAvatar conversation={conversation} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-1">
                        <span className="min-w-0 truncate text-sm font-semibold text-slate-800">
                          {conversation.customerName || conversation.senderId}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {dateFormatter.format(new Date(conversation.updatedAt))}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-xs text-slate-500">
                        {lastMessage?.content ?? 'Aucun message'}
                      </span>
                      <span
                        className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClasses[conversation.status]}`}
                      >
                        {statusLabels[conversation.status]}
                      </span>
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex min-h-[420px] min-w-0 flex-col bg-[#f5f6f2] lg:min-h-0">
        {selectedConversation ? (
          <>
            <header className="flex min-w-0 shrink-0 flex-wrap items-center gap-3 border-b border-[#e4e6df] bg-white px-4 py-4 sm:px-6">
              <CustomerAvatar conversation={selectedConversation} />
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">
                  {selectedConversation.customerName || selectedConversation.senderId}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">{selectedConversation.platform === 'instagram' ? 'Instagram' : selectedConversation.platform === 'facebook' ? 'Messenger' : 'Historique des échanges'}</p>
              </div>
              <div className="flex w-full min-w-0 flex-wrap gap-2">
                {selectedConversation.status !== 'ai_handling' ? (
                  <button type="button" onClick={() => onStatusChange(selectedConversation._id, 'ai_handling')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d7e7b6] bg-[#f0f6df] px-3 py-2 text-xs font-semibold text-[#374e16] hover:bg-[#e8f5bd]">
                    <PlayCircle size={14} /> Réactiver l’IA
                  </button>
                ) : (
                  <button type="button" onClick={() => onStatusChange(selectedConversation._id, 'human_needed')} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100">
                    <PauseCircle size={14} /> Reprendre à la main
                  </button>
                )}
                {selectedConversation.status !== 'closed' && (
                  <button type="button" onClick={() => onStatusChange(selectedConversation._id, 'closed')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4e6df] bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                    <CheckCircle2 size={14} /> Terminer
                  </button>
                )}
              </div>
            </header>
            <div className="min-h-0 max-h-[65dvh] flex-1 min-w-0 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-6 lg:max-h-none">
              {selectedConversation.messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Aucun message dans cette conversation.
                </p>
              ) : (
                selectedConversation.messages.map((message, index) => {
                  const isAssistant = message.role === 'assistant';

                  return (
                    <div
                      key={`${message.timestamp}-${index}`}
                      className={`flex min-w-0 items-end gap-2 ${isAssistant ? '' : 'flex-row-reverse'}`}
                    >
                      {isAssistant ? <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e8f5bd] text-[#374e16]"><Bot size={15} /></span> : <CustomerAvatar conversation={selectedConversation} small />}
                      <div
                        className={`min-w-0 max-w-[calc(100%_-_36px)] rounded-2xl px-3 py-3 sm:max-w-[82%] sm:px-4 ${
                          isAssistant
                            ? 'rounded-bl-md bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/70'
                            : 'rounded-br-md bg-[#171914] text-white'
                        }`}
                      >
                        <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-6">
                          {message.content}
                        </p>
                        <time
                          className={`mt-2 block text-[10px] ${
                            isAssistant ? 'text-slate-400' : 'text-[#d8f58b]'
                          }`}
                        >
                          {dateFormatter.format(new Date(message.timestamp))}
                        </time>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div>
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
                <MessageCircle size={22} />
              </span>
              <p className="mt-4 font-medium text-slate-700">
                Sélectionnez une conversation
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Consultez l’historique complet des échanges.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
