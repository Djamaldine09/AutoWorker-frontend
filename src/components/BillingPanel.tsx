import { AnimatedNumber } from './AnimatedNumber';
import axios from 'axios';
import { AlertCircle, ArrowUpRight, Check, CreditCard, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchSubscription,
  fetchSubscriptionPlans,
  openBillingPortal,
  startCheckout,
  startPapiCheckout,
} from '../services/api';
import type { SubscriptionPlan } from '../services/api';

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return error instanceof Error ? error.message : 'Une erreur est survenue.';
}

const subscriptionStatusLabels: Record<string, string> = { active: 'Actif', trialing: 'En période d’essai', past_due: 'Paiement en retard', canceled: 'Annulé', cancelled: 'Annulé', unpaid: 'Impayé', incomplete: 'En attente', incomplete_expired: 'Expiré', inactive: 'Inactif', paused: 'Suspendu' };

function formatPrice(plan: SubscriptionPlan): string {
  if (plan.unitAmount === null) return 'Prix défini par Stripe';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: plan.currency.toUpperCase(),
  }).format(plan.unitAmount / 100);
}

export function BillingPanel() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscription, setSubscription] = useState<Awaited<
    ReturnType<typeof fetchSubscription>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [nextPlans, nextSubscription] = await Promise.all([
        fetchSubscriptionPlans(),
        fetchSubscription(),
      ]);
      setPlans(nextPlans);
      setSubscription(nextSubscription);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const checkout = async (priceId: string) => {
    setWorking(true);
    setError(null);
    try {
      const session = await startCheckout(priceId);
      window.location.assign(session.url);
    } catch (checkoutError) {
      setError(getErrorMessage(checkoutError));
      setWorking(false);
    }
  };

  const checkoutPapi = async () => {
    setWorking(true);
    setError(null);
    try {
      const session = await startPapiCheckout();
      window.location.assign(session.url);
    } catch (checkoutError) {
      setError(getErrorMessage(checkoutError));
      setWorking(false);
    }
  };

  const openPortal = async () => {
    setWorking(true);
    setError(null);
    try {
      const session = await openBillingPortal();
      window.location.assign(session.url);
    } catch (portalError) {
      setError(getErrorMessage(portalError));
      setWorking(false);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-5 [overflow-wrap:anywhere]">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            aria-label="Réessayer le chargement de facturation"
            className="rounded-md p-1 hover:bg-rose-100"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      )}

      <section className="flex min-w-0 flex-col gap-5 rounded-xl border border-[#30362a] bg-[#171914] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#B5F000] text-[#171914]">
            <CreditCard size={22} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-300">Abonnement actuel</p>
            <h2 className="mt-1 text-2xl font-bold capitalize">
              {subscription?.status ? (subscriptionStatusLabels[subscription.status] ?? subscription.status) : (loading ? 'Chargement…' : 'Inactif')}
            </h2>
            {subscription?.periodEnd && (
              <p className="mt-2 text-xs text-slate-400">
                Période jusqu’au{' '}
                {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(
                  new Date(subscription.periodEnd),
                )}
              </p>
            )}
          </div>
        </div>
        {subscription?.customerConfigured && (
          <button
            type="button"
            disabled={working}
            onClick={() => void openPortal()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:opacity-60"
          >
            Gérer la facturation <ArrowUpRight size={15} />
          </button>
        )}
      </section>

      <div>
        <h2 className="text-lg font-semibold text-slate-900">Offres disponibles</h2>
        <p className="mt-1 text-sm text-slate-500">
          Consultez les tarifs et les modalités de renouvellement de chaque offre.
        </p>
      </div>

      {loading ? (
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-56 animate-pulse rounded-2xl border border-[#e4e6df] bg-white"
            />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Aucune offre n’est disponible actuellement.
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.id} className="flex min-w-0 flex-col">
              <span className="block w-fit max-w-full rounded-t-2xl bg-[#B5F000] px-5 pt-2 pb-9 text-xs font-bold text-[#171914]">
                Offre d’abonnement
              </span>
              <article className="relative -mt-7 flex min-w-0 flex-1 flex-col w-full max-w-full rounded-[24px] border border-[#343632] bg-[#242623] p-4 text-white shadow-lg transition-shadow hover:shadow-xl sm:p-7">
                <h3 className="break-words text-xl font-semibold tracking-tight">{plan.name}</h3>
                {plan.description && (
                  <p className="mt-2 break-words text-sm leading-6 text-[#b9bdb4]">{plan.description}</p>
                )}
                <div className="my-6 border-t border-[#41453e]" />
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                  <p className="min-w-0 break-words text-[clamp(1.75rem,3vw,2.75rem)] font-bold leading-tight tracking-tight tabular-nums">
                    {plan.unitAmount === null ? formatPrice(plan) : <AnimatedNumber value={plan.unitAmount / 100} formatter={amount => formatPrice({ ...plan, unitAmount: amount * 100 })} />}
                  </p>
                  <span className="text-sm text-[#c4c8bf]">
                    / {plan.intervalCount && plan.intervalCount > 1 ? `${plan.intervalCount} ` : ''}{plan.interval ?? 'cycle'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={working || !subscription?.billingConfigured || subscription.stripeActive || subscription.papiPending || Boolean(subscription.papiPeriodEnd && new Date(subscription.papiPeriodEnd).getTime() > Date.now())}
                  onClick={() => void checkout(plan.id)}
                  className="mt-6 inline-flex min-h-12 w-full min-w-0 items-center justify-center gap-2 rounded-xl bg-[#B5F000] px-4 py-3 text-sm font-bold text-[#171914] transition hover:bg-[#c8fa46] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B5F000] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {working ? 'Redirection…' : 'Choisir cette offre'} <ArrowUpRight size={17} aria-hidden="true" />
                </button>
                <ul className="mt-6 space-y-3 text-sm leading-5 text-[#d5d8d0]">
                  <li className="flex items-start gap-3"><Check size={17} className="mt-0.5 shrink-0 text-[#B5F000]" aria-hidden="true" /> Paiement par carte via Stripe</li>
                  <li className="flex items-start gap-3"><Check size={17} className="mt-0.5 shrink-0 text-[#B5F000]" aria-hidden="true" /> Facturation selon le cycle affiché</li>
                </ul>
              </article>
            </div>
          ))}
        </div>
      )}
      {!loading && (
        <div className="mx-auto w-full min-w-0 max-w-xl">
          <span className="block w-fit max-w-full rounded-t-2xl bg-[#B5F000] px-5 pt-2 pb-9 text-xs font-bold text-[#171914]">Paiement prépayé</span>
          <section className="relative -mt-7 w-full min-w-0 max-w-full rounded-[24px] border border-[#343632] bg-[#242623] p-4 text-white shadow-lg sm:p-7">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#343b28] text-[#B5F000]"><CreditCard size={19} aria-hidden="true" /></span>
              <h2 className="min-w-0 text-lg font-semibold tracking-tight sm:text-xl">Mobile Money et carte bancaire</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#b9bdb4]">MVola, Orange Money, Airtel Money et carte bancaire via PAPI.</p>
            <div className="my-6 border-t border-[#41453e]" />
            {subscription?.papiAmount != null && (
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <p className="min-w-0 [overflow-wrap:anywhere] text-[clamp(1.5rem,5vw,2.75rem)] font-bold leading-tight tracking-tight tabular-nums">
                  <AnimatedNumber value={subscription.papiAmount} formatter={amount => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(amount) + ' Ar'} />
                </p>
                <span className="text-sm text-[#c4c8bf]">/ 30 jours</span>
              </div>
            )}
            <button type="button" disabled={working || !subscription?.papiConfigured || subscription.stripeActive} onClick={() => void checkoutPapi()} className="mt-6 inline-flex min-h-12 w-full min-w-0 items-center justify-center gap-2 rounded-xl bg-[#B5F000] px-4 py-3 text-sm font-bold text-[#171914] transition hover:bg-[#c8fa46] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B5F000] disabled:cursor-not-allowed disabled:opacity-50">
              {working ? 'Redirection…' : subscription?.papiPending ? 'Reprendre le paiement' : 'Payer l’abonnement'} <ArrowUpRight size={17} aria-hidden="true" />
            </button>
            <ul className="mt-6 space-y-3 text-sm leading-5 text-[#d5d8d0]">
              {['MVola, Orange Money et Airtel Money', 'Paiement par carte bancaire', 'Abonnement prépayé de 30 jours', 'Renouvellement manuel après chaque période'].map(item => (
                <li key={item} className="flex items-start gap-3"><Check size={17} className="mt-0.5 shrink-0 text-[#B5F000]" aria-hidden="true" />{item}</li>
              ))}
            </ul>
            {subscription?.papiPending && <p role="status" className="mt-4 text-sm text-amber-200">Paiement en attente de confirmation. Actualisez après le paiement.</p>}
            {subscription?.stripeActive && <p className="mt-4 text-sm text-amber-200">Un abonnement Stripe est déjà associé à votre boutique.</p>}
            {!subscription?.papiConfigured && <p className="mt-4 text-xs text-amber-200">Ce moyen de paiement est momentanément indisponible.</p>}
            <button type="button" disabled={working} onClick={() => void load()} className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#52564d] px-4 py-2.5 text-sm font-medium text-[#d5d8d0] transition hover:bg-[#383b34] disabled:opacity-50"><RefreshCw size={15} aria-hidden="true" /> Actualiser</button>
          </section>
        </div>
      )}
      {!subscription?.billingConfigured && !loading && (
        <p className="text-xs text-amber-700">
          Le paiement par carte via Stripe est momentanément indisponible.
        </p>
      )}
    </div>
  );
}
