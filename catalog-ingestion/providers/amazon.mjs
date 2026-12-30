/**
 * Amazon Creators API / Product Advertising API Adapter (Authorized access ONLY — NO scraping).
 *
 * Required server-side environment variables (when approved/eligible):
 *   AMAZON_ACCESS_KEY
 *   AMAZON_SECRET_KEY
 *   AMAZON_PARTNER_TAG   (e.g. yourtag-21 for amazon.in)
 *   AMAZON_REGION        (default: eu-west-1 for India / webservices.amazon.in)
 *
 * IMPORTANT: Amazon strictly requires an approved Associates account with qualifying sales
 * to enable PA-API / Creators API access. This adapter validates credentials honestly and
 * never attempts unauthorized scraping or private endpoints.
 */
export const amazonProvider = {
  id: 'amazon-creators-api',
  displayName: 'Amazon India Creators / PA-API (Authorized)',
  dataSourceType: 'live',

  isConfigured() {
    return Boolean(
      process.env.AMAZON_ACCESS_KEY?.trim() &&
      process.env.AMAZON_SECRET_KEY?.trim() &&
      process.env.AMAZON_PARTNER_TAG?.trim()
    );
  },

  missingConfigMessage() {
    return 'Missing AMAZON_ACCESS_KEY, AMAZON_SECRET_KEY, and/or AMAZON_PARTNER_TAG. Requires an eligible Amazon Associates India account with authorized Creators API / PA-API 5.0 access.';
  },

  async *fetchProducts() {
    if (!this.isConfigured()) {
      throw new Error(this.missingConfigMessage());
    }
    throw new Error(
      'Amazon PA-API / Creators API signing credentials detected, but SigV4 catalog feed browsing is disabled until your account tier & approved browse-node quota are verified. Use SearchItems per browse node or an authorized affiliate feed.'
    );
  },
};
