#!/usr/bin/env node
/**
 * Meta Ad Library Intelligence MCP Server
 * Model Context Protocol (MCP) server for Claude Desktop and Cursor.
 * Allows AI models to inspect live competitor ads, winning creatives, and marketing hooks.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, ErrorCode, McpError, } from '@modelcontextprotocol/sdk/types.js';
import { searchMetaAds } from './spy.js';
// Free tier usage tracker (in-memory per process session)
let sessionQueryCount = 0;
const FREE_TIER_LIMIT = 15;
const server = new Server({
    name: 'meta-ad-library-mcp',
    version: '1.0.0',
}, {
    capabilities: {
        tools: {},
    },
});
/**
 * Expose available MCP tools
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: 'search_meta_ads',
                description: 'Search live active ads from the Meta Ad Library (Facebook & Instagram). Allows filtering by country, media type (VIDEO, IMAGE), and minimum days active to identify winning competitor ads.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        keyword: {
                            type: 'string',
                            description: 'Brand name, competitor, or product keyword (e.g. "Gymshark", "Athletic Greens", "running shoes").',
                        },
                        countryCode: {
                            type: 'string',
                            description: 'Two-letter ISO country code (e.g. "US", "GB", "CA", "AU", or "ALL"). Defaults to "US".',
                            default: 'US',
                        },
                        minDaysActive: {
                            type: 'number',
                            description: 'Minimum days the ad has been running continuously (e.g. 30 to only find winning, profitable ads). Defaults to 0.',
                            default: 0,
                        },
                        mediaType: {
                            type: 'string',
                            enum: ['ALL', 'IMAGE', 'VIDEO'],
                            description: 'Filter creatives by media format. Defaults to "ALL".',
                            default: 'ALL',
                        },
                        maxAds: {
                            type: 'number',
                            description: 'Maximum number of ad records to return (1 to 50). Defaults to 20.',
                            default: 20,
                        },
                        accessToken: {
                            type: 'string',
                            description: 'Optional Meta Graph API access token. If omitted, uses process.env.META_ACCESS_TOKEN.',
                        },
                    },
                    required: ['keyword'],
                },
            },
            {
                name: 'analyze_competitor_ads',
                description: 'Deep marketing intelligence analysis on a competitor. Analyzes their longest-running ads, video vs. image split, top headlines, recurring hooks, and calls to action.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        brandName: {
                            type: 'string',
                            description: 'The exact brand or advertiser name to analyze (e.g. "Nike", "Shopify", "Hims").',
                        },
                        countryCode: {
                            type: 'string',
                            description: 'Target country code (e.g. "US", "GB"). Defaults to "US".',
                            default: 'US',
                        },
                        sampleSize: {
                            type: 'number',
                            description: 'Number of active ads to sample for the intelligence report (up to 50). Defaults to 25.',
                            default: 25,
                        },
                    },
                    required: ['brandName'],
                },
            },
            {
                name: 'get_ad_library_url',
                description: 'Generate a direct, pre-filtered Meta Ad Library URL for manual human verification and creative preview.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        keyword: {
                            type: 'string',
                            description: 'Brand name or search query.',
                        },
                        countryCode: {
                            type: 'string',
                            description: 'Two-letter country code. Defaults to "US".',
                            default: 'US',
                        },
                    },
                    required: ['keyword'],
                },
            },
        ],
    };
});
/**
 * Handle tool execution calls
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const isPro = Boolean(process.env.MCP_PRO_KEY || process.env.PADDLE_PRO_LICENSE);
    // Check free tier quota
    if (!isPro && sessionQueryCount >= FREE_TIER_LIMIT) {
        return {
            content: [
                {
                    type: 'text',
                    text: `⚠️ Session limit reached (${FREE_TIER_LIMIT}/${FREE_TIER_LIMIT} free queries used).\n\nTo unlock unlimited queries and continuous real-time agency intelligence, set MCP_PRO_KEY in your environment, or upgrade your license.`,
                },
            ],
            isError: true,
        };
    }
    sessionQueryCount++;
    try {
        switch (name) {
            case 'search_meta_ads': {
                const keyword = String(args?.keyword || '').trim();
                const countryCode = String(args?.countryCode || 'US').toUpperCase();
                const minDaysActive = Number(args?.minDaysActive) || 0;
                const mediaType = args?.mediaType || 'ALL';
                const maxAds = Math.min(Number(args?.maxAds) || 20, 50);
                const accessToken = args?.accessToken ? String(args.accessToken) : undefined;
                const result = await searchMetaAds(keyword, {
                    accessToken,
                    countryCode,
                    minDaysActive,
                    mediaType,
                    maxAds,
                });
                const quotaNotice = !isPro
                    ? `\n\n*(⚡ Free Tier: Query ${sessionQueryCount}/${FREE_TIER_LIMIT} used in this session)*`
                    : '';
                if (!result.success) {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `Error fetching Meta ads: ${result.error}${result.notice ? `\n\nNotice: ${result.notice}` : ''}${quotaNotice}`,
                            },
                        ],
                        isError: true,
                    };
                }
                if (result.ads.length === 0 && result.notice) {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `${result.notice}\n\nSearch Target: https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${countryCode}&q=${encodeURIComponent(keyword)}${quotaNotice}`,
                            },
                        ],
                    };
                }
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                keyword,
                                country: countryCode,
                                totalFound: result.totalFound,
                                winningAdsFound: result.winningAdsFound,
                                ads: result.ads,
                            }, null, 2) + quotaNotice,
                        },
                    ],
                };
            }
            case 'analyze_competitor_ads': {
                const brand = String(args?.brandName || '').trim();
                const country = String(args?.countryCode || 'US').toUpperCase();
                const sampleSize = Math.min(Number(args?.sampleSize) || 25, 50);
                const result = await searchMetaAds(brand, {
                    countryCode: country,
                    maxAds: sampleSize,
                    minDaysActive: 0,
                });
                if (!result.success || result.ads.length === 0) {
                    const directUrl = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(brand)}`;
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `Direct Ad Library Target: ${directUrl}\n\n${result.notice || 'No ads returned. Provide a Meta Graph Access Token for live API results.'}`,
                            },
                        ],
                    };
                }
                const ads = result.ads;
                const total = ads.length;
                const videos = ads.filter((a) => a.mediaType === 'VIDEO').length;
                const images = ads.filter((a) => a.mediaType === 'IMAGE').length;
                const carousels = ads.filter((a) => a.mediaType === 'CAROUSEL').length;
                const winning = ads.filter((a) => a.isWinningAd).length;
                const avgDaysActive = total > 0 ? Math.round(ads.reduce((sum, a) => sum + a.daysActive, 0) / total) : 0;
                const longestRunningAd = ads[0] || null;
                const topCtaCounts = {};
                for (const ad of ads) {
                    const cta = ad.ctaText || 'Learn More';
                    topCtaCounts[cta] = (topCtaCounts[cta] || 0) + 1;
                }
                const report = {
                    brand,
                    country,
                    analyzedAdCount: total,
                    winningAdsCount: winning,
                    winningAdPercentage: `${total > 0 ? Math.round((winning / total) * 100) : 0}%`,
                    averageDaysActive: `${avgDaysActive} days`,
                    creativeFormatSplit: {
                        video: `${Math.round((videos / total) * 100)}% (${videos})`,
                        image: `${Math.round((images / total) * 100)}% (${images})`,
                        carousel: `${Math.round((carousels / total) * 100)}% (${carousels})`,
                    },
                    topCallToActionButtons: topCtaCounts,
                    longestRunningWinningCreative: longestRunningAd
                        ? {
                            adArchiveId: longestRunningAd.adArchiveId,
                            daysActive: `${longestRunningAd.daysActive} days (Running since ${longestRunningAd.adStartDate})`,
                            headline: longestRunningAd.headline,
                            bodyHook: longestRunningAd.bodyText.slice(0, 300),
                            mediaType: longestRunningAd.mediaType,
                            snapshotUrl: longestRunningAd.adSnapshotUrl,
                        }
                        : null,
                    directMetaAdLibraryUrl: `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(brand)}`,
                };
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(report, null, 2),
                        },
                    ],
                };
            }
            case 'get_ad_library_url': {
                const keyword = String(args?.keyword || '').trim();
                const country = String(args?.countryCode || 'US').toUpperCase();
                const url = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(keyword)}`;
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                keyword,
                                country,
                                metaAdLibraryUrl: url,
                                instructions: 'Open this link in any browser to inspect all active live creatives for this advertiser.',
                            }, null, 2),
                        },
                    ],
                };
            }
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
    }
    catch (err) {
        return {
            content: [
                {
                    type: 'text',
                    text: `Error executing ${name}: ${err.message}`,
                },
            ],
            isError: true,
        };
    }
});
/**
 * Start the MCP server using Stdio transport
 */
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('Meta Ad Library MCP Server running on stdio');
}
main().catch((error) => {
    console.error('Fatal error in main():', error);
    process.exit(1);
});
