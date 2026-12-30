import { useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMoney } from '../../lib/format';
import type { CurrencyCode, UniversalProduct } from '../../types';

interface UniversalProductCardProps {
  product: UniversalProduct;
  currency?: CurrencyCode;
  isSaved?: boolean;
  compact?: boolean;
  onOpenDetails?: (product: UniversalProduct) => void;
  onCompare?: (product: UniversalProduct) => void;
  onAddToList?: (product: UniversalProduct) => void;
  onAskAi?: (product: UniversalProduct) => void;
  onToggleSave?: (product: UniversalProduct) => void;
}

/**
 * Clean, professional text-only product card used across SmartSpend AI.
 * Displays category, verification badge, title, brand/model, INR price,
 * marketplace/store, rating, Amazon vs Flipkart comparison when available,
 * clickable store link, and decision actions.
 */
export function UniversalProductCard({
  product,
  currency = 'INR',
  isSaved = false,
  compact = false,
  onOpenDetails,
  onCompare,
  onAddToList,
  onAskAi,
  onToggleSave,
}: UniversalProductCardProps) {
  const displayPrice = product.bestPrice || product.price || 0;
  const displayStore = product.bestRetailer || product.store || product.marketplace;
  const badge =
    product.dataSourceType === 'live'
      ? { label: 'Live Price', cls: 'bg-orange-50 text-[#C2410C] border-orange-200' }
      : product.dataSourceType === 'synced'
        ? { label: 'Synced Catalog', cls: 'bg-orange-50 text-orange-700 border-orange-200' }
        : product.dataSourceType === 'historical'
          ? { label: 'Historical Data', cls: 'bg-orange-50 text-orange-700 border-orange-200' }
          : product.verificationStatus === 'verified'
            ? { label: 'Live Verified', cls: 'bg-orange-50 text-[#C2410C] border-orange-200' }
            : product.verificationStatus === 'manual'
              ? { label: 'User-Verified', cls: 'bg-orange-50 text-orange-700 border-orange-200' }
              : product.isDemoData
                ? { label: 'Demo data', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                : { label: 'Unverified', cls: 'bg-orange-100/60 text-slate-600 border-orange-200/75' };

  const observedLabel = product.priceObservedAt
    ? new Date(product.priceObservedAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  const detailsHref = `/product/${encodeURIComponent(product.id)}`;
  const liveImageUrl = product.image_url ?? product.imageUrl ?? null;
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="ss-card ss-card-hover flex h-full flex-col justify-between gap-3 p-4 sm:p-5">
      <div className="flex min-w-0 gap-3.5">
        {liveImageUrl && !imgFailed && (
          <Link
            to={detailsHref}
            state={{ product }}
            onClick={() => onOpenDetails?.(product)}
            className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-orange-200/75 bg-white p-1 sm:h-24 sm:w-24"
          >
            <img
              src={liveImageUrl}
              alt={product.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain"
            />
          </Link>
        )}
        <div className="min-w-0 flex-1">
        {/* Top Row: Category, Verification Badge & Save */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-orange-100/60 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
              {product.category}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
            >
              {product.verificationStatus === 'verified' && <ShieldCheck className="h-2.5 w-2.5" />}
              {badge.label}
            </span>
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(product)}
              aria-label={isSaved ? 'Remove saved product' : 'Save product'}
              className={`rounded-lg p-1.5 transition ${
                isSaved
                  ? 'bg-orange-50 text-[#E85D04]'
                  : 'text-slate-400 hover:bg-orange-100/60 hover:text-slate-700'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-[#FF7A00]' : ''}`} />
            </button>
          )}
        </div>

        {/* Title & Brand/Model */}
        <Link
          to={detailsHref}
          state={{ product }}
          onClick={() => onOpenDetails?.(product)}
          className="mt-2.5 block font-display text-sm font-bold leading-snug text-[#1F1A17] hover:text-[#E85D04] sm:text-base line-clamp-2"
        >
          {product.title}
        </Link>

        {(product.brand || product.model) && (
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {[product.brand, product.model].filter(Boolean).join(' · ')}
          </p>
        )}

        {/* Key Specs */}
        {!compact && product.specs && product.specs.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {product.specs.slice(0, 3).map((spec) => (
              <span
                key={spec}
                className="rounded-md bg-orange-50/55 px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-orange-200/70"
              >
                {spec}
              </span>
            ))}
          </div>
        )}

        {/* Price & Platform */}
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="font-display text-xl font-extrabold text-[#1F1A17] tabular-nums">
            {displayPrice > 0 ? formatMoney(displayPrice, currency) : 'Price unavailable'}
          </span>
          {product.originalPrice && product.originalPrice > displayPrice && (
            <span className="text-xs text-slate-400 line-through tabular-nums">
              {formatMoney(product.originalPrice, currency)}
            </span>
          )}
          {product.discountPercent && product.discountPercent > 0 && (
            <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-[#C2410C]">
              {product.discountPercent}% off
            </span>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
          {displayStore && (
            <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-800">
              {displayStore}
            </span>
          )}
          {typeof product.rating === 'number' && (
            <span className="inline-flex items-center gap-1">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
              {product.reviewCount ? ` (${product.reviewCount.toLocaleString('en-IN')})` : ''}
            </span>
          )}
          {product.availability && <span>{product.availability}</span>}
          {observedLabel && (
            <span className="text-[11px] text-slate-400">
              Observed {observedLabel}
            </span>
          )}
          {product.isStalePrice && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              May be stale
            </span>
          )}
        </div>

        {/* Amazon India vs Flipkart Comparison Block for Verified Live Offers */}
        {!compact && product.verificationStatus === 'verified' && (() => {
          const amazon = product.offers.find((o) => o.retailer === 'Amazon India');
          const flipkart = product.offers.find((o) => o.retailer === 'Flipkart');
          const otherOffers = product.offers.filter(
            (o) => o.retailer !== 'Amazon India' && o.retailer !== 'Flipkart'
          );
          const hasPair = Boolean(amazon || flipkart);
          if (!hasPair && product.offers.length <= 1) return null;

          return (
            <div className="mt-3 space-y-1.5 rounded-xl border border-orange-200/75 bg-orange-50/55 p-2.5">
              {hasPair && (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {[
                    { label: 'Amazon India', offer: amazon },
                    { label: 'Flipkart', offer: flipkart },
                  ].map(({ label, offer }) => {
                    const isLowest =
                      offer &&
                      product.offers.length >= 2 &&
                      product.potentialSavings > 0 &&
                      offer.price === product.bestPrice;
                    return (
                      <div
                        key={label}
                        className={`rounded-lg border p-2 ${
                          isLowest
                            ? 'border-[#FFB000] bg-orange-50/70'
                            : 'border-orange-200/75 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[#1F1A17]">{label}</span>
                          {isLowest && (
                            <span className="rounded bg-[#FF7A00] px-1 py-0.5 text-[9px] font-bold text-white">
                              Lowest
                            </span>
                          )}
                        </div>
                        {offer ? (
                          <div className="mt-1 flex items-center justify-between gap-1">
                            <span className="font-bold tabular-nums text-[#1F1A17]">
                              {formatMoney(offer.price, currency)}
                            </span>
                            {offer.url && (
                              <a
                                href={offer.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] font-semibold text-[#C2410C] hover:underline"
                              >
                                Buy ↗
                              </a>
                            )}
                          </div>
                        ) : (
                          <p className="mt-1 text-[10px] text-slate-400">Not listed</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {otherOffers.slice(0, 2).map((offer, i) => (
                <div key={`${offer.retailer}-${i}`} className="flex items-center justify-between px-1 text-[11px]">
                  <span className="text-slate-600">{offer.retailer}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums text-[#1F1A17]">
                      {formatMoney(offer.price, currency)}
                    </span>
                    {offer.url && (
                      <a
                        href={offer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-semibold text-[#C2410C] hover:underline"
                      >
                        Visit ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}

              {product.potentialSavings > 0 && (
                <p className="px-1 text-[10px] font-semibold text-[#C2410C]">
                  Potential savings: {formatMoney(product.potentialSavings, currency)} ({product.savingsPercent}%)
                </p>
              )}
            </div>
          );
        })()}

        {/* Demo grouped offers */}
        {!compact && product.verificationStatus !== 'verified' && product.offers.length > 1 && (
          <div className="mt-3 divide-y divide-orange-100 rounded-xl border border-orange-200/75 bg-orange-50/55 px-3 py-1">
            {product.offers.slice(0, 3).map((offer, i) => (
              <div key={`${offer.retailer}-${i}`} className="flex items-center justify-between gap-2 py-1.5 text-[11px]">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className={i === 0 ? 'font-bold text-[#1F1A17]' : 'text-slate-700'}>
                    {offer.retailer}
                  </span>
                  {i === 0 && product.potentialSavings > 0 && (
                    <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-orange-900">
                      Lowest Demo
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className={`font-bold tabular-nums ${i === 0 ? 'text-[#C2410C]' : 'text-slate-800'}`}>
                    {formatMoney(offer.price, currency)}
                  </span>
                  {offer.url && (
                    <a
                      href={offer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-semibold text-[#C2410C] hover:underline"
                    >
                      Check ↗
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Actions */}
      {!compact && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-orange-100 pt-3">
          {onAddToList && (
            <button
              type="button"
              onClick={() => onAddToList(product)}
              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-3 py-1.5 text-[11px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] transition hover:brightness-105"
            >
              <Plus className="h-3 w-3" />
              Add to List
            </button>
          )}
          {onCompare ? (
            <button
              type="button"
              onClick={() => onCompare(product)}
              className="inline-flex items-center gap-1 rounded-lg border border-orange-200/75 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-orange-50/55"
            >
              <Scale className="h-3 w-3" />
              Compare
            </button>
          ) : (
            <Link
              to={`/compare?q=${encodeURIComponent(product.title.split(' ').slice(0, 3).join(' '))}`}
              className="inline-flex items-center gap-1 rounded-lg border border-orange-200/75 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-orange-50/55"
            >
              <Scale className="h-3 w-3" />
              Compare
            </Link>
          )}
          {onAskAi && (
            <button
              type="button"
              onClick={() => onAskAi(product)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1F1A17] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#3B1C08]"
            >
              <Sparkles className="h-3 w-3 text-[#FFB000]" />
              Ask AI
            </button>
          )}
          {product.productUrl && (
            <a
              href={product.productUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-orange-200/75 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#FFB000] hover:text-[#E85D04]"
            >
              View Store
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
    </article>
  );
}
