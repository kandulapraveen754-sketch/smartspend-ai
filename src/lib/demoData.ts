import type {
  AiConversation,
  AvoidedPurchase,
  BudgetAllocation,
  CatalogProduct,
  ChatMessage,
  Expense,
  PriceAlert,
  Profile,
  SavingsGoal,
  ShoppingItem,
} from '../types';
import { buildStoreSearchUrl, currentMonthKey, shiftMonthKey } from './format';

export const DEMO_USER_ID = 'demo-family-user';

export const DEMO_PROFILE: Profile = {
  id: DEMO_USER_ID,
  fullName: 'Ananya Sharma',
  email: 'ananya.demo@smartspend.ai',
  householdName: 'Sharma Family (Bengaluru)',
  householdSize: 4,
  monthlyIncome: 145000,
  currency: 'INR',
  roleLabel: 'Family Admin',
  familyMembers: ['Ananya', 'Rohan', 'Maya', 'Aarav'],
};

function makeDate(monthKey: string, day: number): string {
  const safeDay = String(Math.min(day, 28)).padStart(2, '0');
  return `${monthKey}-${safeDay}`;
}

function demoOffer(
  retailer: string,
  price: number,
  query: string,
  opts: {
    originalPrice?: number;
    discountLabel?: string;
    deliveryInfo: string;
    warranty?: string;
    seller?: string;
    badge?: string;
    inStock?: boolean;
  }
) {
  return {
    retailer,
    price,
    originalPrice: opts.originalPrice,
    discountLabel: opts.discountLabel,
    inStock: opts.inStock ?? true,
    deliveryInfo: opts.deliveryInfo,
    warranty: opts.warranty,
    seller: opts.seller ?? 'Sample Seller (Demo)',
    badge: opts.badge,
    url: buildStoreSearchUrl(retailer, query),
    providerId: 'demo-universal-adapter',
    verificationStatus: 'demo' as const,
    isVerified: false,
    isDemoData: true,
  };
}

function buildProduct(
  raw: Omit<
    CatalogProduct,
    | 'title'
    | 'currency'
    | 'dataProvider'
    | 'verificationStatus'
    | 'bestPrice'
    | 'highestPrice'
    | 'potentialSavings'
    | 'savingsPercent'
    | 'bestRetailer'
    | 'isDemoData'
    | 'dataSourceLabel'
  >
): CatalogProduct {
  const sorted = [...raw.offers].sort((a, b) => a.price - b.price);
  const best = sorted[0];
  const high = sorted[sorted.length - 1];
  const potentialSavings = Math.max(0, high.price - best.price);
  const savingsPercent = high.price > 0 ? Math.round((potentialSavings / high.price) * 100) : 0;

  return {
    ...raw,
    title: raw.name,
    currency: 'INR',
    price: best.price,
    store: best.retailer,
    marketplace: best.retailer,
    inStock: true,
    availability: 'Demo sample',
    dataProvider: 'DemoCatalogProvider',
    verificationStatus: 'demo',
    lastUpdatedAt: new Date().toISOString(),
    offers: sorted,
    bestPrice: best.price,
    highestPrice: high.price,
    potentialSavings,
    savingsPercent,
    bestRetailer: best.retailer,
    isDemoData: true,
    dataSourceLabel: 'Demo data · Live prices unavailable',
  };
}

export const DEMO_PRODUCT_CATALOG: CatalogProduct[] = [
  buildProduct({
    id: 'prod-acer-nitro',
    name: 'Acer Nitro V 15 Gaming & Work Laptop',
    brand: 'Acer',
    model: 'ANV15-51 (i5 13th Gen / RTX 4050 / 16GB / 512GB)',
    category: 'Laptops',
    expenseCategory: 'Electronics',
    unitSize: '15.6" FHD 144Hz',
    imageAccent: 'from-slate-900 to-emerald-700',
    description: 'Balanced performance laptop for engineering studies, coding, editing, and family productivity under ₹80,000.',
    specs: ['Intel Core i5-13420H', '16GB DDR5 RAM', '512GB NVMe SSD', 'RTX 4050 6GB', '144Hz IPS Display'],
    priceTrend: 'down',
    recommendation: 'Demo sample shows ₹4,500 lower at Flipkart vs Croma. Verify live bank offers and sale dates before buying.',
    offers: [
      demoOffer('Flipkart', 72990, 'Acer Nitro V 15 RTX 4050 16GB', { originalPrice: 89990, discountLabel: 'Sample sale price', deliveryInfo: 'Sample: 2-4 days', warranty: '1 Yr Manufacturer (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Amazon India', 74490, 'Acer Nitro V 15 RTX 4050 16GB', { originalPrice: 89990, discountLabel: 'Sample listing', deliveryInfo: 'Sample: 2 days Prime', warranty: '1 Yr Manufacturer (Demo)' }),
      demoOffer('Reliance Digital', 75990, 'Acer Nitro V 15 RTX 4050 16GB', { originalPrice: 89990, deliveryInfo: 'Sample: Store pickup / 3 days', warranty: '1 Yr + Store Support (Demo)' }),
      demoOffer('Croma', 77490, 'Acer Nitro V 15 RTX 4050 16GB', { originalPrice: 89990, deliveryInfo: 'Sample: Next-day city', warranty: '1 Yr Manufacturer (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-iphone-17',
    name: 'Apple iPhone 17 (256 GB)',
    brand: 'Apple',
    model: 'iPhone 17 · 256GB (Sample Entry)',
    category: 'Mobiles',
    expenseCategory: 'Electronics',
    unitSize: '6.3" OLED · 256GB',
    imageAccent: 'from-slate-800 to-blue-900',
    description: 'Flagship smartphone example for family budget affordability checks and upgrade-vs-wait comparisons.',
    specs: ['256GB Storage', 'Dual Camera System', '5G Ready', 'USB-C Fast Charge', '1 Yr Apple Warranty'],
    disclaimer: 'Demo pricing only — verify official Apple India / authorized retailer prices before purchasing.',
    priceTrend: 'stable',
    recommendation: 'High-ticket purchase: run the Decision Score against your monthly income and emergency fund before buying.',
    offers: [
      demoOffer('Amazon India', 79900, 'Apple iPhone 17 256GB', { deliveryInfo: 'Sample: 1-2 days', warranty: '1 Yr Official (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 80900, 'Apple iPhone 17 256GB', { deliveryInfo: 'Sample: 2-3 days', warranty: '1 Yr Official (Demo)' }),
      demoOffer('Croma', 81900, 'Apple iPhone 17 256GB', { deliveryInfo: 'Sample: Same-day pickup', warranty: '1 Yr Official (Demo)' }),
      demoOffer('Reliance Digital', 82400, 'Apple iPhone 17 256GB', { deliveryInfo: 'Sample: Store pickup', warranty: '1 Yr Official (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-samsung-tv',
    name: 'Samsung 55" Crystal 4K UHD Smart TV',
    brand: 'Samsung',
    model: 'UA55CUE60AKLXL (55-inch)',
    category: 'Electronics',
    expenseCategory: 'Electronics',
    unitSize: '55" 4K LED',
    imageAccent: 'from-blue-950 to-slate-800',
    description: 'Living room 4K smart TV with HDR support, voice remote, and built-in streaming apps.',
    specs: ['55" 4K UHD (3840×2160)', 'Crystal Processor 4K', '3× HDMI · 1× USB', '20W Dolby Audio'],
    priceTrend: 'down',
    recommendation: 'Compare installation fees & extended warranty terms across Croma and Amazon India.',
    offers: [
      demoOffer('Flipkart', 41990, 'Samsung 55 inch Crystal 4K TV', { originalPrice: 64900, deliveryInfo: 'Sample: 3-5 days + Install', warranty: '1 Yr Panel (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Amazon India', 42990, 'Samsung 55 inch Crystal 4K TV', { originalPrice: 64900, deliveryInfo: 'Sample: 3-4 days', warranty: '1 Yr Panel (Demo)' }),
      demoOffer('Reliance Digital', 44490, 'Samsung 55 inch Crystal 4K TV', { originalPrice: 64900, deliveryInfo: 'Sample: Local delivery', warranty: '1 Yr Comprehensive (Demo)' }),
      demoOffer('Croma', 45290, 'Samsung 55 inch Crystal 4K TV', { originalPrice: 64900, deliveryInfo: 'Sample: 2-3 days', warranty: '1 Yr Comprehensive (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-sony-headphones',
    name: 'Sony WH-CH720N Wireless ANC Headphones',
    brand: 'Sony',
    model: 'WH-CH720N',
    category: 'Headphones',
    expenseCategory: 'Electronics',
    unitSize: 'Over-Ear · 35h Battery',
    imageAccent: 'from-slate-700 to-teal-700',
    description: 'Lightweight active noise cancelling headphones for study, calls, and daily commutes.',
    specs: ['Active Noise Cancellation', '35 hr Battery', 'Multipoint Bluetooth', '192g Lightweight'],
    priceTrend: 'stable',
    recommendation: 'Strong value mid-range ANC option compared to ₹25,000+ flagship models.',
    offers: [
      demoOffer('Amazon India', 8490, 'Sony WH-CH720N', { originalPrice: 14990, deliveryInfo: 'Sample: 1-2 days', warranty: '1 Yr Sony India (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Croma', 8990, 'Sony WH-CH720N', { originalPrice: 14990, deliveryInfo: 'Sample: Store pickup', warranty: '1 Yr Sony India (Demo)' }),
      demoOffer('Flipkart', 9190, 'Sony WH-CH720N', { originalPrice: 14990, deliveryInfo: 'Sample: 2-3 days', warranty: '1 Yr Sony India (Demo)' }),
      demoOffer('Reliance Digital', 9490, 'Sony WH-CH720N', { originalPrice: 14990, deliveryInfo: 'Sample: 3 days', warranty: '1 Yr Sony India (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-lg-fridge',
    name: 'LG 242L 3-Star Frost-Free Double Door Refrigerator',
    brand: 'LG',
    model: 'GL-I292RPZX',
    category: 'Home Appliances',
    expenseCategory: 'Household',
    unitSize: '242 Liters · 3 Star',
    imageAccent: 'from-emerald-800 to-slate-900',
    description: 'Energy-efficient Smart Inverter refrigerator sized for a family of 3–4.',
    specs: ['242L Capacity', 'Smart Inverter Compressor', '3-Star BEE Rating', 'Convertible Freezer'],
    priceTrend: 'stable',
    recommendation: 'Check exchange value for old fridge + 10-year compressor warranty before ordering.',
    offers: [
      demoOffer('Amazon India', 24990, 'LG 242L Frost Free Refrigerator', { deliveryInfo: 'Sample: 4-6 days', warranty: '1 Yr Product / 10 Yr Compressor (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Reliance Digital', 25490, 'LG 242L Frost Free Refrigerator', { deliveryInfo: 'Sample: 3-5 days', warranty: '1 Yr Product (Demo)' }),
      demoOffer('Croma', 26290, 'LG 242L Frost Free Refrigerator', { deliveryInfo: 'Sample: Next-day city', warranty: '1 Yr Product (Demo)' }),
      demoOffer('Flipkart', 26490, 'LG 242L Frost Free Refrigerator', { deliveryInfo: 'Sample: 4-6 days', warranty: '1 Yr Product (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-running-shoes',
    name: 'Nike Revolution 7 Running Shoes',
    brand: 'Nike',
    model: 'Revolution 7 Road Running',
    category: 'Footwear',
    expenseCategory: 'Fashion',
    unitSize: 'Men / Women Sizes UK 6–11',
    imageAccent: 'from-pink-700 to-slate-900',
    description: 'Cushioned everyday walking and jogging shoes with breathable mesh upper.',
    specs: ['Soft Foam Midsole', 'Breathable Mesh', 'Rubber Traction Outsole', 'Lightweight Daily Fit'],
    priceTrend: 'down',
    recommendation: 'Check size availability and free return window across Myntra and Flipkart.',
    offers: [
      demoOffer('Myntra', 2895, 'Nike Revolution 7', { originalPrice: 3695, deliveryInfo: 'Sample: 3-5 days · Easy Return', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 3099, 'Nike Revolution 7', { originalPrice: 3695, deliveryInfo: 'Sample: 2-4 days' }),
      demoOffer('Amazon India', 3299, 'Nike Revolution 7', { originalPrice: 3695, deliveryInfo: 'Sample: 2-3 days' }),
    ],
  }),
  buildProduct({
    id: 'prod-fashion-kurta',
    name: 'Cotton Handloom Festive Kurta Set',
    brand: 'FabWeave',
    model: 'Classic Straight Fit · Pure Cotton',
    category: 'Fashion',
    expenseCategory: 'Fashion',
    unitSize: 'Sizes S–XXL',
    imageAccent: 'from-fuchsia-700 to-slate-900',
    description: 'Breathable pure cotton family festive wear designed for comfort and repeat use.',
    specs: ['100% Cotton', 'Machine Wash Cold', 'Breathable Weave', '2-Piece Set'],
    priceTrend: 'stable',
    recommendation: 'Evaluate cost-per-wear — reusable festive cotton beats single-event outfits.',
    offers: [
      demoOffer('Myntra', 1649, 'cotton kurta set', { deliveryInfo: 'Sample: 3-4 days', badge: 'Lowest Demo Price' }),
      demoOffer('Amazon India', 1799, 'cotton kurta set', { deliveryInfo: 'Sample: 2-3 days' }),
      demoOffer('Flipkart', 1849, 'cotton kurta set', { deliveryInfo: 'Sample: 3-5 days' }),
    ],
  }),
  buildProduct({
    id: 'prod-basmati-rice',
    name: 'Aged Basmati Rice (Family Pack)',
    brand: 'India Gate Classic',
    model: 'Classic Long Grain · 5kg',
    category: 'Groceries',
    expenseCategory: 'Groceries',
    unitSize: '5 kg Bag',
    imageAccent: 'from-emerald-600 to-teal-700',
    description: 'Aromatic long-grain aged basmati rice for everyday family meals.',
    specs: ['5 kg Sealed Bag', 'Aged Extra Long Grain', 'Low Broken Ratio', 'Shelf Life: 24 mo'],
    priceTrend: 'up',
    recommendation: 'Compare per-kg price; bulk 5kg bags typically beat 1kg packs by 15–22%.',
    offers: [
      demoOffer('BigBasket', 645, 'India Gate Basmati Rice 5kg', { deliveryInfo: 'Sample: Same-day slot', badge: 'Lowest Demo Price' }),
      demoOffer('Amazon India', 679, 'India Gate Basmati Rice 5kg', { deliveryInfo: 'Sample: Next day Fresh' }),
      demoOffer('Flipkart', 695, 'India Gate Basmati Rice 5kg', { deliveryInfo: 'Sample: 1-2 days' }),
    ],
  }),
  buildProduct({
    id: 'prod-mixer',
    name: 'Philips HL7756 Mixer Grinder (750W)',
    brand: 'Philips',
    model: 'HL7756/00 · 3 Stainless Jars',
    category: 'Kitchen',
    expenseCategory: 'Household',
    unitSize: '750W · 3 Jars',
    imageAccent: 'from-teal-700 to-slate-900',
    description: 'Heavy-duty Indian kitchen mixer grinder for chutneys, batters, and spices.',
    specs: ['750W Turbo Motor', '3 SS Jars (1.5L / 1L / 0.3L)', 'Auto Cut-off Protection', '2 Yr Warranty'],
    priceTrend: 'stable',
    recommendation: 'Durable multi-year appliance; verify authorized service center coverage in your city.',
    offers: [
      demoOffer('Amazon India', 3499, 'Philips HL7756 750W', { deliveryInfo: 'Sample: 2 days', warranty: '2 Yr Motor & Product (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 3649, 'Philips HL7756 750W', { deliveryInfo: 'Sample: 2-3 days', warranty: '2 Yr Product (Demo)' }),
      demoOffer('Croma', 3899, 'Philips HL7756 750W', { deliveryInfo: 'Sample: Pickup today', warranty: '2 Yr Product (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-ergo-chair',
    name: 'Ergonomic High-Back Mesh Office Chair',
    brand: 'GreenSoul / StudyCraft',
    model: 'Mesh Lumbar Pro',
    category: 'Furniture',
    expenseCategory: 'Household',
    unitSize: 'Adjustable Lumbar & Headrest',
    imageAccent: 'from-amber-800 to-slate-900',
    description: 'Breathable study and WFH chair supporting long hours for professionals and students.',
    specs: ['Breathable Korean Mesh', 'Adjustable Lumbar Support', '3D Armrests', '120kg Capacity'],
    priceTrend: 'down',
    recommendation: 'Strong health-ROI upgrade if working or studying 6+ hours daily.',
    offers: [
      demoOffer('Amazon India', 7990, 'ergonomic mesh office chair', { deliveryInfo: 'Sample: 4-6 days', warranty: '3 Yr Frame (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('IKEA India', 9990, 'ergonomic mesh office chair', { deliveryInfo: 'Sample: City delivery', warranty: '3 Yr Limited (Demo)' }),
      demoOffer('Flipkart', 8490, 'ergonomic mesh office chair', { deliveryInfo: 'Sample: 5-7 days', warranty: '2 Yr Frame (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-skincare',
    name: 'SPF 50 PA++++ Sunscreen Gel (50g)',
    brand: 'DermaCare',
    model: 'Matte Finish UV Gel',
    category: 'Beauty',
    expenseCategory: 'Health',
    unitSize: '50 g Tube',
    imageAccent: 'from-rose-500 to-pink-700',
    description: 'Daily broad-spectrum UV protection suitable for humid Indian climates.',
    specs: ['SPF 50 PA++++', 'Non-Sticky Gel', 'No White Cast', 'Fragrance-Free'],
    priceTrend: 'stable',
    recommendation: 'Check ingredient label and batch expiry date on authorized seller listings.',
    offers: [
      demoOffer('Amazon India', 449, 'SPF 50 sunscreen gel 50g', { deliveryInfo: 'Sample: 1-2 days', badge: 'Lowest Demo Price' }),
      demoOffer('Myntra', 469, 'SPF 50 sunscreen gel 50g', { deliveryInfo: 'Sample: 3 days' }),
      demoOffer('Tata 1mg', 485, 'SPF 50 sunscreen gel 50g', { deliveryInfo: 'Sample: 1-2 days' }),
    ],
  }),
  buildProduct({
    id: 'prod-medicine-info',
    name: 'Vitamin D3 + Calcium Tablets (Strip of 15)',
    brand: 'Generic / OTC Reference',
    model: 'General Price Info Only',
    category: 'Medicines',
    expenseCategory: 'Health',
    unitSize: '15 Tablets (Reference)',
    imageAccent: 'from-rose-700 to-slate-900',
    description: 'General price comparison reference only. Not medical advice or a prescription recommendation.',
    specs: ['General Price Info Only', 'Compare Branded vs Generic', 'Check Expiry & Mfg Date', 'Consult Doctor/Pharmacist'],
    disclaimer: 'General price information only. Always consult a licensed doctor or pharmacist before purchasing or taking any medicine.',
    priceTrend: 'stable',
    recommendation: 'Ask your pharmacist if a CDSCO-approved generic equivalent is appropriate to lower recurring costs.',
    offers: [
      demoOffer('Tata 1mg', 185, 'Vitamin D3 calcium tablets', { deliveryInfo: 'Sample: Local pharmacy', badge: 'Info Reference' }),
      demoOffer('Amazon India', 210, 'Vitamin D3 calcium tablets', { deliveryInfo: 'Sample: Partner pharmacy' }),
    ],
  }),
  buildProduct({
    id: 'prod-book',
    name: 'The Psychology of Money (Paperback)',
    brand: 'Morgan Housel',
    model: 'Jaico Publishing · English',
    category: 'Books',
    expenseCategory: 'Education',
    unitSize: 'Paperback · 252 Pages',
    imageAccent: 'from-blue-700 to-indigo-900',
    description: 'Accessible personal finance classic recommended for students, parents, and young earners.',
    specs: ['Paperback Edition', '252 Pages', 'Personal Finance', 'English'],
    priceTrend: 'down',
    recommendation: 'Verify authentic publisher listing or borrow from a library if reading once.',
    offers: [
      demoOffer('Amazon India', 289, 'The Psychology of Money paperback', { deliveryInfo: 'Sample: 1-2 days', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 309, 'The Psychology of Money paperback', { deliveryInfo: 'Sample: 2-3 days' }),
    ],
  }),
  buildProduct({
    id: 'prod-stationery',
    name: 'Classmate A4 Unruled/Ruled Notebooks (Pack of 6)',
    brand: 'Classmate',
    model: '300 Pages Spiral Bundle',
    category: 'Stationery',
    expenseCategory: 'Education',
    unitSize: '6 Notebooks',
    imageAccent: 'from-sky-600 to-blue-800',
    description: 'Acid-free bright pages for school, college, and exam prep.',
    specs: ['Pack of 6', '300 Pages Each', 'Spiral Binding', 'Eco-Friendly Paper'],
    priceTrend: 'stable',
    recommendation: 'Buying term bundles cuts per-notebook cost vs single retail picks.',
    offers: [
      demoOffer('Amazon India', 640, 'Classmate 300 pages spiral pack of 6', { deliveryInfo: 'Sample: 2 days', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 669, 'Classmate 300 pages spiral pack of 6', { deliveryInfo: 'Sample: 2-4 days' }),
      demoOffer('BigBasket', 690, 'Classmate notebook pack', { deliveryInfo: 'Sample: Same-day' }),
    ],
  }),
  buildProduct({
    id: 'prod-baby-stroller',
    name: 'Foldable Lightweight Baby Stroller',
    brand: 'LuvLap',
    model: 'Comfy Ride · 0–3 Years',
    category: 'Baby Products',
    expenseCategory: 'Household',
    unitSize: '5-Point Harness',
    imageAccent: 'from-orange-500 to-amber-700',
    description: 'One-hand foldable travel stroller with sun canopy and storage basket.',
    specs: ['5-Point Safety Harness', 'Reversible Handle', 'Up to 15 kg', 'Washable Cushion'],
    priceTrend: 'stable',
    recommendation: 'Check safety certification and warranty; compare FirstCry seasonal sales.',
    offers: [
      demoOffer('FirstCry', 4899, 'LuvLap baby stroller', { deliveryInfo: 'Sample: 3-5 days', warranty: '6 Mo Brand (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Amazon India', 5199, 'LuvLap baby stroller', { deliveryInfo: 'Sample: 3-4 days', warranty: '6 Mo Brand (Demo)' }),
      demoOffer('Flipkart', 5399, 'LuvLap baby stroller', { deliveryInfo: 'Sample: 4-5 days', warranty: '6 Mo Brand (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-lego-toy',
    name: 'STEM Magnetic Building Blocks Set (100 pcs)',
    brand: 'PlaySpark',
    model: 'Creative Kids Kit',
    category: 'Toys',
    expenseCategory: 'Entertainment',
    unitSize: '100 Pieces',
    imageAccent: 'from-orange-600 to-rose-700',
    description: 'BIS-certified open-ended STEM building set for creative family play.',
    specs: ['100 Magnetic Tiles', 'BPA-Free ABS Plastic', 'Ages 3+', 'Storage Bag Included'],
    priceTrend: 'stable',
    recommendation: 'Reusable educational toys offer better long-term value than battery novelties.',
    offers: [
      demoOffer('Amazon India', 1899, 'magnetic building blocks 100 pcs', { deliveryInfo: 'Sample: 2-3 days', badge: 'Lowest Demo Price' }),
      demoOffer('FirstCry', 2049, 'magnetic building blocks 100 pcs', { deliveryInfo: 'Sample: 3-5 days' }),
      demoOffer('Flipkart', 2149, 'magnetic building blocks 100 pcs', { deliveryInfo: 'Sample: 3-4 days' }),
    ],
  }),
  buildProduct({
    id: 'prod-sports-racket',
    name: 'Yonex Carbon Badminton Racket Combo (2 Rackets)',
    brand: 'Yonex',
    model: 'GR 303 Family Set',
    category: 'Sports',
    expenseCategory: 'Health',
    unitSize: '2 Rackets + Cover',
    imageAccent: 'from-green-600 to-emerald-800',
    description: 'Durable beginner/intermediate racket pair for evening family fitness.',
    specs: ['Low-Torsion Steel Shaft', 'Isometric Frame', 'Full Zip Cover', 'Lightweight Grip'],
    priceTrend: 'stable',
    recommendation: 'Family fitness gear pays back in wellness and zero recurring subscription fees.',
    offers: [
      demoOffer('Amazon India', 1190, 'Yonex GR 303 badminton combo', { deliveryInfo: 'Sample: 2 days', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 1249, 'Yonex GR 303 badminton combo', { deliveryInfo: 'Sample: 2-3 days' }),
    ],
  }),
  buildProduct({
    id: 'prod-car-charger',
    name: 'Dual-Port Fast Car Charger + Dash Phone Mount',
    brand: 'Portronics',
    model: 'AutoDock 45W PD Kit',
    category: 'Auto Accessories',
    expenseCategory: 'Transportation',
    unitSize: '45W USB-C + Mount',
    imageAccent: 'from-slate-700 to-slate-900',
    description: 'Essential road-trip navigation and rapid charging accessory kit for cars.',
    specs: ['45W PD Fast Charge', '360° Magnetic/Clamp Mount', 'Surge Protection', '1 Yr Warranty'],
    priceTrend: 'down',
    recommendation: 'Compact practical road-safety accessory; confirm dash compatibility.',
    offers: [
      demoOffer('Amazon India', 899, '45W PD car charger phone mount', { deliveryInfo: 'Sample: 1-2 days', warranty: '1 Yr (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 979, '45W PD car charger phone mount', { deliveryInfo: 'Sample: 2-3 days', warranty: '1 Yr (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-travel-luggage',
    name: 'Safari Polycarbonate Cabin Trolley Bag (55 cm)',
    brand: 'Safari',
    model: 'Hard-Shell 4-Wheel Spinner',
    category: 'Travel Accessories',
    expenseCategory: 'Travel',
    unitSize: 'Cabin Size · 55 cm',
    imageAccent: 'from-sky-700 to-slate-900',
    description: 'Lightweight impact-resistant cabin luggage with TSA combination lock.',
    specs: ['55 cm Airline Cabin Fit', '360° Dual Spinner Wheels', 'TSA Lock', '5 Yr Shell Warranty'],
    priceTrend: 'down',
    recommendation: 'Strong 5-year durability value for family holiday & work travel.',
    offers: [
      demoOffer('Flipkart', 2499, 'Safari 55cm cabin trolley bag', { deliveryInfo: 'Sample: 3-4 days', warranty: '5 Yr Brand (Demo)', badge: 'Lowest Demo Price' }),
      demoOffer('Amazon India', 2699, 'Safari 55cm cabin trolley bag', { deliveryInfo: 'Sample: 2-3 days', warranty: '5 Yr Brand (Demo)' }),
      demoOffer('Myntra', 2799, 'Safari 55cm cabin trolley bag', { deliveryInfo: 'Sample: 3-5 days', warranty: '5 Yr Brand (Demo)' }),
    ],
  }),
  buildProduct({
    id: 'prod-water-filter',
    name: 'Kent/Pureit Gravity Water Filter Cartridge Kit',
    brand: 'PureFlow',
    model: '1500L Family Replacement Pack',
    category: 'Household',
    expenseCategory: 'Household',
    unitSize: 'Annual Replacement Kit',
    imageAccent: 'from-cyan-600 to-emerald-800',
    description: 'Multi-stage sediment and carbon replacement filter for safe household drinking water.',
    specs: ['1500L Filtration Life', 'Multi-Stage Carbon', 'Easy DIY Swap', 'Food-Grade Housing'],
    priceTrend: 'stable',
    recommendation: 'Annual replacement prevents costly emergency purifier repairs.',
    offers: [
      demoOffer('Amazon India', 1299, 'water purifier replacement filter kit', { deliveryInfo: 'Sample: 2 days', badge: 'Lowest Demo Price' }),
      demoOffer('Flipkart', 1399, 'water purifier replacement filter kit', { deliveryInfo: 'Sample: 3 days' }),
    ],
  }),
];

export function createSeedBudgets(userId: string): BudgetAllocation[] {
  const m0 = currentMonthKey();
  const base: Array<[BudgetAllocation['category'], number, string]> = [
    ['Groceries', 18000, 'Monthly vegetables, grains, dairy & staples'],
    ['Food', 6500, 'Weekend family dining & work lunches'],
    ['Electronics', 15000, 'Monthly sinking fund for laptops, phones & gadgets'],
    ['Utilities', 7500, 'Electricity, fiber broadband, gas & water'],
    ['Transportation', 8000, 'Fuel, metro passes & cab rides'],
    ['Education', 12000, 'School fees, books, courses & stationery'],
    ['Health', 6000, 'Pharmacy, dental, checkups & fitness'],
    ['Fashion', 5500, 'Clothing, footwear & seasonal wear'],
    ['Household', 7000, 'Appliances, cleaning, furniture upkeep'],
    ['Entertainment', 4000, 'Movies, outings & family activities'],
    ['Subscriptions', 2000, 'Streaming, cloud storage & apps'],
    ['Travel', 6500, 'Holiday & weekend trip sinking fund'],
    ['Others', 3000, 'Gifts, personal care & misc buffer'],
    ['Savings', 32000, 'Automated SIP, emergency fund & goal transfers'],
  ];

  return base.map(([category, allocatedAmount, notes], idx) => ({
    id: `b-${m0}-${idx}`,
    userId,
    month: m0,
    category,
    allocatedAmount,
    notes,
  }));
}

export function createSeedExpenses(userId: string): Expense[] {
  const m0 = currentMonthKey();
  const m1 = shiftMonthKey(m0, -1);
  const m2 = shiftMonthKey(m0, -2);
  const m3 = shiftMonthKey(m0, -3);
  const m4 = shiftMonthKey(m0, -4);
  const m5 = shiftMonthKey(m0, -5);

  const currentMonthItems: Omit<Expense, 'id' | 'userId'>[] = [
    { title: 'Monthly Groceries & Basmati Rice (BigBasket)', category: 'Groceries', amount: 6450, spentAt: makeDate(m0, 3), merchant: 'BigBasket', paymentMethod: 'UPI', familyMember: 'Ananya', isRecurring: true, savedAmount: 420, savingsConfirmed: true, notes: '5kg bulk grain pack + monthly staples' },
    { title: 'Fresh Produce & Dairy Weekly Run', category: 'Groceries', amount: 3820, spentAt: makeDate(m0, 11), merchant: 'Local Market', paymentMethod: 'UPI', familyMember: 'Ananya', isRecurring: false, savedAmount: 180, savingsConfirmed: true },
    { title: 'Sony WH-CH720N Wireless Headphones', category: 'Electronics', amount: 8490, spentAt: makeDate(m0, 6), merchant: 'Amazon India', paymentMethod: 'Card', familyMember: 'Maya', isRecurring: false, savedAmount: 1000, savingsConfirmed: true, notes: 'Compared against Reliance Digital (₹9,490)' },
    { title: 'Electricity & BESCOM Bill', category: 'Utilities', amount: 3420, spentAt: makeDate(m0, 4), merchant: 'BESCOM', paymentMethod: 'Auto-Debit', familyMember: 'Rohan', isRecurring: true },
    { title: 'ACT Fibernet Broadband', category: 'Utilities', amount: 1178, spentAt: makeDate(m0, 7), merchant: 'ACT Fibernet', paymentMethod: 'Auto-Debit', familyMember: 'Rohan', isRecurring: true },
    { title: 'Fuel & FASTag Highway Recharge', category: 'Transportation', amount: 4650, spentAt: makeDate(m0, 8), merchant: 'IndianOil / FASTag', paymentMethod: 'Card', familyMember: 'Rohan', isRecurring: false },
    { title: 'Metro Pass & Auto Commutes', category: 'Transportation', amount: 1620, spentAt: makeDate(m0, 18), merchant: 'Namma Metro', paymentMethod: 'UPI', familyMember: 'Maya', isRecurring: true },
    { title: 'Family Dinner & Cafe Outing', category: 'Food', amount: 2890, spentAt: makeDate(m0, 10), merchant: 'SouthSpice Kitchen', paymentMethod: 'UPI', familyMember: 'Ananya', isRecurring: false },
    { title: 'Workweek Lunches & Coffee', category: 'Food', amount: 2450, spentAt: makeDate(m0, 19), merchant: 'Local Cafes', paymentMethod: 'UPI', familyMember: 'Rohan', isRecurring: false },
    { title: 'Kids School Term Books & Stationery', category: 'Education', amount: 5640, spentAt: makeDate(m0, 5), merchant: 'Amazon India', paymentMethod: 'Card', familyMember: 'Aarav', isRecurring: false, savedAmount: 380, savingsConfirmed: true },
    { title: 'Coding & Robotics Online Class', category: 'Education', amount: 4200, spentAt: makeDate(m0, 14), merchant: 'BrightMinds', paymentMethod: 'Bank Transfer', familyMember: 'Aarav', isRecurring: true },
    { title: 'Running Shoes (Myntra Sale)', category: 'Fashion', amount: 2895, spentAt: makeDate(m0, 12), merchant: 'Myntra', paymentMethod: 'UPI', familyMember: 'Rohan', isRecurring: false, savedAmount: 404, savingsConfirmed: true },
    { title: 'Cotton Kurta Festive Set', category: 'Fashion', amount: 1649, spentAt: makeDate(m0, 21), merchant: 'Myntra', paymentMethod: 'Card', familyMember: 'Ananya', isRecurring: false },
    { title: 'Pharmacy, Vitamins & Sunscreen', category: 'Health', amount: 1840, spentAt: makeDate(m0, 9), merchant: 'Tata 1mg', paymentMethod: 'UPI', familyMember: 'Ananya', isRecurring: false, savedAmount: 195, savingsConfirmed: true },
    { title: 'Dental Preventive Checkup', category: 'Health', amount: 2200, spentAt: makeDate(m0, 22), merchant: 'ClearSmile Dental', paymentMethod: 'Card', familyMember: 'Aarav', isRecurring: false },
    { title: 'Netflix, Prime & Cloud Storage', category: 'Subscriptions', amount: 1648, spentAt: makeDate(m0, 1), merchant: 'Digital Bundles', paymentMethod: 'Auto-Debit', familyMember: 'Rohan', isRecurring: true, savedAmount: 350, savingsConfirmed: true, notes: 'Cancelled 1 unused OTT plan' },
    { title: 'Water Filter Kit & Cleaning Supplies', category: 'Household', amount: 3180, spentAt: makeDate(m0, 16), merchant: 'Amazon India', paymentMethod: 'UPI', familyMember: 'Ananya', isRecurring: false, savedAmount: 240, savingsConfirmed: true },
    { title: 'Weekend Family Movie & Snacks', category: 'Entertainment', amount: 2150, spentAt: makeDate(m0, 15), merchant: 'PVR Cinemas', paymentMethod: 'Card', familyMember: 'Rohan', isRecurring: false },
    { title: 'Emergency Fund SIP Transfer', category: 'Savings', amount: 18000, spentAt: makeDate(m0, 2), merchant: 'High-Yield Reserve', paymentMethod: 'Auto-Debit', familyMember: 'Ananya', isRecurring: true },
    { title: 'Family Holiday & Laptop Goal SIP', category: 'Savings', amount: 14000, spentAt: makeDate(m0, 5), merchant: 'SmartVault Goals', paymentMethod: 'Auto-Debit', familyMember: 'Rohan', isRecurring: true },
  ];

  const histMonths = [
    { month: m5, spend: 71500, savings: 24000, deals: 1420 },
    { month: m4, spend: 68200, savings: 26500, deals: 1890 },
    { month: m3, spend: 74900, savings: 25000, deals: 2150 },
    { month: m2, spend: 66400, savings: 29000, deals: 2610 },
    { month: m1, spend: 69100, savings: 30500, deals: 2980 },
  ];

  const historicalExpenses: Omit<Expense, 'id' | 'userId'>[] = [];
  histMonths.forEach(({ month, spend, savings, deals }) => {
    historicalExpenses.push(
      { title: 'Monthly Groceries & Food', category: 'Groceries', amount: Math.round(spend * 0.27), spentAt: makeDate(month, 8), merchant: 'BigBasket', paymentMethod: 'UPI', familyMember: 'Ananya', isRecurring: true, savedAmount: Math.round(deals * 0.35), savingsConfirmed: true },
      { title: 'Utilities & Subscriptions', category: 'Utilities', amount: Math.round(spend * 0.13), spentAt: makeDate(month, 5), merchant: 'Auto-Debit Bills', paymentMethod: 'Auto-Debit', familyMember: 'Rohan', isRecurring: true },
      { title: 'Education & Supplies', category: 'Education', amount: Math.round(spend * 0.15), spentAt: makeDate(month, 12), merchant: 'School / Amazon', paymentMethod: 'Bank Transfer', familyMember: 'Aarav', isRecurring: false, savedAmount: Math.round(deals * 0.2), savingsConfirmed: true },
      { title: 'Electronics & Household', category: 'Electronics', amount: Math.round(spend * 0.14), spentAt: makeDate(month, 16), merchant: 'Amazon / Croma', paymentMethod: 'Card', familyMember: 'Rohan', isRecurring: false, savedAmount: Math.round(deals * 0.45), savingsConfirmed: true },
      { title: 'Transport & Travel', category: 'Transportation', amount: Math.round(spend * 0.12), spentAt: makeDate(month, 18), merchant: 'Fuel / Metro', paymentMethod: 'UPI', familyMember: 'Rohan', isRecurring: false },
      { title: 'Health, Fashion & Dining', category: 'Fashion', amount: Math.round(spend * 0.19), spentAt: makeDate(month, 22), merchant: 'Myntra / Local', paymentMethod: 'Card', familyMember: 'Maya', isRecurring: false },
      { title: 'Monthly Automated Savings', category: 'Savings', amount: savings, spentAt: makeDate(month, 3), merchant: 'SmartVault Goals', paymentMethod: 'Auto-Debit', familyMember: 'Ananya', isRecurring: true }
    );
  });

  return [...currentMonthItems, ...historicalExpenses].map((item, idx) => ({
    ...item,
    id: `exp-seed-${idx}`,
    userId,
  }));
}

export function createSeedShoppingItems(userId: string): ShoppingItem[] {
  return [
    {
      id: 'shop-1',
      userId,
      name: 'Acer Nitro V 15 Laptop (RTX 4050)',
      category: 'Laptops',
      brandModel: 'Acer ANV15-51 · 16GB/512GB',
      quantity: 1,
      unit: 'unit',
      estimatedUnitPrice: 72990,
      preferredRetailer: 'Flipkart',
      priority: 'Planned',
      needOrWant: 'Need',
      plannedPurchaseDate: shiftMonthKey(currentMonthKey(), 1) + '-10',
      productUrl: buildStoreSearchUrl('Flipkart', 'Acer Nitro V 15 RTX 4050'),
      isRecurring: false,
      purchased: false,
      addedBy: 'Maya',
      notes: 'For college coding projects — check sale discounts before confirming',
    },
    {
      id: 'shop-2',
      userId,
      name: 'Aged Basmati Rice (5kg Pack)',
      category: 'Groceries',
      brandModel: 'India Gate Classic',
      quantity: 2,
      unit: 'bag',
      estimatedUnitPrice: 645,
      preferredRetailer: 'BigBasket',
      priority: 'Essential',
      needOrWant: 'Need',
      plannedPurchaseDate: currentMonthKey() + '-28',
      productUrl: buildStoreSearchUrl('BigBasket', 'India Gate Basmati Rice 5kg'),
      isRecurring: true,
      purchased: false,
      addedBy: 'Ananya',
      notes: 'Monthly household staple',
    },
    {
      id: 'shop-3',
      userId,
      name: 'LG 242L Frost-Free Refrigerator',
      category: 'Home Appliances',
      brandModel: 'GL-I292RPZX · 3-Star',
      quantity: 1,
      unit: 'unit',
      estimatedUnitPrice: 24990,
      preferredRetailer: 'Amazon India',
      priority: 'Planned',
      needOrWant: 'Need',
      plannedPurchaseDate: shiftMonthKey(currentMonthKey(), 2) + '-05',
      productUrl: buildStoreSearchUrl('Amazon India', 'LG 242L Refrigerator'),
      isRecurring: false,
      purchased: false,
      addedBy: 'Rohan',
      notes: 'Replace 11-year-old fridge using exchange discount',
    },
    {
      id: 'shop-4',
      userId,
      name: 'Safari 55cm Cabin Trolley Bag',
      category: 'Travel Accessories',
      brandModel: 'Safari Hard-Shell Spinner',
      quantity: 1,
      unit: 'piece',
      estimatedUnitPrice: 2499,
      preferredRetailer: 'Flipkart',
      priority: 'Optional',
      needOrWant: 'Want',
      plannedPurchaseDate: shiftMonthKey(currentMonthKey(), 1) + '-20',
      productUrl: buildStoreSearchUrl('Flipkart', 'Safari 55cm cabin trolley bag'),
      isRecurring: false,
      purchased: false,
      addedBy: 'Rohan',
    },
    {
      id: 'shop-5',
      userId,
      name: 'Classmate A4 Spiral Notebooks (6-Pack)',
      category: 'Stationery',
      brandModel: '300 Pages Ruled',
      quantity: 1,
      unit: 'bundle',
      estimatedUnitPrice: 640,
      preferredRetailer: 'Amazon India',
      priority: 'Essential',
      needOrWant: 'Need',
      isRecurring: false,
      purchased: true,
      actualPaidPrice: 640,
      confirmedSavings: 50,
      addedBy: 'Aarav',
    },
  ];
}

export function createSeedAvoidedPurchases(userId: string): AvoidedPurchase[] {
  const m0 = currentMonthKey();
  return [
    {
      id: 'avoid-1',
      userId,
      productName: 'Premium Smart Watch Upgrade (Impulse)',
      category: 'Electronics',
      estimatedAmount: 14999,
      reason: 'AI Decision Score: 34/100 (WAIT) — existing watch still works reliably.',
      avoidedAt: makeDate(m0, 7),
    },
    {
      id: 'avoid-2',
      userId,
      productName: 'Unused OTT Annual Subscription',
      category: 'Subscriptions',
      estimatedAmount: 1499,
      reason: 'Already covered under family streaming bundle.',
      avoidedAt: makeDate(m0, 13),
    },
    {
      id: 'avoid-3',
      userId,
      productName: 'Duplicate Air Fryer Gadget',
      category: 'Kitchen',
      estimatedAmount: 4299,
      reason: 'Skipped after checking kitchen counter space & monthly usage.',
      avoidedAt: makeDate(m0, 19),
    },
  ];
}

export function createSeedSavingsGoals(userId: string): SavingsGoal[] {
  return [
    { id: 'goal-1', userId, title: 'Family Emergency Reserve (6 Months)', targetAmount: 450000, currentAmount: 295000, targetDate: '2027-08-30', category: 'Emergency', monthlyContribution: 18000, color: '#059669' },
    { id: 'goal-2', userId, title: 'Laptop & Appliance Upgrade Fund', targetAmount: 110000, currentAmount: 68000, targetDate: '2027-04-15', category: 'Tech', monthlyContribution: 12000, color: '#0F172A' },
    { id: 'goal-3', userId, title: 'Kids Higher Education Corpus', targetAmount: 300000, currentAmount: 142000, targetDate: '2028-06-01', category: 'Education', monthlyContribution: 10000, color: '#2563EB' },
    { id: 'goal-4', userId, title: 'Family Hill-Station Holiday', targetAmount: 75000, currentAmount: 41000, targetDate: '2027-05-20', category: 'Travel', monthlyContribution: 6500, color: '#0D9488' },
  ];
}

export function createSeedPriceAlerts(userId: string): PriceAlert[] {
  return [
    { id: 'alert-1', userId, productName: 'Acer Nitro V 15 Laptop (RTX 4050)', targetPrice: 68990, currentBestPrice: 72990, retailer: 'Flipkart' },
    { id: 'alert-2', userId, productName: 'LG 242L Frost-Free Refrigerator', targetPrice: 22990, currentBestPrice: 24990, retailer: 'Amazon India' },
  ];
}

export const DEMO_CONVERSATION: AiConversation = {
  id: 'conv-welcome',
  title: 'Universal Shopping Check-In',
  createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
  updatedAt: new Date().toISOString(),
};

export const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-welcome-1',
    conversationId: 'conv-welcome',
    role: 'assistant',
    source: 'local-engine',
    content: `Welcome to **SmartSpend AI** — your universal family shopping & financial decision advisor!

I evaluate **any purchase** — laptops, phones, appliances, fashion, groceries, books, travel gear, and more — using your family's **monthly income, active budgets, expenses, and savings goals**.

Try asking:
- **"Which laptop should I buy under ₹80,000?"**
- **"Can my family afford an iPhone 17 right now?"**
- **"Should I buy a new refrigerator now or wait?"**
- **"Where am I overspending this month?"**`,
    createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
  },
];
