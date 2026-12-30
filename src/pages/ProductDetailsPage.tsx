import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Gauge,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { DecisionScoreModal } from '../components/ui/DecisionScoreModal';
import { UniversalProductCard } from '../components/ui/UniversalProductCard';
import { useAppData } from '../context/AppDataContext';
import { DEMO_PRODUCT_CATALOG } from '../lib/demoData';
import { SAMPLE_EXPLORE_CATALOG } from '../lib/sampleCatalog';
import { formatMoney } from '../lib/format';
import { buildSpendingSnapshot, calculatePurchaseDecisionScore } from '../lib/intelligence';
import type { UniversalProduct } from '../types';

export function ProductDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    household,
    currency,
    budgets,
    expenses,
    shoppingItems,
    avoidedPurchases,
    savingsGoals,
    selectedMonth,
    savedProducts,
    recentlyViewed,
    addShoppingItem,
    toggleSaveProduct,
    recordRecentlyViewed,
  } = useAppData();

  const product: UniversalProduct | undefined = useMemo(() => {
    const fromState = (location.state as { product?: UniversalProduct } | null)?.product;
    if (fromState && fromState.id === id) return fromState;
    const fromRecent = recentlyViewed.find((p) => p.id === id);
    if (fromRecent) return fromRecent;
    const fromSaved = savedProducts.find((s) => s.product.id === id)?.product;
    if (fromSaved) return fromSaved;
    return (
      SAMPLE_EXPLORE_CATALOG.find((p) => p.id === id) ??
      DEMO_PRODUCT_CATALOG.find((p) => p.id === id)
    );
  }, [id, location.state, recentlyViewed, savedProducts]);

  const [scoreOpen, setScoreOpen] = useState(false);

  useEffect(() => {
    if (product) recordRecentlyViewed(product);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  const snapshot = useMemo(
    () =>
      buildSpendingSnapshot(
        selectedMonth,
        budgets,
        expenses,
        shoppingItems,
        household.monthlyIncome,
        avoidedPurchases
      ),
    [selectedMonth, budgets, expenses, shoppingItems, household.monthlyIncome, avoidedPurchases]
  );

  if (!product) {
    return (
      <div className="ss-card p-10 text-center">
        <h2 className="font-display text-lg font-bold text-[#1F1A17]">Product not found</h2>
        <p className="mt-1 text-sm text-slate-500">
          This product may have come from a previous search. Search again to reload it.
        </p>
        <Link
          to="/search"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Universal Search
        </Link>
      </div>
    );
  }

  const isSaved = savedProducts.some((s) => s.product.id === product.id);
  const price = product.bestPrice || product.price || 0;
  const score = calculatePurchaseDecisionScore({
    price: price > 0 ? price : null,
    monthlyIncome: snapshot.monthlyIncome || null,
    remainingBudget: snapshot.nonSavingsBudget > 0 ? snapshot.remainingSafeSpend : null,
    needOrWant: product.category === 'Groceries' || product.category === 'Medicines' ? 'Need' : 'Want',
    priority: 'Planned',
    hasVerifiedPriceComparison: product.verificationStatus === 'verified',
    priceSavingsPct: product.savingsPercent,
  });

  const alternatives = DEMO_PRODUCT_CATALOG.filter(
    (p) => p.id !== product.id && p.category === product.category
  );

  const handleAddToList = async () => {
    await addShoppingItem({
      name: product.title,
      category: product.category,
      brand: product.brand,
      model: product.model,
      brandModel: [product.brand, product.model].filter(Boolean).join(' · ') || undefined,
      quantity: 1,
      unit: 'unit',
      estimatedUnitPrice: price,
      preferredRetailer: product.bestRetailer || product.store || 'Compare Stores',
      priority: 'Planned',
      needOrWant: 'Want',
      productUrl: product.productUrl,
      dataProvider: product.dataProvider,
      verificationStatus: product.verificationStatus,
      isRecurring: false,
      purchased: false,
      addedBy: household.familyMembers[0] || 'Family',
    });
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1F1A17]"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {/* Clean Text-First Product Details Card */}
      <div className="ss-card p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-orange-100/60 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {product.category}
            </span>
            {product.verificationStatus === 'verified' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-[#C2410C]">
                <ShieldCheck className="h-3.5 w-3.5" /> Live Verified
              </span>
            ) : (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                {product.isDemoData ? 'Demo data · Live prices unavailable' : 'Unverified'}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium text-slate-400">{product.dataSourceLabel}</span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold leading-tight text-[#1F1A17] sm:text-3xl">
          {product.title}
        </h1>
        {(product.image_url ?? product.imageUrl) && (
          <div className="mt-4 max-w-sm overflow-hidden rounded-2xl border border-orange-200/75 bg-white">
            <img
              src={(product.image_url ?? product.imageUrl) || ''}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="h-64 w-full object-contain p-3"
            />
          </div>
        )}
        {(product.brand || product.model) && (
          <p className="mt-1 text-sm text-slate-500">
            {[product.brand, product.model].filter(Boolean).join(' · ')}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-baseline gap-3">
          <span className="font-display text-3xl font-extrabold text-[#1F1A17] tabular-nums">
            {price > 0 ? formatMoney(price, currency) : 'Price unavailable'}
          </span>
          {product.originalPrice && product.originalPrice > price && (
            <span className="text-sm text-slate-400 line-through tabular-nums">
              {formatMoney(product.originalPrice, currency)}
            </span>
          )}
          {(product.bestRetailer || product.store) && (
            <span className="rounded-lg bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
              {product.bestRetailer || product.store}
            </span>
          )}
          {typeof product.rating === 'number' && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
              {product.reviewCount ? ` (${product.reviewCount.toLocaleString('en-IN')})` : ''}
            </span>
          )}
        </div>

        {product.description && (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">{product.description}</p>
        )}

        {product.disclaimer && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {product.disclaimer}
          </p>
        )}

        {product.specs.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              Specifications
            </p>
            <div className="flex flex-wrap gap-2">
              {product.specs.map((spec) => (
                <span
                  key={spec}
                  className="rounded-lg bg-orange-100/60 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>
        )}

        {product.variants && product.variants.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              Variants
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <span
                  key={v.id}
                  className="rounded-xl border border-orange-200/75 bg-orange-50/55 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  {v.label}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2.5 border-t border-orange-100 pt-5">
          <button
            type="button"
            onClick={() => void handleAddToList()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105"
          >
            <Plus className="h-4 w-4" /> Add to Shopping List
          </button>
          <button
            type="button"
            onClick={() => setScoreOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1A17] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B1C08]"
          >
            <Gauge className="h-4 w-4 text-[#FFB000]" />
            {score.isComplete ? `Score ${score.totalScore}/100` : 'Score Purchase'}
          </button>
          <button
            type="button"
            onClick={() => toggleSaveProduct(product)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
              isSaved ? 'border-[#FFB000] bg-orange-50 text-[#C2410C]' : 'border-orange-200/75 text-slate-700 hover:bg-orange-50/55'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-[#FF7A00]' : ''}`} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() =>
              navigate(`/assistant?q=${encodeURIComponent(`Should my family buy ${product.title} at ${formatMoney(price, currency)}?`)}`)
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200/75 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-orange-50/55"
          >
            <Sparkles className="h-4 w-4 text-[#E85D04]" /> Ask AI
          </button>
          {product.productUrl && (
            <a
              href={product.productUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200/75 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-[#FFB000] hover:text-[#E85D04]"
            >
              <ExternalLink className="h-4 w-4" /> Store Link
            </a>
          )}
        </div>
      </div>

      {/* Multi-Platform Price Comparison Table */}
      <section className="ss-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#1F1A17]">
              Multi-Platform Offers
            </h2>
            <p className="text-xs text-slate-500">
              {product.potentialSavings > 0
                ? `Spread: ${formatMoney(product.potentialSavings, currency)} (${product.savingsPercent}%) across listed offers`
                : 'Single verified/available offer returned'}
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-400">
            Provider: {product.dataProvider}
          </span>
        </div>

        <div className="divide-y divide-orange-100">
          {(product.offers.length ? product.offers : []).map((offer, i) => (
            <div key={`${offer.retailer}-${i}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#1F1A17]">{offer.retailer}</span>
                  {offer.badge && (
                    <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#C2410C]">
                      {offer.badge}
                    </span>
                  )}
                  <span className="rounded-full bg-orange-100/60 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    {offer.isDemoData ? 'Demo' : offer.isVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {[offer.seller, offer.deliveryInfo, offer.warranty].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-lg font-bold text-[#1F1A17] tabular-nums">
                  {formatMoney(offer.price, currency)}
                </span>
                {offer.url && (
                  <a
                    href={offer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-orange-200/75 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#FFB000] hover:text-[#E85D04]"
                  >
                    Open ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Budget Affordability Snapshot */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="ss-card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Decision Verdict</p>
          <p className="mt-1 font-display text-xl font-bold text-[#1F1A17]">
            {score.verdict} {score.isComplete ? `(${score.totalScore}/100)` : ''}
          </p>
        </div>
        <div className="ss-card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Income Share</p>
          <p className="mt-1 font-display text-xl font-bold text-[#1F1A17] tabular-nums">
            {snapshot.monthlyIncome > 0 ? `${Math.round((price / snapshot.monthlyIncome) * 100)}%` : 'N/A'}
          </p>
        </div>
        <div className="ss-card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Active Goals</p>
          <p className="mt-1 font-display text-xl font-bold text-[#C2410C]">
            {savingsGoals.length} protected
          </p>
        </div>
      </section>

      {/* Similar / Alternative Products */}
      {alternatives.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-base font-bold text-[#1F1A17]">
            Similar &amp; Alternative Products
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {alternatives.map((alt) => (
              <UniversalProductCard
                key={alt.id}
                product={alt}
                currency={currency}
                onOpenDetails={recordRecentlyViewed}
              />
            ))}
          </div>
        </section>
      )}

      <DecisionScoreModal
        open={scoreOpen}
        onClose={() => setScoreOpen(false)}
        initialName={product.title}
        initialPrice={price}
        initialSavingsPct={product.savingsPercent}
        initialVerified={product.verificationStatus === 'verified'}
      />
    </div>
  );
}
