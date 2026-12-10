import { AnimatedNumber } from './AnimatedNumber';
import axios from 'axios';
import { AlertCircle, ArrowUpRight, CreditCard, RefreshCw } from 'lucide-react';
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
    <div className="space-y-5">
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
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#B5F000] text-[#171914]">
            <CreditCard size={22} />
          </span>
          <div>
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
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className="flex min-w-0 flex-col rounded-xl border border-[#e4e6df] bg-white p-5 transition hover:border-[#b9ca9b] sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-900">{plan.name}</h3>
                <span className="rounded-full bg-[#f0f6df] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#374e16]">
                  {plan.intervalCount && plan.intervalCount > 1
                    ? `/${plan.intervalCount} `
                    : '/'}
                  {plan.interval ?? 'cycle'}
                </span>
              </div>
              <p className="mt-5 mb-4 break-words text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">
                {plan.unitAmount === null ? formatPrice(plan) : <AnimatedNumber value={plan.unitAmount / 100} formatter={amount => formatPrice({ ...plan, unitAmount: amount * 100 })} />}
              </p>
              {plan.description && (
                <p className="mt-3 mb-6 flex-1 text-sm leading-6 text-slate-500">
                  {plan.description}
                </p>
              )}
              <button
                type="button"
                disabled={working || !subscription?.billingConfigured || subscription.stripeActive || subscription.papiPending || Boolean(subscription.papiPeriodEnd && new Date(subscription.papiPeriodEnd).getTime() > Date.now())}
                onClick={() => void checkout(plan.id)}
                className="mt-auto min-h-11 rounded-[35px] bg-[#171914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#30362a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {working ? 'Redirection…' : 'Choisir cette offre'}
              </button>
            </article>
          ))}
        </div>
      )}
      {!loading && (
        <section className="rounded-xl border border-[#e4e6df] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eef5dc] text-[#374e16]"><CreditCard size={19} aria-hidden="true" /></span><h2 className="text-lg font-semibold text-slate-900">Mobile Money et carte bancaire</h2></div>
          <p className="mt-2 text-sm text-slate-500">MVola, Orange Money, Airtel Money et carte bancaire via PAPI.</p>
          {subscription?.papiAmount != null && (
            <p className="mt-4 text-3xl font-bold text-slate-950">
              <AnimatedNumber value={subscription.papiAmount} formatter={amount => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(amount) + ' Ar'} />
              <span className="ml-2 text-sm font-normal text-slate-500">/ 30 jours</span>
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">Paiement prépayé. Renouvellement manuel après chaque période.</p>
          {subscription?.papiPending && <p role="status" className="mt-3 text-sm text-amber-700">Paiement en attente de confirmation. Actualisez après le paiement.</p>}
          {subscription?.stripeActive && <p className="mt-3 text-sm text-amber-700">Un abonnement Stripe est déjà associé à votre boutique.</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={working || !subscription?.papiConfigured || subscription.stripeActive} onClick={() => void checkoutPapi()} className="rounded-[35px] bg-[#171914] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {working ? 'Redirection…' : subscription?.papiPending ? 'Reprendre le paiement' : 'Payer l’abonnement'}
            </button>
            <button type="button" disabled={working} onClick={() => void load()} className="rounded-xl border border-[#e4e6df] px-4 py-2.5 text-sm font-medium text-slate-600">Actualiser</button>
          </div>
          {!subscription?.papiConfigured && <p className="mt-3 text-xs text-amber-700">Ce moyen de paiement est momentanément indisponible.</p>}
        </section>
      )}
      {!subscription?.billingConfigured && !loading && (
        <p className="text-xs text-amber-700">
          Le paiement par carte via Stripe est momentanément indisponible.
        </p>
      )}
    </div>
  );
}
