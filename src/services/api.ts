import axios from 'axios';

export type UserRole =
  | 'super_admin'
  | 'shop_owner'
  | 'preparateur'
  | 'conseiller';
export type Currency = 'EUR' | 'MGA';

export function formatMoney(amount: number, currency: Currency = 'EUR'): string {
  return currency === 'MGA' ? `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(amount)} Ar` : new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
}

export type PaymentStatus = 'awaiting' | 'review' | 'rejected' | 'verified';
export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export type ConversationStatus = 'ai_handling' | 'human_needed' | 'closed';
export type ShopStatus = 'active' | 'suspended';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  shopId: string | null;
}

export interface LoginResult {
  accessToken: string;
  user: AuthUser;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  _id: string;
  customerName: string;
  customerSenderId: string;
  deliveryAddress: string;
  items: OrderItem[];
  subtotal?: number;
  deliveryFee?: number;
  deliveryZoneName?: string;
  totalAmount: number;
  currency?: Currency;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  paymentReference?: string | null;
  paymentProvider?: string | null;
  paymentProofAmount?: number | null;
  paymentProofCurrency?: Currency | null;
  paymentReviewReason?: string;
  paymentProofReceivedAt?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: 'provider' | 'merchant';
  paymentProofHash?: string;
  papiOrderReference?: string;
  papiLinkStatus?: string;
  papiNotificationSentAt?: string;
  createdAt: string;
}

export interface CreateOrderInput {
  customerSenderId: string;
  customerName: string;
  deliveryAddress: string;
  items: Array<{ productId: string; quantity: number }>;
  expectedTotal?: number;
  expectedCurrency?: Currency;
}

export interface OrderQuote {
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  deliveryZoneName: string | null;
  totalAmount: number;
  currency: Currency;
}

export async function quoteOrder(input: Pick<CreateOrderInput, 'deliveryAddress' | 'items'>): Promise<OrderQuote> {
  const { data } = await api.post<OrderQuote>('/orders/quote', input);
  return data;
}

export interface Product {
  _id: string;
  name: string;
  price: number;
  currency?: Currency;
  stockQuantity: number;
  isAvailable: boolean;
  linkedPostIds?: string[];
  updatedAt: string;
}

export interface ProductInput {
  name: string;
  price: number;
  currency?: Currency;
  stockQuantity: number;
  linkedPostIds: string[];
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface SocialComment {
  _id: string;
  platform: 'facebook' | 'instagram';
  commentId: string;
  postId: string | null;
  commenterId: string | null;
  commenterName: string;
  message: string;
  status: 'pending' | 'responded' | 'failed';
  aiReply: string | null;
  error: string | null;
  receivedAt: string;
}

export interface Conversation {
  _id: string;
  senderId: string;
  customerName?: string | null;
  profilePictureUrl?: string | null;
  platform?: 'facebook' | 'instagram';
  status: ConversationStatus;
  messages: ConversationMessage[];
  updatedAt: string;
}

export interface ManagedShop {
  id: string;
  name: string;
  ownerEmail: string;
  status: ShopStatus;
  subscriptionStatus: string;
  stripePriceId: string | null;
  metaConnected: boolean;
  metaPageName: string | null;
  lastWebhookAt: string | null;
  lastWebhookStatus: string | null;
  createdAt: string;
}

export interface PlatformOverview {
  totalShops: number;
  activeShops: number;
  suspendedShops: number;
  totalUsers: number;
  totalOrders: number;
  messagesProcessed: number;
  connectedMetaPages: number;
  webhooks: {
    configured: boolean;
    lastReceivedAt: string | null;
    lastStatus: string;
    lastPageName: string | null;
  };
  globalConfiguration: {
    geminiConfigured: boolean;
    metaAppConfigured: boolean;
    stripeConfigured: boolean;
    secretsManagedBy: string;
  };
}

export type PaymentProvider = 'mvola' | 'orange_money' | 'airtel_money' | 'papi' | 'stripe' | 'paypal' | 'bank_transfer' | 'other';
export interface ShopPaymentMethod {
  id: string;
  provider: PaymentProvider;
  account: string;
  beneficiary: string;
  currency: Currency;
  enabled: boolean;
  instructions: string;
}

export interface ShopSettings {
  id: string;
  name: string;
  ownerEmail: string;
  status: ShopStatus;
  subscriptionStatus: string;
  deliveryZones: Array<{ name: string; fee: number; currency?: Currency; countryCode?: string | null; country?: string | null; region?: string | null; city?: string | null; postalCode?: string | null; postalRestriction?: boolean }>;
  paymentInstructions: string;
  paymentMethods?: ShopPaymentMethod[];
  merchantPapiEnabled?: boolean;
  meta: {
    connected: boolean;
    pageId?: string;
    pageName?: string;
    instagramUserId?: string | null;
    instagramUsername?: string | null;
    instagramConnected?: boolean;
    connectedAt?: string;
  };
}

export interface FacebookPageOption {
  id: string;
  name: string;
  instagramUserId: string | null;
  instagramUsername: string | null;
}

export interface MetaSyncResult {
  connected: boolean;
  facebookImported: number;
  instagramImported: number;
  instagramLinked: boolean;
  facebookCommentsImported: number;
  instagramCommentsImported: number;
}

export interface MetaPublicationImport {
  _id: string;
  platform: 'facebook' | 'instagram';
  sourcePostId: string;
  caption: string;
  permalink: string | null;
  publishedAt: string | null;
  isProductCandidate: boolean;
  extractedName: string | null;
  extractedPrice: number | null;
  extractedCurrency: 'EUR' | 'MGA' | 'OTHER' | null;
  extractedDescription: string | null;
  extractionConfidence: number;
  status: 'pending_review' | 'ignored' | 'imported';
}

export interface Collaborators {
  users: Array<{
    _id: string;
    email: string;
    name: string;
    role: UserRole;
    active: boolean;
    createdAt: string;
  }>;
  pendingInvitations: Array<{
    _id: string;
    email: string;
    role: Exclude<UserRole, 'super_admin' | 'shop_owner'>;
    expiresAt: string;
    createdAt: string;
  }>;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string | null;
  unitAmount: number | null;
  currency: string;
  interval: string | undefined;
  intervalCount: number | undefined;
}

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const apiBaseUrl = import.meta.env.DEV
  ? '/api'
  : configuredApiUrl?.replace(/\/api$/i, '') || '/api';

const tokenStorageKey = 'standardiste.accessToken';

export const api = axios.create({
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(tokenStorageKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function hasAccessToken(): boolean {
  return Boolean(sessionStorage.getItem(tokenStorageKey));
}

export function saveAccessToken(token: string): void {
  sessionStorage.setItem(tokenStorageKey, token);
}

export function clearAccessToken(): void {
  sessionStorage.removeItem(tokenStorageKey);
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const { data } = await api.post<LoginResult>('/auth/login', { email, password });
  return data;
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
  shopName: string;
}): Promise<LoginResult> {
  const { data } = await api.post<LoginResult>('/auth/register', input);
  return data;
}

export async function acceptInvitation(input: {
  token: string;
  name: string;
  password: string;
}): Promise<LoginResult> {
  const { data } = await api.post<LoginResult>('/auth/accept-invitation', input);
  return data;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>('/auth/me');
  return data;
}

export async function fetchOrders(): Promise<Order[]> {
  const { data } = await api.get<Order[]>('/orders');
  return data;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const { data } = await api.post<Order>('/orders', input);
  return data;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<Order> {
  const { data } = await api.patch<Order>(
    `/orders/${encodeURIComponent(orderId)}`,
    { status },
  );
  return data;
}

export async function fetchPaymentProof(orderId: string): Promise<Blob> {
  const { data } = await api.get<Blob>(`/orders/${encodeURIComponent(orderId)}/payment-proof`, { responseType: 'blob' });
  return data;
}

export async function reviewOrderPayment(orderId: string, proofHash: string, decision: 'verified' | 'rejected'): Promise<Order> {
  const { data } = await api.patch<Order>(`/orders/${encodeURIComponent(orderId)}/payment`, { decision, proofHash, receivedFunds: decision === 'verified' });
  return data;
}

export async function fetchProducts(): Promise<Product[]> {
  const { data } = await api.get<Product[]>('/products');
  return data;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data } = await api.post<Product>('/products', input);
  return data;
}

export async function updateProduct(
  productId: string,
  input: ProductInput,
): Promise<Product> {
  const { data } = await api.patch<Product>(
    `/products/${encodeURIComponent(productId)}`,
    input,
  );
  return data;
}

export async function updateProductStock(
  productId: string,
  stockQuantity: number,
): Promise<Product> {
  const { data } = await api.patch<Product>(
    `/products/${encodeURIComponent(productId)}/stock`,
    { stockQuantity },
  );
  return data;
}

export async function fetchComments(): Promise<SocialComment[]> {
  const { data } = await api.get<SocialComment[]>('/comments');
  return data;
}

export async function fetchConversations(): Promise<Conversation[]> {
  const { data } = await api.get<Conversation[]>('/conversations');
  return data;
}

export async function updateConversationStatus(
  conversationId: string,
  status: ConversationStatus,
): Promise<Conversation> {
  const { data } = await api.patch<Conversation>(
    `/conversations/${encodeURIComponent(conversationId)}`,
    { status },
  );
  return data;
}

export async function fetchPlatformOverview(): Promise<PlatformOverview> {
  const { data } = await api.get<PlatformOverview>('/admin/overview');
  return data;
}

export async function fetchConfigurationStatus(): Promise<
  PlatformOverview['globalConfiguration']
> {
  const { data } = await api.get<PlatformOverview['globalConfiguration']>(
    '/admin/configuration',
  );
  return data;
}

export async function fetchManagedShops(): Promise<ManagedShop[]> {
  const { data } = await api.get<ManagedShop[]>('/admin/shops');
  return data;
}

export async function createManagedShop(input: {
  name: string;
  ownerEmail: string;
}): Promise<{ shop: ManagedShop; invitationUrl: string; invitationExpiresAt: string }> {
  const { data } = await api.post('/admin/shops', input);
  return data;
}

export async function updateManagedShopStatus(
  shopId: string,
  status: ShopStatus,
): Promise<ManagedShop> {
  const { data } = await api.patch<ManagedShop>(
    `/admin/shops/${encodeURIComponent(shopId)}/status`,
    { status },
  );
  return data;
}

export async function fetchShopSettings(): Promise<ShopSettings> {
  const { data } = await api.get<ShopSettings>('/shop/settings');
  return data;
}

export async function updateShopSettings(input: {
  name?: string;
  deliveryZones?: Array<{ name: string; fee: number; currency?: Currency; countryCode?: string | null; country?: string | null; region?: string | null; city?: string | null; postalCode?: string | null; postalRestriction?: boolean }>;
  paymentInstructions?: string;
  paymentMethods?: ShopPaymentMethod[];
}): Promise<ShopSettings> {
  const { data } = await api.patch<ShopSettings>('/shop/settings', input);
  return data;
}


export interface DeliveryRecognitionResult {
  recognized: boolean;
  address?: string;
  location?: {
    country: string;
    countryCode: string | null;
    region: string | null;
    city: string | null;
    postalCode: string | null;
    latitude: number | null;
    longitude: number | null;
  };
  deliveryAvailable?: boolean;
  deliveryZone?: { name: string; fee: number; currency?: Currency } | null;
  message: string;
}


export interface DeliveryPlaceSuggestion {
  address: string;
  country: string;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
}

export async function suggestDeliveryPlaces(query: string): Promise<DeliveryPlaceSuggestion[]> {
  const { data } = await api.post<DeliveryPlaceSuggestion[]>('/shop/delivery/suggestions', { query });
  return data;
}

export async function recognizeDeliveryAddress(address: string): Promise<DeliveryRecognitionResult> {
  const { data } = await api.post<DeliveryRecognitionResult>('/shop/delivery/recognize', { address });
  return data;
}

export async function fetchFacebookPages(
  userAccessToken: string,
): Promise<FacebookPageOption[]> {
  const { data } = await api.post<FacebookPageOption[]>(
    '/shop/meta/facebook/pages',
    { userAccessToken },
  );
  return data;
}

export async function syncMetaPublications(): Promise<MetaSyncResult> {
  const { data } = await api.post<MetaSyncResult>('/shop/meta/sync');
  return data;
}

export async function fetchMetaPublicationImports(): Promise<MetaPublicationImport[]> {
  const { data } = await api.get<MetaPublicationImport[]>('/shop/meta/imports');
  return data;
}

export async function connectFacebookPage(input: {
  userAccessToken: string;
  pageId: string;
}): Promise<ShopSettings> {
  const { data } = await api.post<ShopSettings>(
    '/shop/meta/facebook/connect',
    input,
  );
  return data;
}

export async function fetchCollaborators(): Promise<Collaborators> {
  const { data } = await api.get<Collaborators>('/shop/collaborators');
  return data;
}

export async function inviteCollaborator(input: {
  email: string;
  role: 'preparateur' | 'conseiller';
}): Promise<{ email: string; role: string; expiresAt: string; invitationUrl: string }> {
  const { data } = await api.post('/shop/collaborators/invitations', input);
  return data;
}

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const { data } = await api.get<SubscriptionPlan[]>('/billing/plans');
  return data;
}

export async function fetchSubscription() {
  const { data } = await api.get<{
    status: string;
    priceId: string | null;
    periodEnd: string | null;
    billingConfigured: boolean;
    customerConfigured: boolean;
    papiConfigured: boolean;
    papiAmount: number | null;
    papiPending: boolean;
    papiPeriodEnd: string | null;
    stripeActive: boolean;
  }>('/billing/subscription');
  return data;
}

export async function startCheckout(priceId: string): Promise<{ url: string }> {
  const { data } = await api.post<{ url: string }>('/billing/checkout', { priceId });
  return data;
}

export async function startPapiCheckout(): Promise<{ url: string }> {
  const { data } = await api.post<{ url: string }>('/billing/papi/checkout');
  return data;
}

export async function openBillingPortal(): Promise<{ url: string }> {
  const { data } = await api.post<{ url: string }>('/billing/portal');
  return data;
}


export interface MerchantPapiSettings { enabled: boolean; configured: boolean; }
export async function fetchMerchantPapiSettings(): Promise<MerchantPapiSettings> {
  const { data } = await api.get<MerchantPapiSettings>('/shop/payments/papi');
  return data;
}
export async function saveMerchantPapiSettings(input: { enabled: boolean; apiKey?: string; secret?: string }): Promise<MerchantPapiSettings> {
  const { data } = await api.patch<MerchantPapiSettings>('/shop/payments/papi', input);
  return data;
}
