#!/usr/bin/env node
import { serve } from './kit.js';
import { searchMetaAds } from './spy.js';
const tools = [
    {
        "name": "search_meta_ads",
        "description": "Search the official Meta Ad Library API with your own access token. Which ads Meta returns depends on country and ad type.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "keyword": {
                    "type": "string",
                    "description": "Brand or search words."
                },
                "countryCode": {
                    "type": "string",
                    "description": "Two-letter country code, default \"GB\"."
                },
                "minDaysActive": {
                    "type": "number",
                    "description": "Only ads running at least this many days."
                },
                "mediaType": {
                    "type": "string",
                    "enum": [
                        "ALL",
                        "IMAGE",
                        "VIDEO"
                    ]
                },
                "maxAds": {
                    "type": "number",
                    "description": "1-50, default 20."
                }
            },
            "required": [
                "keyword"
            ]
        }
    },
    {
        "name": "analyze_competitor_ads",
        "description": "Summarise the ads Meta returns for a search: how many, how long they have run, and the longest-running one. Needs your token.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "brandName": {
                    "type": "string",
                    "description": "Brand or search words."
                },
                "countryCode": {
                    "type": "string",
                    "description": "Default \"GB\"."
                },
                "sampleSize": {
                    "type": "number",
                    "description": "1-50, default 25."
                }
            },
            "required": [
                "brandName"
            ]
        }
    },
    {
        "name": "get_ad_library_url",
        "description": "Build a Meta Ad Library web link to open and check by hand. Needs no token and reads no data.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "keyword": {
                    "type": "string",
                    "description": "Brand or search words."
                },
                "countryCode": {
                    "type": "string",
                    "description": "Default \"US\"."
                }
            },
            "required": [
                "keyword"
            ]
        }
    }
];
const clamp = (v, def, max) => Math.min(Math.max(Math.floor(Number(v) || def), 1), max);
async function handle(tool, args) {
    const term = String(args.keyword || args.brandName || '').trim();
    const country = String(args.countryCode || (tool === 'get_ad_library_url' ? 'US' : 'GB')).toUpperCase();
    if (!/^([A-Z]{2}|ALL)$/.test(country))
        return { success: false, error: 'countryCode must be two letters or ALL.' };
    const link = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(term)}`;
    if (tool === 'get_ad_library_url')
        return { success: true, url: link, note: 'A link only. No ads were read.' };
    const media = String(args.mediaType || 'ALL').toUpperCase();
    if (!['ALL', 'IMAGE', 'VIDEO'].includes(media))
        return { success: false, error: 'mediaType must be ALL, IMAGE or VIDEO.' };
    const found = await searchMetaAds(term, { countryCode: country, mediaType: media, minDaysActive: Number(args.minDaysActive) || 0, maxAds: clamp(args.maxAds ?? args.sampleSize, tool === 'search_meta_ads' ? 20 : 25, 50) });
    if (!found.success)
        return { success: false, error: found.error, manualSearchUrl: link };
    if (tool === 'search_meta_ads') {
        return { success: true, keyword: term, country, returned: found.ads.length, ads: found.ads.map(({ isWinningAd, ctaText, mediaUrls, ...ad }) => ad) };
    }
    if (found.ads.length === 0)
        return { success: true, brand: term, country, analyzed: 0, note: 'Meta returned no ads for this search.', manualSearchUrl: link };
    const longest = found.ads[0];
    return {
        success: true, brand: term, country, analyzed: found.ads.length,
        averageDaysActive: Math.round(found.ads.reduce((sum, a) => sum + a.daysActive, 0) / found.ads.length),
        longestRunning: { adArchiveId: longest.adArchiveId, pageName: longest.pageName, daysActive: longest.daysActive, headline: longest.headline, text: longest.bodyText.slice(0, 300), url: longest.adSnapshotUrl },
        note: 'Based only on the ads Meta returned. Running a long time does not show an ad is profitable.', manualSearchUrl: link,
    };
}
await serve('meta-ad-library-mcp', '2.0.0', tools, handle);
