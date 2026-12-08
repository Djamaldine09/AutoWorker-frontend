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
  ai_handling: 'bg-violet-50 text-violet-700',
  human_needed: 'bg-amber-50 text-amber-700',
  closed: 'bg-slate-100 text-slate-600',
};

export function ConversationsInbox({ conversations, onStatusChange }: ConversationsInboxProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const filteredConversations = useMemo(
    () =>
      conversations.filter((conversation) =>
        conversation.senderId.toLocaleLowerCase('fr-FR').includes(query.toLocaleLowerCase('fr-FR')),
      ),
    [conversations, query],
  );
  const selectedConversation =
    filteredConversations.find((conversation) => conversation._id === selectedId) ??
    filteredConversations[0];

  return (
    <section className="grid min-w-0 w-full grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/30 xl:min-h-[620px] 2xl:grid-cols-[minmax(220px,32%)_minmax(0,1fr)]">
      <div className="min-w-0 border-b border-slate-200 2xl:border-b-0 2xl:border-r">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-semibold text-slate-900">Conversations</h2>
          <p className="mt-1 text-sm text-slate-500">
            {conversations.length} historique{conversations.length > 1 ? 's' : ''} enregistré{conversations.length > 1 ? 's' : ''}
          </p>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un contact"
            className="mt-4 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
          />
        </div>

        <div className="max-h-[240px] min-w-0 overflow-y-auto 2xl:max-h-[520px]">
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
                  className={`w-full min-w-0 border-b border-slate-100 px-3 py-4 sm:px-5 text-left transition ${
                    isSelected ? 'bg-violet-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600">
                      <UserRound size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-1">
                        <span className="min-w-0 truncate text-sm font-semibold text-slate-800">
                          {conversation.senderId}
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

      <div className="flex min-w-0 min-h-[420px] flex-col bg-slate-50/50">
        {selectedConversation ? (
          <>
            <header className="flex min-w-0 flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-3 py-4 sm:px-6">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700">
                <UserRound size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">
                  {selectedConversation.senderId}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">Historique stocké dans MongoDB</p>
              </div>
              <div className="flex w-full min-w-0 flex-wrap gap-2">
                {selectedConversation.status !== 'ai_handling' ? (
                  <button type="button" onClick={() => onStatusChange(selectedConversation._id, 'ai_handling')} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100">
                    <PlayCircle size={14} /> Réactiver l’IA
                  </button>
                ) : (
                  <button type="button" onClick={() => onStatusChange(selectedConversation._id, 'human_needed')} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100">
                    <PauseCircle size={14} /> Reprendre à la main
                  </button>
                )}
                {selectedConversation.status !== 'closed' && (
                  <button type="button" onClick={() => onStatusChange(selectedConversation._id, 'closed')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                    <CheckCircle2 size={14} /> Terminer
                  </button>
                )}
              </div>
            </header>
            <div className="flex-1 min-w-0 space-y-4 overflow-y-auto p-3 sm:p-6">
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
                      <span
                        className={`grid size-7 shrink-0 place-items-center rounded-full ${
                          isAssistant
                            ? 'bg-violet-100 text-violet-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isAssistant ? <Bot size={15} /> : <UserRound size={15} />}
                      </span>
                      <div
                        className={`min-w-0 max-w-[calc(100%_-_36px)] rounded-2xl px-3 py-3 sm:max-w-[82%] sm:px-4 ${
                          isAssistant
                            ? 'rounded-bl-md bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/70'
                            : 'rounded-br-md bg-violet-700 text-white'
                        }`}
                      >
                        <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-6">
                          {message.content}
                        </p>
                        <time
                          className={`mt-2 block text-[10px] ${
                            isAssistant ? 'text-slate-400' : 'text-violet-200'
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
