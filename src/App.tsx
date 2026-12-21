import { MarketingPanel } from './components/MarketingPanel';
import { PayoutPanel } from './components/PayoutPanel';
import { AssistantSettings } from './components/AssistantSettings';
import { ClientsCrm } from './components/ClientsCrm';
import { ShopDashboard } from './components/ShopDashboard';
import { AnimatedNumber } from './components/AnimatedNumber';
import { BrandLogo } from './components/BrandLogo';
import axios from 'axios';
import {
  AlertCircle,
  Boxes,
  ClipboardList,
  CreditCard,
  Search,
  LogOut,
  MessageSquareText,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  Settings2,
  Shield,
  Sparkles,
  LayoutDashboard,
  Bot,
  Users,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BillingPanel } from './components/BillingPanel';
import { ConversationsInbox } from './components/ConversationsInbox';
import { CommentsInbox } from './components/CommentsInbox';
import { InvitationAcceptance } from './components/InvitationAcceptance';
import { LoginScreen } from './components/LoginScreen';
import { LandingPage } from './components/LandingPage';
import { MetaPublicationImportsPanel } from './components/MetaPublicationImportsPanel';
import { OrdersTable } from './components/OrdersTable';
import { ProductsTable } from './components/ProductsTable';
import { RegisterScreen } from './components/RegisterScreen';
import { ShopSettingsPanel } from './components/ShopSettingsPanel';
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
  hasAccessToken,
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
  | 'dashboard'
  | 'clients'
  | 'assistant'
  | 'orders'
  | 'products'
  | 'conversations'
  | 'comments'
  | 'settings'
  | 'billing'
  | 'wallet'
  | 'marketing'
  | 'meta-imports'
  | 'admin';

interface NavigationItem {
  id: Section;
  label: string;
  icon: LucideIcon;
}

const ownerNavigation: NavigationItem[] = [
  { id: 'marketing', label: 'Publicités', icon: Sparkles },
  { id: 'dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { id: 'clients', label: 'Clients CRM', icon: Users },
  { id: 'orders', label: 'Commandes', icon: ClipboardList },
  { id: 'products', label: 'Catalogue et stock', icon: Boxes },
  { id: 'conversations', label: 'Conversations', icon: MessageSquareText },
  { id: 'comments', label: 'Commentaires', icon: MessageCircle },
  { id: 'assistant', label: 'Assistant IA', icon: Bot },
  { id: 'settings', label: 'Paramètres boutique', icon: Settings2 },
  { id: 'wallet', label: 'Portefeuille', icon: CreditCard },
  { id: 'billing', label: 'Abonnement', icon: CreditCard },
  { id: 'meta-imports', label: 'Publications Meta', icon: Sparkles },
];

const sectionContent: Record<Section, { title: string; description: string }> = {
  marketing: { title: 'AutoWorker Ads', description: 'Préparez vos campagnes Facebook et Instagram sans dépense réelle.' },
  assistant: { title: 'Assistant IA', description: 'Personnalisez le nom, le ton, la langue et les règles commerciales de votre assistant.' },
  clients: { title: 'Clients CRM', description: 'Retrouvez vos contacts, leurs achats et votre suivi commercial.' },
  dashboard: { title: 'Vue d’ensemble', description: 'Suivez vos ventes, vos revenus et l’activité de votre assistant.' },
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
  wallet: { title: 'Portefeuille', description: 'Configurez votre compte Mobile Money et testez les reversements.' },
  billing: {
    title: 'Abonnement',
    description: 'Choisissez une offre et gérez votre abonnement.',
  },
  'meta-imports': {
    title: 'Publications Meta',
    description: 'Retrouvez les publications Facebook et Instagram importées automatiquement depuis Meta.'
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<Section>(() => new URLSearchParams(window.location.search).has('instagram_oauth') ? 'settings' : 'dashboard');
  const [sectionSearch, setSectionSearch] = useState('');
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
  const isLandingPage = window.location.pathname === '/' && !new URLSearchParams(window.location.search).has('instagram_oauth');

  useEffect(() => {
    if (!hasAccessToken()) {
      setAuthLoading(false);
      return;
    }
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
    if (!user || activeSection !== 'orders') return;
    let cancelled = false;
    let running = false;
    const refreshOrders = async () => {
      if (cancelled || running) return;
      running = true;
      try {
        const latest = await fetchOrders();
        if (!cancelled) setOrders(latest);
      } catch {
        // Preserve the visible orders if the network is temporarily unavailable.
      } finally { running = false; }
    };
    void refreshOrders();
    const timer = window.setInterval(() => void refreshOrders(), 5000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [activeSection, user]);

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

  const handleFacebookLogin = async (accessToken: string, credentials?: { email: string; password: string }): Promise<boolean> => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const { data } = await api.post<Awaited<ReturnType<typeof loginRequest>>>('/auth/facebook', { accessToken, ...credentials });
      saveAccessToken(data.accessToken);
      window.history.replaceState({}, '', '/');
      setUser(data.user);
      setActiveSection(data.user.role === 'super_admin' ? 'admin' : 'dashboard');
      return true;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.code === 'FACEBOOK_LINK_REQUIRED') return false;
      throw error;
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const result = await loginRequest(email, password);
      saveAccessToken(result.accessToken);
      if (window.location.pathname === '/login') window.history.replaceState({}, '', '/');
      setUser(result.user);
      setActiveSection(result.user.role === 'super_admin' ? 'admin' : 'dashboard');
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
      setActiveSection('dashboard');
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
    setActiveSection(result.user.role === 'super_admin' ? 'admin' : 'dashboard');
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
    window.history.replaceState({}, '', '/');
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
        .reduce((totals, order) => {
          totals[order.currency ?? 'EUR'] += order.totalAmount;
          return totals;
        }, { EUR: 0, MGA: 0 }),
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

  if (!user && isLandingPage) {
    return <LandingPage />;
  }

  if (!user) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        onFacebookLogin={handleFacebookLogin}
        error={loginError}
        loading={loginLoading}
      />
    );
  }

  const section = sectionContent[activeSection];
  const isSuperAdmin = user.role === 'super_admin';
  if (isSuperAdmin) return <SuperAdminConsole name={user.name} email={user.email} onLogout={handleLogout} />;

  const initials = user.name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  const navigate = (id: Section) => {
    if (!navigation.some(item => item.id === id)) return;
    setActiveSection(id);
    setSectionSearch('');
  };
  const searchResults = sectionSearch.trim() ? navigation.filter(item =>
    (item.label + ' ' + sectionContent[item.id].title).toLocaleLowerCase('fr-FR').includes(sectionSearch.trim().toLocaleLowerCase('fr-FR'))
  ) : [];
  const syncLabel = metaSyncing || metaSyncStatus.state === 'syncing' ? 'Synchronisation…' : metaSyncStatus.state === 'synced' ? 'Synchronisé' : metaSyncStatus.state === 'error' ? 'Réessayer' : metaSyncStatus.state === 'disconnected' ? 'Meta non connecté' : 'En attente';
  const statCards = activeSection === 'orders' ? [
    { label: 'Commandes chargées', value: orders.length, detail: 'Toutes les commandes affichées', icon: ClipboardList },
    { label: 'À traiter', value: pendingOrders, detail: 'Commandes en attente', icon: PackageCheck },
    { label: 'Total des commandes · EUR', value: totalRevenue.EUR, currency: 'EUR' as const, detail: 'Hors annulations · paiements en attente inclus', icon: CreditCard },
    { label: 'Total des commandes · MGA', value: totalRevenue.MGA, currency: 'MGA' as const, detail: 'Hors annulations · paiements en attente inclus', icon: CreditCard },
  ] : activeSection === 'products' ? [
    { label: 'Références', value: products.length, detail: 'Produits chargés', icon: Boxes },
    { label: 'Disponibles', value: availableProducts, detail: 'Produits disponibles à la vente', icon: PackageCheck },
    { label: 'Stock faible', value: products.filter(product => product.stockQuantity > 0 && product.stockQuantity <= 5).length, detail: 'De 1 à 5 unités', icon: AlertCircle },
    { label: 'En rupture', value: products.filter(product => product.stockQuantity === 0).length, detail: 'Aucune unité en stock', icon: Boxes },
  ] : [];

  return (
    <div className="min-h-screen w-full bg-[#f5f6f2] text-[#171914]">
      <aside id="desktop-sidebar" className={`fixed inset-y-0 left-0 z-30 hidden flex-col overflow-y-auto overscroll-contain border-r border-[#e4e6df] bg-white md:flex motion-safe:transition-[width] motion-safe:duration-200 ${sidebarCollapsed ? 'w-[76px] p-3' : 'w-[240px] p-4'}`}>
        <div className={`mb-8 flex items-center gap-3 py-3 ${sidebarCollapsed ? 'justify-center' : 'px-2'}`}>
          <BrandLogo />
          {!sidebarCollapsed && <div className="min-w-0"><p className="font-bold tracking-tight">AutoWorker</p><p className="text-[11px] text-slate-500">Espace boutique</p></div>}
        </div>
        {!sidebarCollapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Gestion</p>}
        <nav aria-label="Navigation principale" className="space-y-1">
          {navigation.map(({id,label,icon:Icon})=><button type="button" key={id} onClick={()=>navigate(id)} aria-current={activeSection===id?'page':undefined} aria-label={label} title={sidebarCollapsed ? label : undefined} className={`flex w-full items-center rounded-xl py-3 text-left text-sm font-semibold transition ${sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${activeSection===id?'bg-[#171914] text-white [&_svg]:text-[#B5F000]':'text-slate-600 hover:bg-[#f1f3ed]'}`}><Icon size={19} className="shrink-0" aria-hidden="true"/><span className={sidebarCollapsed ? 'sr-only' : 'min-w-0'}>{label}</span></button>)}
        </nav>
        <div className="mt-auto border-t border-[#e4e6df] pt-4">
          <button type="button" onClick={handleLogout} aria-label="Se déconnecter" title="Se déconnecter" className={`flex w-full items-center rounded-xl py-2 text-sm text-slate-600 hover:bg-rose-50 ${sidebarCollapsed ? 'justify-center' : 'gap-2 px-2'}`}><LogOut size={16} aria-hidden="true"/><span className={sidebarCollapsed ? 'sr-only' : ''}>Se déconnecter</span></button>
        </div>
      </aside>
      <div className={`min-w-0 motion-safe:transition-[padding-left] motion-safe:duration-200 ${sidebarCollapsed ? 'md:pl-[76px]' : 'md:pl-[240px]'}`}>
        <header className="sticky top-0 z-20 border-b border-[#e4e6df] bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2 font-bold md:hidden"><BrandLogo className="size-8" />AutoWorker</div>
            <button type="button" onClick={() => setSidebarCollapsed(value => !value)} aria-controls="desktop-sidebar" aria-expanded={!sidebarCollapsed} aria-label={sidebarCollapsed ? 'Développer le menu latéral' : 'Réduire le menu latéral'} title={sidebarCollapsed ? 'Développer le menu latéral' : 'Réduire le menu latéral'} className="hidden size-9 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 md:grid">{sidebarCollapsed ? <PanelLeftOpen size={19} aria-hidden="true" /> : <PanelLeftClose size={19} aria-hidden="true" />}</button>
            <div className="relative order-last min-w-0 basis-full sm:order-none sm:max-w-md sm:flex-1 sm:basis-auto">
              <form onSubmit={event=>{event.preventDefault();if(searchResults[0])navigate(searchResults[0].id);}} className="flex min-w-0 items-center gap-2 rounded-xl bg-[#f1f3ed] px-3 py-2">
                <Search size={17} className="shrink-0 text-slate-500"/>
                <input aria-label="Rechercher une rubrique" value={sectionSearch} onChange={event=>setSectionSearch(event.target.value)} onKeyDown={event=>{if(event.key==='Escape')setSectionSearch('');}} placeholder="Rechercher une rubrique…" className="min-w-0 w-full bg-transparent text-sm outline-none"/>
              </form>
              {sectionSearch.trim() && <div className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border border-[#e4e6df] bg-white p-2 shadow-lg">
                {searchResults.length ? searchResults.map(({id,label,icon:Icon})=><button type="button" key={id} onClick={()=>navigate(id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-[#f1f3ed]"><Icon size={16}/>{label}</button>) : <p className="p-3 text-xs text-slate-500">Aucune rubrique trouvée.</p>}
              </div>}
            </div>
            <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
              <button type="button" onClick={()=>void loadDashboard()} disabled={refreshing} aria-label="Actualiser" title="Actualiser" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-[#f1f3ed] disabled:opacity-60"><RefreshCw size={17} className={refreshing?'animate-spin':''}/></button>
              {user.role === 'shop_owner' && <button type="button" onClick={()=>void handleMetaSync()} disabled={metaSyncing || metaSyncStatus.state === 'syncing' || metaSyncStatus.state === 'disconnected'} title={metaSyncStatus.lastSuccessAt ? 'Dernière synchronisation : '+new Date(metaSyncStatus.lastSuccessAt).toLocaleTimeString('fr-FR') : syncLabel} aria-label={syncLabel+' — synchronisation Meta'} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#f1f3ed] px-3 py-2 text-xs font-medium text-slate-700">
                <RefreshCw size={15} className={metaSyncing || metaSyncStatus.state==='syncing'?'animate-spin text-amber-600':metaSyncStatus.state==='synced'?'text-emerald-600':metaSyncStatus.state==='error'?'text-rose-600':'text-slate-400'}/>
                <span className="hidden lg:inline">{syncLabel}</span>
              </button>}
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e8f5bd] text-xs font-bold" title={user.name}>{initials||'A'}</span>
              <button type="button" onClick={handleLogout} aria-label="Se déconnecter" title="Se déconnecter" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f1f3ed] hover:bg-rose-50 md:hidden"><LogOut size={16}/></button>
            </div>
          </div>
          <nav aria-label="Navigation mobile" className="flex gap-1 overflow-x-auto px-3 pb-3 md:hidden">
            {navigation.map(({id,label,icon:Icon})=><button type="button" key={id} onClick={()=>navigate(id)} aria-current={activeSection===id?'page':undefined} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${activeSection===id?'bg-[#171914] text-white [&_svg]:text-[#B5F000]':'bg-[#f1f3ed] text-slate-600'}`}><Icon size={15}/>{label}</button>)}
          </nav>
        </header>

        <main className="mx-auto min-w-0 max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-medium text-slate-500">Espace boutique <span aria-hidden="true">/</span> {navigation.find(item => item.id === activeSection)?.label}</p>
              <h1 className="mt-2 flex items-center gap-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                {activeSection === 'meta-imports' ? (
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>Publications</span>
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <img src={import.meta.env.BASE_URL + 'meta.svg'} alt="" width={40} height={27} className="h-7 w-auto shrink-0 object-contain" />
                      <span className="font-semibold tracking-normal text-[#1c2b33]">Meta</span>
                    </span>
                  </span>
                ) : <span>{section.title}</span>}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{section.description}</p>
            </div>
            <div className="flex max-w-full items-center gap-2 rounded-lg border border-[#e4e6df] bg-white px-3 py-2 text-xs text-slate-600" title={user.shopId ?? undefined}><PackageCheck size={15} className="shrink-0"/><span className="min-w-0 [overflow-wrap:anywhere]">{user.shopId}</span></div>
          </div>

          {activeSection === 'dashboard' && user.role === 'shop_owner' ? (
            <ShopDashboard onOrders={() => navigate('orders')} onConversations={() => navigate('conversations')} />
          ) : activeSection === 'clients' && user.role === 'shop_owner' ? (
            <ClientsCrm />
          ) : activeSection === 'assistant' && user.role === 'shop_owner' ? (
            <AssistantSettings />
          ) : activeSection === 'settings' ? (
            <ShopSettingsPanel />
          ) : activeSection === 'wallet' && user.role === 'shop_owner' ? (
            <PayoutPanel />
          ) : activeSection === 'billing' ? (
            <BillingPanel />
          ) : activeSection === 'marketing' && user.role === 'shop_owner' ? (
            <MarketingPanel key={user.shopId ?? user.id} />
          ) : activeSection === 'meta-imports' ? (
            <MetaPublicationImportsPanel />
          ) : (
            <>
              {statCards.length > 0 && (
                <section aria-label="Indicateurs de la rubrique" className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
                  {statCards.map(({label, value, currency, detail, icon:Icon}, index) => activeSection === 'orders' ? (
                    <article key={label} className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-[#21152f] ${['from-[#fff4be] to-[#fff8dd]', 'from-[#d9f2ff] to-[#e9f7ff]', 'from-[#edddfa] to-[#f7edfd]', 'from-[#e0f3e9] to-[#effaf4]'][index]}`}>
                      <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-16 size-40 rounded-full border-[18px] border-white/30" />
                      <div className="relative flex items-center gap-2 text-sm font-semibold">
                        <Icon size={17} className="shrink-0" aria-hidden="true" />
                        <span className="min-w-0">{label}</span>
                      </div>
                      <p className="relative mt-4 text-2xl font-bold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-3xl">{loading ? '—' : <AnimatedNumber value={value} currency={currency} />}</p>
                      <p className="relative mt-1 text-xs leading-5 text-slate-600">{detail}</p>
                    </article>
                  ) : (
                    <article key={label} className="min-w-0 rounded-xl border border-[#e4e6df] bg-white p-3.5 sm:p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 text-xs font-medium leading-5 text-slate-600">{label}</p>
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#eef5dc] text-[#374e16]"><Icon size={16} aria-hidden="true" /></span>
                      </div>
                      <p className="mt-3 text-xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-2xl">{loading ? '—' : <AnimatedNumber value={value} currency={currency} />}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
                    </article>
                  ))}
                </section>
              )}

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
                    Veuillez vérifier votre connexion et réessayer. Si le problème persiste, contactez l’assistance.
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadDashboard()}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#171914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#30362a]"
                  >
                    <RefreshCw size={15} />
                    Réessayer
                  </button>
                </div>
              ) : loading ? (
                <div className="min-h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              ) : (
                <>
                  {activeSection === 'orders' && (
                    <OrdersTable
                      orders={orders}
                      products={products}
                      canCreateOrders={canManageOrders}
                      canUpdateStatus={canManageOrders}
                       canReviewPayments={user.role === 'shop_owner'}
                       onPaymentReviewed={(updated) => setOrders(current => current.map(order => order._id === updated._id ? updated : order))}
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
      </div>
    </div>
  );
}

export default App;
