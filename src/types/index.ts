export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

/**
 * Dynamic category type: accepts ANY retail, service, or custom household category
 * without requiring schema or frontend whitelist updates.
 */
export type ExpenseCategory = string;
export type ProductCategory = string;

export type ShoppingPriority = 'Essential' | 'Planned' | 'Optional';
export type NeedOrWant = 'Need' | 'Want';
export type PaymentMethod = 'UPI' | 'Card' | 'Bank Transfer' | 'Auto-Debit' | 'Cash';

export type VerificationStatus = 'verified' | 'demo' | 'manual' | 'unverified';
export type CatalogDataMode = 'live' | 'demo' | 'unconfigured';

export interface ProductVariant {
  id: string;
  label: string;
  colour?: string;
  size?: string;
  capacity?: string;
  configuration?: string;
  price?: number;
  sku?: string;
}

export interface ProductOffer {
  retailer: string;
  marketplace?: string;
  price: number;
  originalPrice?: number;
  currency?: CurrencyCode;
  discountLabel?: string;
  discountPercent?: number;
  unitPriceLabel?: string;
  inStock: boolean;
  availabilityText?: string;
  deliveryInfo?: string;
  warranty?: string;
  seller?: string;
  rating?: number;
  reviewCount?: number;
  ratingSource?: string;
  badge?: string;
  url?: string;
  providerId: string;
  verificationStatus: VerificationStatus;
  isVerified: boolean;
  isDemoData: boolean;
  lastVerifiedAt?: string;
}

export type RetailerOffer = ProductOffer;

/**
 * Flexible Universal Product Model supporting arbitrary brands, models,
 * variants, dynamic JSON attributes, genuine multi-image galleries,
 * and honest provenance/verification metadata.
 */
export interface UniversalProduct {
  id: string;
  externalId?: string;
  title: string;
  name: string; // Convenience alias equal to title
  brand?: string;
  model?: string;
  sku?: string;
  gtin?: string;
  category: ProductCategory;
  subcategory?: string;
  expenseCategory?: ExpenseCategory;
  description?: string;
  image_url?: string | null;
  imageUrl?: string | null;
  images?: string[];
  specs: string[];
  attributes?: Record<string, string | number | boolean | null>;
  variants?: ProductVariant[];
  colour?: string;
  size?: string;
  capacity?: string;
  unitSize?: string;
  price?: number;
  originalPrice?: number;
  currency: CurrencyCode;
  discountPercent?: number;
  store?: string;
  marketplace?: string;
  seller?: string;
  rating?: number;
  reviewCount?: number;
  availability?: string;
  inStock?: boolean;
  deliveryInfo?: string;
  warranty?: string;
  productUrl?: string;
  sourceUrl?: string;
  dataProvider: string;
  verificationStatus: VerificationStatus;
  isDemoData: boolean;
  dataSourceLabel: string;
  lastUpdatedAt?: string;
  lastVerifiedAt?: string;
  dataSourceType?: 'live' | 'synced' | 'historical' | 'demo';
  priceObservedAt?: string;
  isStalePrice?: boolean;
  disclaimer?: string;
  recommendation?: string;
  priceTrend?: 'down' | 'stable' | 'up' | 'unknown';
  offers: ProductOffer[];
  bestPrice: number;
  highestPrice: number;
  potentialSavings: number;
  savingsPercent: number;
  bestRetailer: string;
  imageAccent?: string;
}

export type CatalogProduct = UniversalProduct;
export type ComparedProduct = UniversalProduct;

export interface UniversalSearchParams {
  query: string;
  category?: string;
  brand?: string;
  merchant?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  minRating?: number;
  sourceTypes?: Array<'live' | 'synced' | 'historical' | 'demo'>;
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
  page?: number;
  pageSize?: number;
  cursor?: { price: number; id: string } | null;
  modePreference?: 'auto' | 'demo';
}

export interface CatalogFacetCount {
  name: string;
  slug?: string;
  data_source_type?: string;
  count: number;
}

export interface CatalogFacets {
  totalProducts: number;
  totalOffers: number;
  categories: CatalogFacetCount[];
  brands: CatalogFacetCount[];
  merchants: CatalogFacetCount[];
  providers: CatalogFacetCount[];
  isConfigured: boolean;
}

export interface CatalogSuggestion {
  id: string;
  title: string;
  brand?: string;
  category: string;
  lowest_price?: number;
}

export interface MarketplaceIntegrationInfo {
  id: string;
  name: string;
  integrationType: 'direct-api' | 'affiliate-feed' | 'serpapi-discovery';
  status: 'configured' | 'missing_credentials' | 'requires_partner_access';
  missingEnvVars: string[];
  notes: string;
}

export interface BackendHealthStatus {
  ok: boolean;
  status: 'ready' | 'unconfigured' | 'offline' | 'checking';
  provider: string;
  hasSerpApiKey: boolean;
  marketplaces: MarketplaceIntegrationInfo[];
  checkedAt: string;
  note: string;
}

export interface ProviderStatusInfo {
  activeProvider: string;
  mode: CatalogDataMode;
  isLiveData: boolean;
  configuredProviders: string[];
  recommendedProvider: string;
  setupSummary: string;
}

export type SearchErrorCode =
  | 'AUTH_REQUIRED'
  | 'FUNCTION_NOT_DEPLOYED'
  | 'MISSING_SERPAPI_KEY'
  | 'INVALID_SERPAPI_KEY'
  | 'QUOTA_EXCEEDED'
  | 'RATE_LIMITED'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_ERROR'
  | 'NO_RESULTS';

export interface PriceCompareResponse {
  query: string;
  provider: string;
  mode: CatalogDataMode;
  transport: 'edge-function' | 'local-fallback';
  isLiveData: boolean;
  cacheHit?: boolean;
  errorCode?: SearchErrorCode;
  errorMessage?: string;
  retryAfterSeconds?: number;
  fetchedAt: string;
  products: UniversalProduct[];
  totalResults: number;
  page: number;
  pageSize: number;
  hasMore?: boolean;
  nextCursor?: { price: number; id: string } | null;
  availableBrands: string[];
  availableCategories: string[];
  supportedRetailers: string[];
  note: string;
  providerStatus?: ProviderStatusInfo;
}

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  householdName: string;
  householdSize: number;
  monthlyIncome: number;
  currency: CurrencyCode;
  roleLabel: 'Parent' | 'Professional' | 'Student' | 'Family Admin';
  familyMembers: string[];
}

export interface BudgetAllocation {
  id: string;
  userId: string;
  month: string; // YYYY-MM
  category: ExpenseCategory;
  allocatedAmount: number;
  notes?: string;
  createdAt?: string;
}

export interface Expense {
  id: string;
  userId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  spentAt: string; // YYYY-MM-DD
  merchant: string;
  paymentMethod: PaymentMethod;
  familyMember: string;
  isRecurring: boolean;
  notes?: string;
  savedAmount?: number;
  savingsConfirmed?: boolean;
  productUrl?: string;
  dataProvider?: string;
  createdAt?: string;
}

export interface ShoppingItem {
  id: string;
  userId: string;
  name: string;
  category: ExpenseCategory;
  brandModel?: string;
  brand?: string;
  model?: string;
  attributes?: Record<string, string | number | boolean | null>;
  quantity: number;
  unit: string;
  estimatedUnitPrice: number;
  preferredRetailer: string;
  priority: ShoppingPriority;
  needOrWant: NeedOrWant;
  plannedPurchaseDate?: string;
  productUrl?: string;
  isRecurring: boolean;
  purchased: boolean;
  actualPaidPrice?: number;
  confirmedSavings?: number;
  dataProvider?: string;
  verificationStatus?: VerificationStatus;
  addedBy: string;
  notes?: string;
  createdAt?: string;
}

export interface SavedProductRecord {
  id: string;
  userId: string;
  product: UniversalProduct;
  savedAt: string;
}

export interface SearchHistoryEntry {
  id: string;
  query: string;
  category?: string;
  resultCount: number;
  mode: CatalogDataMode;
  searchedAt: string;
}

export interface AvoidedPurchase {
  id: string;
  userId: string;
  productName: string;
  category: ExpenseCategory;
  estimatedAmount: number;
  reason?: string;
  avoidedAt: string;
  createdAt?: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: 'Emergency' | 'Travel' | 'Education' | 'Home' | 'Tech' | 'Health' | string;
  monthlyContribution: number;
  color: string;
  createdAt?: string;
}

export interface PriceAlert {
  id: string;
  userId: string;
  productName: string;
  targetPrice: number;
  currentBestPrice: number;
  retailer: string;
  createdAt?: string;
}

export interface BudgetDecisionRecord {
  id: string;
  userId: string;
  productTitle: string;
  category?: string;
  price?: number;
  currency: CurrencyCode;
  decisionScore?: number | null;
  verdict: 'BUY NOW' | 'CONSIDER' | 'WAIT' | 'INCOMPLETE';
  rationale: string;
  source: string;
  decidedAt: string;
}

export interface AiStructuredDecision {
  verdict: 'BUY NOW' | 'CONSIDER' | 'WAIT';
  summary: string;
  affordabilityAnalysis: string;
  financialImpact: string;
  alternatives: string[];
  potentialSavingsLabel: string;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  missingInfo: string[];
  dataNotice: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  decision?: AiStructuredDecision;
  referencedProducts?: UniversalProduct[];
  source?: 'gemini-edge' | 'local-engine';
  model?: string;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface DecisionInsight {
  id: string;
  type: 'opportunity' | 'warning' | 'positive' | 'forecast';
  title: string;
  description: string;
  impactAmount?: number;
  actionLabel?: string;
  actionPath?: string;
}

export interface PurchaseScoreFactor {
  label: string;
  score: number | null;
  maxScore: number;
  status: 'good' | 'caution' | 'risk' | 'missing';
  explanation: string;
}

export interface PurchaseDecisionScore {
  isComplete: boolean;
  totalScore: number | null;
  verdict: 'BUY NOW' | 'CONSIDER' | 'WAIT' | 'INCOMPLETE';
  summary: string;
  factors: PurchaseScoreFactor[];
  missingFields: string[];
}
