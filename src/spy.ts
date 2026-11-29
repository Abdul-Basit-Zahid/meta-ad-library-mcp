/**
 * Meta Ad Library Winning Ads Spy Engine
 * Core extraction, Days Active calculation, and ad creative normalization.
 */

export interface MetaAdRecord {
  adArchiveId: string;
  pageId: string;
  pageName: string;
  adStartDate: string | null;
  daysActive: number;
  isWinningAd: boolean;
  headline: string;
  bodyText: string;
  ctaText: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL';
  mediaUrls: string[];
  platforms: string[];
  adSnapshotUrl: string;
  targetCountry: string;
  scrapedAt: string;
}

export interface FetchAdsOptions {
  accessToken?: string;
  countryCode?: string;
  maxAds?: number;
  minDaysActive?: number;
  mediaType?: 'ALL' | 'IMAGE' | 'VIDEO';
}

export interface FetchAdsResult {
  success: boolean;
  ads: MetaAdRecord[];
  totalFound: number;
  winningAdsFound: number;
  error?: string;
  notice?: string;
}

/**
 * Parses raw dates from various formats (ISO, "Started running on Jan 15, 2024", etc.).
 */
export function parseAdStartDate(str?: string | null): Date | null {
  if (!str || typeof str !== 'string') return null;
  const clean = str
    .replace(/Started running on/i, '')
    .replace(/Active since/i, '')
    .trim();

  const timestamp = Date.parse(clean);
  if (!isNaN(timestamp)) {
    return new Date(timestamp);
  }

  // Handle formats like "15 Jan 2024" or "Jan 15, 2024"
  const match = clean.match(/([a-zA-Z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (match) {
    const parsed = Date.parse(`${match[1]} ${match[2]} ${match[3]}`);
    if (!isNaN(parsed)) return new Date(parsed);
  }

  return null;
}

/**
 * Calculates how many days an ad creative has been actively running.
 */
export function calculateDaysActive(startDate: string | Date | null, referenceDate = new Date()): number {
  if (!startDate) return 0;
  const start = startDate instanceof Date ? startDate : parseAdStartDate(startDate);
  if (!start) return 0;

  const diffMs = referenceDate.getTime() - start.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(0, days);
}

/**
 * Normalizes a raw Meta Ad object from Graph API or scraping format into standard schema.
 */
export function normalizeMetaAd(raw: any, options: { minDaysActive?: number; countryCode?: string } = {}): MetaAdRecord {
  const { minDaysActive = 30, countryCode = 'US' } = options;

  const id = String(raw.id || raw.adArchiveId || raw.ad_id || '');
  const pageName = raw.page_name || raw.pageName || raw.advertiser || 'Meta Advertiser';
  const pageId = String(raw.page_id || raw.pageId || '');

  const rawStart = raw.ad_delivery_start_time || raw.startDate || raw.start_date || '';
  const startDate = parseAdStartDate(rawStart);
  const daysActive = calculateDaysActive(startDate);
  const isWinning = daysActive >= minDaysActive;

  // Media extraction
  const mediaUrls: string[] = [];
  let mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL' = 'IMAGE';

  if (Array.isArray(raw.images)) {
    for (const img of raw.images) {
      if (typeof img === 'string') mediaUrls.push(img);
      else if (img && img.url) mediaUrls.push(img.url);
    }
  }

  if (Array.isArray(raw.videos) && raw.videos.length > 0) {
    mediaType = 'VIDEO';
    for (const vid of raw.videos) {
      if (typeof vid === 'string') mediaUrls.push(vid);
      else if (vid && (vid.video_hd_url || vid.video_sd_url || vid.url)) {
        mediaUrls.push(vid.video_hd_url || vid.video_sd_url || vid.url);
      }
    }
  }

  if (mediaUrls.length === 0 && raw.imageUrl) {
    mediaUrls.push(raw.imageUrl);
  }

  if (mediaUrls.length > 1 && mediaType === 'IMAGE') {
    mediaType = 'CAROUSEL';
  }

  const platforms = Array.isArray(raw.publisher_platforms)
    ? raw.publisher_platforms
    : (raw.platforms || ['facebook', 'instagram']);

  const bodyText = raw.ad_creative_bodies?.[0] ||
                   raw.adCopy ||
                   raw.bodyText ||
                   raw.caption ||
                   '';

  const headline = raw.ad_creative_link_titles?.[0] ||
                   raw.headline ||
                   raw.title ||
                   '';

  const cta = raw.cta_text || raw.ctaText || 'Learn More';

  return {
    adArchiveId: id,
    pageId,
    pageName,
    adStartDate: startDate ? startDate.toISOString() : null,
    daysActive,
    isWinningAd: isWinning,
    headline,
    bodyText: String(bodyText).slice(0, 2000),
    ctaText: cta,
    mediaType,
    mediaUrls,
    platforms,
    adSnapshotUrl: id ? `https://www.facebook.com/ads/library/?id=${id}` : '',
    targetCountry: countryCode,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Fetches ads using Meta Graph Ad Library API when access token is provided,
 * or generates the direct target URL and query parameters.
 */
export async function searchMetaAds(searchTerm: string, options: FetchAdsOptions = {}): Promise<FetchAdsResult> {
  const {
    accessToken = process.env.META_ACCESS_TOKEN,
    countryCode = 'US',
    maxAds = 25,
    minDaysActive = 0,
    mediaType = 'ALL',
  } = options;

  if (!searchTerm || !searchTerm.trim()) {
    return {
      success: false,
      ads: [],
      totalFound: 0,
      winningAdsFound: 0,
      error: 'Search term or advertiser brand name is required.',
    };
  }

  const cleanTerm = searchTerm.trim();
  const directAdLibraryUrl = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${countryCode}&q=${encodeURIComponent(cleanTerm)}`;

  // If Meta Graph token is present, execute live query
  if (accessToken) {
    const countryParam = countryCode === 'ALL' ? "['US','GB','CA','AU']" : `['${countryCode}']`;
    const url = `https://graph.facebook.com/v19.0/ads_archive?access_token=${accessToken}&search_terms=${encodeURIComponent(cleanTerm)}&ad_reached_countries=${encodeURIComponent(countryParam)}&ad_active_status=ACTIVE&limit=${Math.min(maxAds * 2, 100)}&fields=id,page_id,page_name,ad_delivery_start_time,ad_creative_bodies,ad_creative_link_titles,publisher_platforms,videos,images`;

    try {
      const res = await fetch(url);
      if (!res.ok) {
        const errJson: any = await res.json().catch(() => ({}));
        return {
          success: false,
          ads: [],
          totalFound: 0,
          winningAdsFound: 0,
          error: `Meta Graph API returned HTTP ${res.status}: ${errJson.error?.message || res.statusText}`,
          notice: `Verify your Meta Graph token at developers.facebook.com/tools/explorer`,
        };
      }

      const data: any = await res.json();
      const rawAds: any[] = data.data || [];
      const normalized = rawAds.map(ad => normalizeMetaAd(ad, { minDaysActive, countryCode }));
      
      let filtered = normalized;
      if (mediaType !== 'ALL') {
        filtered = filtered.filter(ad => ad.mediaType === mediaType);
      }
      if (minDaysActive > 0) {
        filtered = filtered.filter(ad => ad.daysActive >= minDaysActive);
      }

      // Sort by longest running (highest days active first)
      filtered.sort((a, b) => b.daysActive - a.daysActive);

      return {
        success: true,
        ads: filtered.slice(0, maxAds),
        totalFound: rawAds.length,
        winningAdsFound: filtered.length,
      };
    } catch (err: any) {
      return {
        success: false,
        ads: [],
        totalFound: 0,
        winningAdsFound: 0,
        error: `Network error querying Meta Graph API: ${err.message}`,
      };
    }
  }

  // When no token provided, return structured inspection instructions and direct Ad Library search target
  return {
    success: true,
    ads: [],
    totalFound: 0,
    winningAdsFound: 0,
    notice: `Meta Graph Developer Access Token not detected. You can pass 'accessToken' in the arguments, or set META_ACCESS_TOKEN in your environment. Target Search URL: ${directAdLibraryUrl}`,
  };
}
