import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Bot, Save, MessageCircle, Globe, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import axios from 'axios';

type Preferences = { name: string; tone: 'professional' | 'friendly' | 'formal' | 'concise'; language: 'auto' | 'fr' | 'mg' | 'en'; rules: string };
const defaults: Preferences = { name: 'AutoWorker', tone: 'professional', language: 'fr', rules: '' };
const tones = [
  { value: 'professional', title: 'Professionnel', detail: 'Clair, précis et courtois.' },
  { value: 'friendly', title: 'Chaleureux', detail: 'Accueillant et naturel.' },
  { value: 'formal', title: 'Formel', detail: 'Respectueux et soigné.' },
  { value: 'concise', title: 'Concis', detail: 'Direct et efficace.' },
] as const;
const samples = {
  fr: { professional: 'Bonjour ! Comment puis-je vous aider à trouver le produit qui vous convient ?', friendly: 'Bonjour ! Ravi de vous accueillir. Que recherchez-vous aujourd’hui ?', formal: 'Bonjour, je vous remercie de votre intérêt. Comment puis-je vous renseigner ?', concise: 'Bonjour ! Quel produit recherchez-vous ?' },
  mg: { professional: 'Manao ahoana! Inona ny vokatra tadiavinao? Afaka manampy anao aho.', friendly: 'Manao ahoana! Faly miarahaba anao. Inona no azoko anampiana anao?', formal: 'Manao ahoana tompoko. Inona no azoko anampiana anao?', concise: 'Manao ahoana! Inona ny vokatra tadiavinao?' },
  en: { professional: 'Hello! How can I help you find the right product?', friendly: 'Hi! Lovely to welcome you. What are you looking for today?', formal: 'Hello, thank you for your interest. How may I assist you?', concise: 'Hello! Which product are you looking for?' },
};
const panel = 'min-w-0 rounded-2xl border border-[#e4e6df] bg-white p-4 sm:p-6';
const field = 'w-full min-w-0 rounded-xl border border-[#e4e6df] bg-white px-3 py-3 text-sm outline-none focus:border-[#56721b] focus:ring-2 focus:ring-[#d9e9ba] disabled:opacity-60';
function message(error: unknown) {
  if (axios.isAxiosError(error) && typeof error.response?.data?.message === 'string') return error.response.data.message;
  return 'Impossible de charger ou enregistrer les paramètres. Vérifiez la connexion et le déploiement du backend.';
}

export function AssistantSettings() {
  const [form, setForm] = useState<Preferences>(defaults);
  const [stored, setStored] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    void api.get<{ assistant: Preferences }>('/shop/settings')
      .then(({data}) => {
        if (!data.assistant) throw new Error('Assistant endpoint not deployed');
        if (active) {
          const next = { ...defaults, ...data.assistant };
          setForm(next); setStored(next);
        }
      })
      .catch(err => { if (active) setError(message(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const update = <K extends keyof Preferences,>(key: K, value: Preferences[K]) => {
    setForm(prev => ({ ...prev, [key]: value })); setSaved(false);
  };
  const dirty = stored !== null && JSON.stringify(form) !== JSON.stringify(stored);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!stored || !dirty || saving || !form.name.trim()) return;
    setSaving(true); setError(''); setSaved(false);
    try {
      const {data} = await api.patch<Preferences>('/shop/assistant', form);
      const next = { ...defaults, ...data };
      setForm(next); setStored(next); setSaved(true);
    } catch (err) { setError(message(err)); }
    finally { setSaving(false); }
  };
  const disabled = loading || saving || !stored;
  const sample = samples[form.language === 'auto' ? 'fr' : form.language]?.[form.tone] ?? samples.fr.professional;

  return <div className="min-w-0 space-y-5">
    <section className="rounded-2xl bg-[#171914] p-5 text-white sm:p-7">
      <div className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#B5F000] text-[#171914]"><Bot size={24}/></span><div><h2 className="text-lg font-semibold">Votre assistant, votre identité</h2><p className="mt-1 text-xs text-white/70">Personnalisez les réponses de votre boutique sur Facebook et Instagram.</p></div></div>
    </section>
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 p-4 text-sm text-rose-800"><span>{error}</span>{!stored && <button type="button" disabled={loading} onClick={() => { setLoading(true); setError(''); setRetry(v => v + 1); }} className="font-semibold underline">Réessayer</button>}</div>}
    {loading ? <p role="status" className={panel}>Chargement des paramètres…</p> : <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <form className={panel + ' space-y-6'} onSubmit={submit}>
        <div><h3 className="flex items-center gap-2 font-semibold"><Bot size={18}/> Identité de l’assistant</h3><label className="mt-4 block text-sm font-medium">Nom de l’assistant<input required maxLength={60} disabled={disabled} value={form.name} onChange={event => update('name',event.target.value)} className={field + ' mt-2'} placeholder="Ex. Lina"/></label><p className="mt-2 text-xs text-slate-500">Le nom utilisé lorsque l’assistant se présente aux clients.</p></div>
        <fieldset disabled={disabled} className="min-w-0"><legend className="flex items-center gap-2 font-semibold"><MessageCircle size={18}/> Ton de communication</legend><div className="mt-3 grid gap-2 sm:grid-cols-2">{tones.map(tone => <label key={tone.value} className={'flex cursor-pointer items-start gap-3 rounded-xl border p-3 ' + (form.tone === tone.value ? 'border-[#789f00] bg-[#f4f9e6]' : 'border-[#e4e6df]')}><input type="radio" name="tone" checked={form.tone === tone.value} onChange={() => update('tone',tone.value)} className="mt-1 accent-[#56721b]"/><span className="min-w-0"><span className="block text-sm font-semibold">{tone.title}</span><span className="mt-1 block text-xs text-slate-500">{tone.detail}</span></span></label>)}</div></fieldset>
        <label className="block"><span className="flex items-center gap-2 font-semibold"><Globe size={18}/> Langue des réponses</span><select disabled={disabled} value={form.language} onChange={event => update('language',event.target.value as Preferences['language'])} className={field + ' mt-3'}><option value="fr">Français</option><option value="mg">Malgache</option><option value="en">Anglais</option><option value="auto">Automatique · langue du client</option></select></label>
        <label className="block"><span className="flex items-center gap-2 font-semibold"><Sparkles size={18}/> Règles commerciales</span><textarea disabled={disabled} rows={6} maxLength={3000} value={form.rules} onChange={event => update('rules',event.target.value)} className={field + ' mt-3 resize-y'} placeholder="Ex. Vouvoyer les clients, ne pas proposer de réduction sans validation, indiquer les horaires de la boutique…"/><span className="mt-2 flex justify-between gap-2 text-xs text-slate-500"><span>Consignes internes complémentaires.</span><span>{form.rules.length}/3000</span></span></label>
        <div className="flex flex-wrap items-center gap-3 border-t border-[#eef0ea] pt-4"><button type="submit" disabled={disabled || !dirty || !form.name.trim()} className="inline-flex items-center gap-2 rounded-full bg-[#171914] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40"><Save size={17}/>{saving ? 'Enregistrement…' : 'Enregistrer les modifications'}</button><button type="button" disabled={disabled || !dirty} onClick={() => { if (stored) setForm(stored); setSaved(false); }} className="text-sm text-slate-600 disabled:opacity-40">Annuler</button></div>
        {saved && <p role="status" className="text-sm font-medium text-[#56721b]">Paramètres enregistrés. Les prochaines réponses générées les utiliseront.</p>}
      </form>
      <div className="min-w-0 space-y-4">
        <section className={panel}><h3 className="font-semibold">Aperçu de communication</h3><p className="mt-2 text-xs text-slate-500">Exemple illustratif du ton choisi, non généré par Gemini.</p><div className="mt-5 rounded-xl bg-[#f5f6f2] p-4"><div className="flex items-center gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#B5F000]"><Bot size={20}/></span><span className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{form.name || 'AutoWorker'}</span></div><p className="mt-4 rounded-2xl rounded-tl-sm bg-white p-3 text-sm leading-6">{sample}</p></div>{form.language === 'auto' && <p className="mt-2 text-xs text-slate-500">Exemple en français ; la langue varie selon le message reçu.</p>}</section>
        <section className={panel}><h3 className="flex items-center gap-2 font-semibold"><ShieldCheck size={19} className="text-[#56721b]"/> Garde-fous commerciaux</h3><p className="mt-3 text-sm leading-6 text-slate-600">Les préférences ne remplacent pas les vérifications du catalogue, des devis, du stock et des paiements. Les confirmations et messages transactionnels standardisés peuvent rester en français pour préserver le fonctionnement des commandes.</p><p className="mt-3 text-xs text-slate-500">Ne saisissez pas de secrets, clés API ou données personnelles de clients dans les règles.</p></section>
      </div>
    </div>}
  </div>;
}
