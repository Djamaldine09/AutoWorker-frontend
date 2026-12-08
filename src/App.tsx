import axios from 'axios';
import {
  AlertCircle,
  Boxes,
  Building2,
  ChevronRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  Settings2,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BillingPanel } from './components/BillingPanel';
import { ConversationsInbox } from './components/ConversationsInbox';
import { CommentsInbox } from './components/CommentsInbox';
import { InvitationAcceptance } from './components/InvitationAcceptance';
import { LoginScreen } from './components/LoginScreen';
import { MetaPublicationImportsPanel } from './components/MetaPublicationImportsPanel';
import { OrdersTable } from './components/OrdersTable';
import { ProductsTable } from './components/ProductsTable';
import { RegisterScreen } from './components/RegisterScreen';
import { ShopSettingsPanel } from './components/ShopSettingsPanel';
import { StatCard } from './components/StatCard';
import { SuperAdminConsole } from './components/SuperAdminConsole';
import {
  api,
  acceptInvitation as acceptInvitationRequest,
  clearAccessToken,
  createOrder as createOrderRequest,
  createProduct as createProductRequest,
  fetchConversations,
  fetchComments,
  fetchCurrentUser,
  fetchOrders,
  fetchProducts,
  login as loginRequest,
  register as registerRequest,
  saveAccessToken,
  syncMetaPublications,
  updateOrderStatus as updateOrderStatusRequest,
  updateProduct as updateProductRequest,
  updateProductStock,
  updateConversationStatus as updateConversationStatusRequest,
} from './services/api';
import type {
  AuthUser,
  Conversation,
  SocialComment,
  ConversationStatus,
  CreateOrderInput,
  Order,
  OrderStatus,
  Product,
  ProductInput,
} from './services/api';

type Section =
  | 'orders'
  | 'products'
  | 'conversations'
  | 'comments'
  | 'settings'
  | 'billing'
  | 'meta-imports'
  | 'admin';

interface NavigationItem {
  id: Section;
  label: string;
  icon: LucideIcon;
}

const ownerNavigation: NavigationItem[] = [
  { id: 'orders', label: 'Commandes', icon: ClipboardList },
  { id: 'products', label: 'Catalogue et stock', icon: Boxes },
  { id: 'conversations', label: 'Conversations', icon: MessageSquareText },
  { id: 'comments', label: 'Commentaires', icon: MessageCircle },
  { id: 'settings', label: 'Paramètres boutique', icon: Settings2 },
  { id: 'billing', label: 'Abonnement', icon: CreditCard },
  { id: 'meta-imports', label: 'Publications Meta', icon: Sparkles },
];

const sectionContent: Record<Section, { title: string; description: string }> = {
  orders: {
    title: 'Commandes',
    description: 'Créez des commandes, suivez-les et actualisez leur statut.',
  },
  products: {
    title: 'Catalogue et stock',
    description: 'Créez vos produits, modifiez leurs informations et ajustez le stock.',
  },
  conversations: {
    title: 'Conversations',
    description: 'Retrouvez les échanges privés entre vos clients et l’assistant IA.',
  },
  comments: {
    title: 'Commentaires',
    description: 'Consultez les commentaires Facebook et Instagram et suivez les réponses de l’assistant IA.',
  },
  settings: {
    title: 'Paramètres boutique',
    description: 'Configurez vos intégrations, vos livraisons et vos collaborateurs.',
  },
  billing: {
    title: 'Abonnement',
    description: 'Choisissez une offre et gérez votre facturation Stripe.',
  },
  'meta-imports': {
    title: 'Publications Facebook & Instagram',
    description: 'Consultez les publications Facebook et Instagram importées automatiquement.'
  },
  admin: {
    title: 'Administration plateforme',
    description: 'Gérez les boutiques clientes et surveillez l’activité globale.',
  },
};

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const apiMessage = error.response?.data?.message;
    if (typeof apiMessage === 'string') return apiMessage;
    if (Array.isArray(apiMessage)) return apiMessage.join(', ');
    return error.message || 'Impossible de joindre le serveur.';
  }
  return error instanceof Error ? error.message : 'Une erreur inattendue est survenue.';
}

function getNavigation(user: AuthUser): NavigationItem[] {
  if (user.role === 'super_admin') {
    return [{ id: 'admin', label: 'Plateforme', icon: Shield }];
  }
  if (user.role === 'preparateur') {
    return ownerNavigation.filter((item) => item.id === 'orders' || item.id === 'products');
  }
  if (user.role === 'conseiller') {
    return ownerNavigation.filter(
      (item) => item.id === 'orders' || item.id === 'conversations' || item.id === 'comments',
    );
  }
  return ownerNavigation;
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<Section>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [comments, setComments] = useState<SocialComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [metaSyncing, setMetaSyncing] = useState(false);
  const [metaSyncStatus, setMetaSyncStatus] = useState<{ state: string; lastSuccessAt: string | null }>({ state: 'waiting', lastSuccessAt: null });
  useEffect(() => {
    if (user?.role !== 'shop_owner') return;
    let cancelled = false;
    let running = false;
    const refresh = async () => {
      if (running) return;
      running = true;
      try {
        const { data } = await api.get<{ state: string; lastSuccessAt: string | null }>('/shop/meta/sync/status');
        if (!cancelled) setMetaSyncStatus(data);
      } catch {
        if (!cancelled) setMetaSyncStatus((old) => ({ ...old, state: 'error' }));
      } finally { running = false; }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [user]);
  const [savingProductId, setSavingProductId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; isError: boolean } | null>(
    null,
  );
  const [invitationToken] = useState(
    () => new URLSearchParams(window.location.search).get('token') ?? '',
  );
  const isInvitationPage = window.location.pathname === '/accept-invitation';
  const isRegisterPage = window.location.pathname === '/register';

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        clearAccessToken();
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const navigation = useMemo(() => (user ? getNavigation(user) : []), [user]);
  const canReadProducts = user?.role === 'shop_owner' || user?.role === 'preparateur';
  const canManageProducts = user?.role === 'shop_owner';
  const canManageOrders =
    user?.role === 'shop_owner' || user?.role === 'preparateur';
  const canReadConversations =
    user?.role === 'shop_owner' || user?.role === 'conseiller';

  useEffect(() => {
    if (navigation.length > 0 && !navigation.some((item) => item.id === activeSection)) {
      setActiveSection(navigation[0].id);
    }
  }, [activeSection, navigation]);

  const loadDashboard = useCallback(async () => {
    if (!user || user.role === 'super_admin') return;

    setError(null);
    setRefreshing(true);
    try {
      const [nextOrders, nextProducts, nextConversations, nextComments] = await Promise.all([
        fetchOrders(),
        canReadProducts ? fetchProducts() : Promise.resolve([]),
        canReadConversations ? fetchConversations() : Promise.resolve([]),
        canReadConversations ? fetchComments() : Promise.resolve([]),
      ]);
      setOrders(nextOrders);
      setProducts(nextProducts);
      setConversations(nextConversations);
      setComments(nextComments);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [canReadConversations, canReadProducts, user]);

  useEffect(() => {
    if (!user || user.role === 'super_admin') return;
    setLoading(true);
    void loadDashboard();
  }, [loadDashboard, user]);

  // Actualise régulièrement les boîtes de réception lorsqu'elles sont ouvertes,
  // afin que les nouveaux DM Facebook/Instagram apparaissent sans rechargement.
  useEffect(() => {
    if (!user || !canReadConversations || !['conversations', 'comments'].includes(activeSection)) return;

    let cancelled = false;
    const refreshConversations = async () => {
      try {
        if (activeSection === 'comments') {
          const latestComments = await fetchComments();
          if (!cancelled) setComments(latestComments);
        } else {
          const latest = await fetchConversations();
          if (!cancelled) setConversations(latest);
        }
      } catch {
        // Conserve les données déjà affichées ; le bouton Actualiser reste disponible.
      }
    };

    void refreshConversations();
    const intervalId = window.setInterval(() => {
      void refreshConversations();
    }, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeSection, canReadConversations, user]);

  // Recharge le catalogue quand il est affiché afin que les produits créés
  // automatiquement depuis Facebook/Instagram apparaissent sans rechargement manuel.
  useEffect(() => {
    if (!user || !canReadProducts || activeSection !== 'products') return;

    let cancelled = false;
    const refreshProducts = async () => {
      try {
        const latestProducts = await fetchProducts();
        if (!cancelled) setProducts(latestProducts);
      } catch {
        // Conserve le catalogue affiché si le réseau est temporairement indisponible.
      }
    };

    void refreshProducts();
    const intervalId = window.setInterval(() => {
      void refreshProducts();
    }, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeSection, canReadProducts, user]);

  const handleLogin = async (email: string, password: string) => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const result = await loginRequest(email, password);
      saveAccessToken(result.accessToken);
      setUser(result.user);
      setActiveSection(result.user.role === 'super_admin' ? 'admin' : 'orders');
    } catch (authError) {
      setLoginError(getErrorMessage(authError));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (input: {
    name: string;
    email: string;
    password: string;
    shopName: string;
  }) => {
    setRegisterLoading(true);
    setRegisterError(null);
    try {
      const result = await registerRequest(input);
      saveAccessToken(result.accessToken);
      window.history.replaceState({}, '', '/');
      setUser(result.user);
      setActiveSection('orders');
    } catch (authError) {
      setRegisterError(getErrorMessage(authError));
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleInvitation = async (input: {
    token: string;
    name: string;
    password: string;
  }) => {
    const result = await acceptInvitationRequest(input);
    saveAccessToken(result.accessToken);
    window.history.replaceState({}, '', '/');
    setUser(result.user);
    setActiveSection(result.user.role === 'super_admin' ? 'admin' : 'orders');
  };

  const handleMetaSync = async () => {
    if (metaSyncing) return;
    setMetaSyncing(true);
    try {
      const result = await syncMetaPublications();
      setMetaSyncStatus({ state: result.connected ? 'synced' : 'disconnected', lastSuccessAt: result.connected ? new Date().toISOString() : null });
      if (result.connected) await loadDashboard();
    } catch {
      setMetaSyncStatus((old) => ({ ...old, state: 'error' }));
    } finally {
      setMetaSyncing(false);
    }
  };

  const handleLogout = () => {
    clearAccessToken();
    setUser(null);
    setOrders([]);
    setProducts([]);
    setConversations([]);
    setComments([]);
  };

  const handleStockChange = async (product: Product, nextStock: number) => {
    setSavingProductId(product._id);
    setNotice(null);
    try {
      const updatedProduct = await updateProductStock(product._id, nextStock);
      setProducts((current) =>
        current.map((item) =>
          item._id === updatedProduct._id ? updatedProduct : item,
        ),
      );
      setNotice({ message: `Stock de « ${product.name} » mis à jour.`, isError: false });
    } catch (stockError) {
      setNotice({ message: getErrorMessage(stockError), isError: true });
    } finally {
      setSavingProductId(null);
    }
  };

  const handleConversationStatusChange = async (
    conversationId: string,
    status: ConversationStatus,
  ) => {
    try {
      const updated = await updateConversationStatusRequest(conversationId, status);
      setConversations((current) => current.map((item) => item._id === updated._id ? updated : item));
      setNotice({ message: status === 'ai_handling' ? 'Assistant IA réactivé.' : status === 'closed' ? 'Conversation terminée.' : 'Conversation transférée à un conseiller.', isError: false });
    } catch (statusError) {
      setNotice({ message: getErrorMessage(statusError), isError: true });
    }
  };

  const handleSaveProduct = async (
    input: ProductInput,
    productId?: string,
  ): Promise<boolean> => {
    setNotice(null);
    try {
      if (productId) {
        const updatedProduct = await updateProductRequest(productId, input);
        setProducts((current) =>
          current.map((item) =>
            item._id === updatedProduct._id ? updatedProduct : item,
          ),
        );
        setNotice({
          message: `Produit « ${updatedProduct.name} » modifié.`,
          isError: false,
        });
      } else {
        const createdProduct = await createProductRequest(input);
        setProducts((current) => [createdProduct, ...current].slice(0, 100));
        setNotice({
          message: `Produit « ${createdProduct.name} » créé.`,
          isError: false,
        });
      }
      return true;
    } catch (saveError) {
      setNotice({ message: getErrorMessage(saveError), isError: true });
      return false;
    }
  };

  const handleCreateOrder = async (
    input: CreateOrderInput,
  ): Promise<boolean> => {
    setNotice(null);
    try {
      const createdOrder = await createOrderRequest(input);
      setOrders((current) => [createdOrder, ...current].slice(0, 50));
      setNotice({
        message: 'Commande créée.',
        isError: false,
      });
      return true;
    } catch (createError) {
      setNotice({ message: getErrorMessage(createError), isError: true });
      return false;
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    status: OrderStatus,
  ): Promise<boolean> => {
    setNotice(null);
    try {
      const updatedOrder = await updateOrderStatusRequest(orderId, status);
      setOrders((current) =>
        current.map((order) =>
          order._id === updatedOrder._id ? updatedOrder : order,
        ),
      );
      setNotice({
        message: 'Statut de la commande mis à jour.',
        isError: false,
      });
      return true;
    } catch (updateError) {
      setNotice({ message: getErrorMessage(updateError), isError: true });
      return false;
    }
  };

  const pendingOrders = useMemo(
    () => orders.filter((order) => order.status === 'pending').length,
    [orders],
  );
  const availableProducts = useMemo(
    () => products.filter((product) => product.isAvailable).length,
    [products],
  );
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((order) => order.status !== 'cancelled')
        .reduce((total, order) => total + order.totalAmount, 0),
    [orders],
  );

  if (authLoading) {
    return <div className="min-h-screen animate-pulse bg-[#f7f8fc]" />;
  }

  if (!user && isInvitationPage) {
    return (
      <InvitationAcceptance token={invitationToken} onAccept={handleInvitation} />
    );
  }

  if (!user && isRegisterPage) {
    return (
      <RegisterScreen
        onRegister={handleRegister}
        error={registerError}
        loading={registerLoading}
      />
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        error={loginError}
        loading={loginLoading}
      />
    );
  }

  const section = sectionContent[activeSection];
  const isSuperAdmin = user.role === 'super_admin';
  if (isSuperAdmin) return <SuperAdminConsole name={user.name} email={user.email} onLogout={handleLogout} />;

  return (
    <div className="min-h-screen w-full bg-white text-slate-900">
      <div className="relative min-h-screen w-full bg-white">
      <aside className="fixed inset-y-0 left-0 z-30 hidden h-dvh w-[230px] flex-col overflow-y-auto overscroll-contain border-r border-slate-100 bg-white md:flex">
        <div className="flex h-[88px] items-center gap-3 border-b border-slate-100 px-6">
          <span className="grid size-10 place-items-center rounded-xl bg-[#f7df4b] text-[#211d3b] shadow-lg shadow-yellow-100">
            <Sparkles size={20} />
          </span>
          <div>
            <p className="font-bold tracking-tight text-slate-900">Standardiste</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              {isSuperAdmin ? 'Administration SaaS' : 'Espace boutique'}
            </p>
          </div>
        </div>

        <div className="px-4 pt-7">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            {isSuperAdmin ? 'Plateforme' : 'Gestion'}
          </p>
          <nav aria-label="Navigation principale" className="mt-3 space-y-1">
            {navigation.map(({ id, label, icon: Icon }) => {
              const isActive = activeSection === id;
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => setActiveSection(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                    isActive
                      ? 'border-l-4 border-[#211d3b] bg-[#f7df4b] pl-2 text-[#211d3b]'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <Icon
                    size={18}
                    className={
                      isActive
                        ? 'text-[#211d3b]'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }
                  />
                  <span className="flex-1">{label}</span>
                  {isActive && <ChevronRight size={15} className="text-[#211d3b]" />}
                </button>
              );
            })}
          </nav>
        </div>

      </aside>

      <div className="md:pl-[230px]">
        <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[76px] max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8">
            <div className="flex items-center gap-3 md:hidden">
              <span className="grid size-9 place-items-center rounded-xl bg-[#f7df4b] text-[#211d3b]">
                <Sparkles size={18} />
              </span>
              <span className="font-bold tracking-tight">Standardiste</span>
            </div>
            <div className="hidden items-center gap-2 text-sm text-slate-400 md:flex">
              <LayoutDashboard size={16} />
              <span>{isSuperAdmin ? 'Plateforme' : 'Espace boutique'}</span>
              <ChevronRight size={14} />
              <span className="font-semibold text-slate-700">{section.title}</span>
            </div>
            <div className="ml-auto flex items-center gap-3">
              {!isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => void loadDashboard()}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                >
                  <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                  <span className="hidden sm:inline">Actualiser</span>
                </button>
              )}
              <span className="hidden max-w-48 truncate text-sm font-medium text-slate-600 sm:inline">
                {user.name}
              </span>
{user.role === 'shop_owner' && (
                <button type="button" onClick={() => void handleMetaSync()}
                  disabled={metaSyncing || metaSyncStatus.state === 'syncing' || metaSyncStatus.state === 'disconnected'}
                  title={metaSyncStatus.lastSuccessAt ? 'Dernière synchronisation : ' + new Date(metaSyncStatus.lastSuccessAt).toLocaleTimeString('fr-FR') : 'Synchronisation automatique Meta'}
                  aria-label="Relancer la synchronisation Meta"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                  <RefreshCw size={15} className={metaSyncing || metaSyncStatus.state === 'syncing' ? 'animate-spin text-amber-600' : metaSyncStatus.state === 'synced' ? 'text-emerald-600' : metaSyncStatus.state === 'error' ? 'text-rose-600' : 'text-slate-400'} />
                  <span className="hidden lg:inline">{metaSyncing || metaSyncStatus.state === 'syncing' ? 'Synchronisation…' : metaSyncStatus.state === 'synced' ? 'Synchronisé' : metaSyncStatus.state === 'error' ? 'Réessayer' : metaSyncStatus.state === 'disconnected' ? 'Meta non connecté' : 'En attente'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Se déconnecter"
                aria-label="Se déconnecter"
                className="grid size-9 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut size={16} />
              </button>
</div>
          </div>
          <nav
            aria-label="Navigation mobile"
            className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
          >
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => setActiveSection(id)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                  activeSection === id
                    ? 'bg-[#f7df4b] text-[#211d3b]'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </nav>
        </header>

        <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_250px] lg:px-8 lg:py-7"><main className="min-w-0 rounded-[26px] bg-[#f7f7f9] px-4 py-6 sm:px-6 sm:py-8">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#211d3b]">
                {isSuperAdmin ? 'Super-administration' : 'Vue boutique'}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
                {section.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">
                {section.description}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {isSuperAdmin ? <Building2 size={15} /> : <PackageCheck size={15} />}
              <span>{isSuperAdmin ? 'Vue globale' : user.shopId}</span>
            </div>
          </div>

          {isSuperAdmin ? (
            <SuperAdminConsole name={user.name} email={user.email} onLogout={handleLogout} />
          ) : activeSection === 'settings' ? (
            <ShopSettingsPanel />
          ) : activeSection === 'billing' ? (
            <BillingPanel />
          ) : activeSection === 'meta-imports' ? (
            <MetaPublicationImportsPanel />
          ) : (
            <>
              <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Commandes"
                  value={loading ? '—' : orders.length.toLocaleString('fr-FR')}
                  detail={`${pendingOrders} à traiter`}
                  icon={ClipboardList}
                  tone="violet"
                />
                <StatCard
                  label="Chiffre d’affaires"
                  value={
                    loading
                      ? '—'
                      : new Intl.NumberFormat('fr-FR', {
                          style: 'currency',
                          currency: 'EUR',
                          maximumFractionDigits: 0,
                        }).format(totalRevenue)
                  }
                  detail="Commandes hors annulations"
                  icon={PackageCheck}
                  tone="green"
                />
                {canReadProducts && (
                  <StatCard
                    label="Produits disponibles"
                    value={loading ? '—' : availableProducts.toLocaleString('fr-FR')}
                    detail={`${products.length} référence${products.length > 1 ? 's' : ''}`}
                    icon={Boxes}
                    tone="blue"
                  />
                )}
                {canReadConversations && (
                  <StatCard
                    label="Conversations"
                    value={loading ? '—' : conversations.length.toLocaleString('fr-FR')}
                    detail="Historiques sauvegardés"
                    icon={MessageSquareText}
                    tone="amber"
                  />
                )}
              </div>

              {notice && (
                <div
                  role="status"
                  className={`mb-5 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
                    notice.isError
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  <AlertCircle size={17} />
                  <span className="flex-1">{notice.message}</span>
                </div>
              )}

              {error ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm"
                >
                  <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
                    <AlertCircle size={22} />
                  </span>
                  <h2 className="mt-4 font-semibold text-slate-900">
                    Chargement des données impossible
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">{error}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    Vérifiez que l’API, MongoDB et les autorisations du compte sont disponibles.
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadDashboard()}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#211d3b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#332d57]"
                  >
                    <RefreshCw size={15} />
                    Réessayer
                  </button>
                </div>
              ) : loading ? (
                <div className="min-h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              ) : (
                <>
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        {activeSection === 'orders'
                          ? 'Dernières commandes'
                          : activeSection === 'products'
                            ? 'Inventaire'
                            : 'Boîte de réception'}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {activeSection === 'orders'
                          ? 'Créez une commande ou mettez à jour le statut des commandes existantes.'
                          : activeSection === 'products'
                            ? canManageProducts
                              ? 'Ajoutez ou modifiez vos produits et gérez le stock.'
                              : 'Mettez à jour le stock directement depuis cette liste.'
                            : 'Sélectionnez un contact pour consulter les messages.'}
                      </p>
                    </div>
                  </div>

                  {activeSection === 'orders' && (
                    <OrdersTable
                      orders={orders}
                      products={products}
                      canCreateOrders={canManageOrders}
                      canUpdateStatus={canManageOrders}
                      onCreateOrder={handleCreateOrder}
                      onStatusChange={handleOrderStatusChange}
                    />
                  )}
                  {activeSection === 'products' && (
                    <ProductsTable
                      products={products}
                      savingProductId={savingProductId}
                      canManageProducts={canManageProducts}
                      onSaveProduct={handleSaveProduct}
                      onStockChange={(product, nextStock) => {
                        void handleStockChange(product, nextStock);
                      }}
                    />
                  )}
                  {activeSection === 'conversations' && (
                    <ConversationsInbox conversations={conversations} onStatusChange={handleConversationStatusChange} />
                  )}
                  {activeSection === 'comments' && <CommentsInbox comments={comments} />}
                </>
              )}
            </>
          )}
        </main>
        <aside className="hidden space-y-6 pt-1 lg:sticky lg:top-[104px] lg:block lg:max-h-[calc(100dvh-104px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain">
          <section className="rounded-2xl bg-white p-5">
            <h2 className="mb-5 font-semibold text-slate-900">Profil</h2>
            <div className="mx-auto grid size-20 place-items-center rounded-full bg-[#211d3b] text-2xl font-bold text-white">{user.name.trim().split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</div>
            <p className="mt-4 text-center font-semibold text-slate-900">{user.name}</p>
            <p className="mt-1 truncate text-center text-xs text-slate-500" title={user.email}>{user.email}</p>
            <div className="mt-4 rounded-xl bg-[#f7f7f9] px-3 py-2 text-center text-xs font-medium text-slate-600">{isSuperAdmin ? "Super-administrateur" : "Compte connecté"}</div>
          </section>
          {!isSuperAdmin && <section className="rounded-2xl bg-white p-5">
            <h2 className="font-semibold text-slate-900">Activité</h2>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-[#f7f7f9] px-3 py-3"><span className="text-xs text-slate-500">Commandes</span><strong className="text-sm text-slate-900">{orders.length}</strong></div>
              {canReadProducts && <div className="flex items-center justify-between rounded-xl bg-[#f7f7f9] px-3 py-3"><span className="text-xs text-slate-500">Produits disponibles</span><strong className="text-sm text-slate-900">{availableProducts}</strong></div>}
              {canReadConversations && <div className="flex items-center justify-between rounded-xl bg-[#f7f7f9] px-3 py-3"><span className="text-xs text-slate-500">Conversations</span><strong className="text-sm text-slate-900">{conversations.length}</strong></div>}
            </div>
          </section>}
          <section className="rounded-2xl bg-[#211d3b] p-5 text-white"><p className="text-sm font-semibold">Compte connecté</p><p className="mt-2 break-all text-xs leading-5 text-slate-300">{user.email}</p></section>
        </aside>
        </div>
      </div>
      </div>
    </div>
  );
}

export default App;
