export interface MarketplaceIntegrationInfo {
  id: string;
  name: string;
  integrationType: 'direct-api' | 'affiliate-feed' | 'serpapi-discovery';
  status: 'configured' | 'missing_credentials' | 'requires_partner_access';
  missingEnvVars: string[];
  notes: string;
}

/**
 * Reports REAL server-side configuration state for every requested Indian marketplace.
 * Never fabricates access or scrapes prohibited sites.
 */
export function getMarketplaceIntegrationStatus(): MarketplaceIntegrationInfo[] {
  const hasSerpApi = Boolean(Deno.env.get('SERPAPI_API_KEY')?.trim());
  const missingFlipkart: string[] = [];
  if (!Deno.env.get('FLIPKART_AFFILIATE_ID')?.trim()) missingFlipkart.push('FLIPKART_AFFILIATE_ID');
  if (!Deno.env.get('FLIPKART_AFFILIATE_TOKEN')?.trim()) missingFlipkart.push('FLIPKART_AFFILIATE_TOKEN');

  const missingAmazon: string[] = [];
  if (!Deno.env.get('AMAZON_ACCESS_KEY')?.trim()) missingAmazon.push('AMAZON_ACCESS_KEY');
  if (!Deno.env.get('AMAZON_SECRET_KEY')?.trim()) missingAmazon.push('AMAZON_SECRET_KEY');
  if (!Deno.env.get('AMAZON_PARTNER_TAG')?.trim()) missingAmazon.push('AMAZON_PARTNER_TAG');

  return [
    {
      id: 'amazon-india',
      name: 'Amazon India',
      integrationType: 'direct-api',
      status: missingAmazon.length === 0 ? 'configured' : 'missing_credentials',
      missingEnvVars: missingAmazon,
      notes:
        missingAmazon.length === 0
          ? 'Amazon Creators / PA-API credentials detected.'
          : 'Requires approved Amazon Associates India account + Creators / PA-API 5.0 access. Currently discoverable via SerpApi when listed on Google Shopping.',
    },
    {
      id: 'flipkart',
      name: 'Flipkart',
      integrationType: 'affiliate-feed',
      status: missingFlipkart.length === 0 ? 'configured' : 'missing_credentials',
      missingEnvVars: missingFlipkart,
      notes:
        missingFlipkart.length === 0
          ? 'Flipkart Affiliate API credentials detected.'
          : 'Apply at affiliate.flipkart.com for direct feed access. Currently discoverable via SerpApi when listed on Google Shopping.',
    },
    {
      id: 'myntra',
      name: 'Myntra',
      integrationType: 'serpapi-discovery',
      status: hasSerpApi ? 'requires_partner_access' : 'missing_credentials',
      missingEnvVars: hasSerpApi ? [] : ['SERPAPI_API_KEY'],
      notes:
        'No open public API. Direct feed requires authorized Myntra/Flipkart partner approval; returned via SerpApi Google Shopping when available.',
    },
    {
      id: 'croma',
      name: 'Croma',
      integrationType: 'serpapi-discovery',
      status: hasSerpApi ? 'requires_partner_access' : 'missing_credentials',
      missingEnvVars: hasSerpApi ? [] : ['SERPAPI_API_KEY'],
      notes:
        'No open public API. Direct integration requires Tata Digital/Croma partner feed; returned via SerpApi Google Shopping when available.',
    },
    {
      id: 'reliance-digital',
      name: 'Reliance Digital',
      integrationType: 'serpapi-discovery',
      status: hasSerpApi ? 'requires_partner_access' : 'missing_credentials',
      missingEnvVars: hasSerpApi ? [] : ['SERPAPI_API_KEY'],
      notes:
        'No open public API. Direct integration requires authorized Reliance partner feed; returned via SerpApi Google Shopping when available.',
    },
    {
      id: 'bigbasket',
      name: 'BigBasket',
      integrationType: 'serpapi-discovery',
      status: hasSerpApi ? 'requires_partner_access' : 'missing_credentials',
      missingEnvVars: hasSerpApi ? [] : ['SERPAPI_API_KEY'],
      notes:
        'No open public API. Direct integration requires Tata/BigBasket partner feed; returned via SerpApi Google Shopping when available.',
    },
  ];
}
