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
    mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL' | null;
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
export declare function parseAdStartDate(str?: string | null): Date | null;
/**
 * Calculates how many days an ad creative has been actively running.
 */
export declare function calculateDaysActive(startDate: string | Date | null, referenceDate?: Date): number;
/**
 * Normalizes a raw Meta Ad object from Graph API or scraping format into standard schema.
 */
export declare function normalizeMetaAd(raw: any, options?: {
    minDaysActive?: number;
    countryCode?: string;
}): MetaAdRecord;
/**
 * Fetches ads using Meta Graph Ad Library API when access token is provided,
 * or generates the direct target URL and query parameters.
 */
export declare function searchMetaAds(searchTerm: string, options?: FetchAdsOptions): Promise<FetchAdsResult>;
