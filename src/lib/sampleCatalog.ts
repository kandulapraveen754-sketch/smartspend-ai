import rawProducts from './sampleProductsData.json';
import type { UniversalProduct } from '../types';

interface RawSampleRecord {
  id: string;
  title: string;
  brand: string;
  model?: string;
  category: string;
  description: string;
  image_url: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  availability: string;
}

/**
 * 120 sample products across all 20 SmartSpend AI categories (6 per category).
 * Product photos were HTTP-200 verified at build time from real public Google Shopping
 * image thumbnails. Prices, discounts, ratings, and review counts are strictly
 * marked as SAMPLE / ILLUSTRATIVE data and must NEVER be presented as live marketplace prices.
 */
export const SAMPLE_EXPLORE_CATALOG: UniversalProduct[] = (rawProducts as RawSampleRecord[]).map(
  (item): UniversalProduct => ({
    id: item.id,
    title: item.title,
    name: item.title,
    brand: item.brand,
    model: item.model || undefined,
    category: item.category,
    description: item.description,
    image_url: item.image_url,
    imageUrl: item.image_url,
    images: [item.image_url],
    specs: [
      item.availability,
      ...(item.model ? [item.model] : []),
      `${item.discountPercent}% illustrative off`,
    ],
    currency: 'INR',
    price: item.price,
    originalPrice: item.originalPrice,
    discountPercent: item.discountPercent,
    store: 'Illustrative Estimate',
    marketplace: 'Sample Catalogue',
    rating: item.rating,
    reviewCount: item.reviewCount,
    availability: item.availability,
    inStock: item.availability !== 'Out of Stock',
    dataProvider: 'SmartSpend Sample Catalogue',
    verificationStatus: 'demo',
    isDemoData: true,
    dataSourceType: 'demo',
    dataSourceLabel: 'Sample product · Illustrative price only (NOT live marketplace price)',
    lastUpdatedAt: '2026-12-30T00:00:00.000Z',
    offers: [
      {
        retailer: 'Illustrative Estimate (Low)',
        marketplace: 'Sample Catalogue',
        price: item.price,
        originalPrice: item.originalPrice,
        currency: 'INR',
        discountPercent: item.discountPercent,
        inStock: item.availability !== 'Out of Stock',
        availabilityText: item.availability,
        rating: item.rating,
        reviewCount: item.reviewCount,
        providerId: 'sample-catalog',
        verificationStatus: 'demo',
        isVerified: false,
        isDemoData: true,
      },
      {
        retailer: 'Illustrative Estimate (High)',
        marketplace: 'Sample Catalogue',
        price: item.originalPrice,
        currency: 'INR',
        inStock: item.availability !== 'Out of Stock',
        availabilityText: 'Sample reference MRP',
        providerId: 'sample-catalog',
        verificationStatus: 'demo',
        isVerified: false,
        isDemoData: true,
      },
    ],
    bestPrice: item.price,
    highestPrice: item.originalPrice,
    potentialSavings: Math.max(0, item.originalPrice - item.price),
    savingsPercent: item.discountPercent,
    bestRetailer: 'Illustrative Estimate',
  })
);

export const SAMPLE_CATEGORY_COUNTS: Record<string, number> = SAMPLE_EXPLORE_CATALOG.reduce(
  (acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  },
  {} as Record<string, number>
);
