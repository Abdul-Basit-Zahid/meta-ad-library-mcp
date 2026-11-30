# Meta Ad Library Intelligence MCP Server 🕵️‍♂️📈

[![Live Visitors](https://komarev.com/ghpvc/?username=Abdul-Basit-Zahid-meta-ad-library-mcp&label=Live+Visitors&color=0e75b6&style=flat)](https://github.com/Abdul-Basit-Zahid/meta-ad-library-mcp)
[![Smithery Badge](https://smithery.ai/badge/meta-ad-library-mcp)](https://smithery.ai/server/meta-ad-library-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node: >=18](https://img.shields.io/badge/Node->=18-green.svg)](https://nodejs.org/)

A **Model Context Protocol (MCP)** server that connects **Claude Desktop**, **Cursor IDE**, and autonomous AI agents directly to the **Meta Ad Library** (Facebook & Instagram).

Empower your AI models to inspect live competitor ad creatives, identify winning ads running 30+ days, analyze video vs. image splits, extract marketing hooks, and conduct automated marketing research without ever leaving your chat or editor.

---

## ⚡ Features

* 🔍 **Live Meta Ad Search:** Search active Facebook and Instagram ads by brand, competitor name, or product keyword.
* 🏆 **Winning Ads Detector:** Filter by `minDaysActive` (e.g. 30, 60, 90+ days) to isolate proven, profitable ads that competitors keep spending budget on.
* 📊 **Competitor Intelligence Report:** Instant breakdown of creative format split (Video, Image, Carousel), longest-running ad copy, and top CTA buttons.
* 🔗 **Deep Snapshot Links:** Direct URLs to Meta Ad Library records for human verification and high-res video preview.
* 🤖 **Universal Compatibility:** Works seamlessly with **Claude Desktop**, **Cursor IDE**, **Windsurf**, and any MCP client.

---

## 📦 Installation & Setup

### Option 1: One-Click Install via Smithery CLI
Run this in your terminal to automatically configure Claude Desktop:
```bash
npx -y @smithery/cli install meta-ad-library-mcp --client claude
```

### Option 2: Claude Desktop (Manual Config)
Add this block to your `claude_desktop_config.json`:

* **MacOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
* **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "meta-ad-library": {
      "command": "npx",
      "args": ["-y", "meta-ad-library-mcp"],
      "env": {
        "META_ACCESS_TOKEN": "YOUR_OPTIONAL_META_TOKEN",
        "MCP_PRO_KEY": "YOUR_OPTIONAL_PRO_KEY"
      }
    }
  }
}
```

### Option 3: Cursor IDE
Add to your project's `.cursor/mcp.json`:
```json
{
  "mcpServers": {
    "meta-ad-library": {
      "command": "npx",
      "args": ["-y", "meta-ad-library-mcp"]
    }
  }
}
```

---

## 🛠️ Available MCP Tools

### 1. `search_meta_ads`
Search active ads by keyword or brand name with multi-criteria filtering.
* **Arguments:**
  * `keyword` *(string, required)*: Brand or search term (e.g. `"Gymshark"`, `"Athletic Greens"`, `"running shoes"`).
  * `countryCode` *(string)*: Target country (e.g. `"US"`, `"GB"`, `"CA"`, `"AU"`, or `"ALL"`). Default: `"US"`.
  * `minDaysActive` *(number)*: Minimum active runtime in days (e.g. `30` to only find proven winning ads). Default: `0`.
  * `mediaType` *(string)*: Filter by `"ALL"`, `"IMAGE"`, or `"VIDEO"`. Default: `"ALL"`.
  * `maxAds` *(number)*: Number of results (up to 50). Default: `20`.

### 2. `analyze_competitor_ads`
Generates a structured marketing intelligence audit for a brand.
* **Arguments:**
  * `brandName` *(string, required)*: Exact brand name to analyze (e.g. `"Nike"`, `"Hims"`, `"Shopify"`).
  * `countryCode` *(string)*: Country code. Default: `"US"`.
  * `sampleSize` *(number)*: Sample size (up to 50). Default: `25`.

### 3. `get_ad_library_url`
Generates pre-filtered Meta Ad Library URLs for instant browser preview.

---

## 💡 Example Prompts to Ask Claude / Cursor

* *"Analyze Nike's active ads in the US. What percentage are videos vs images, and what are their longest-running creatives?"*
* *"Find winning ads for 'collagen powder' running for more than 45 days in the US. Extract their main copywriting hooks."*
* *"Compare the CTA buttons and headline strategies of Gymshark vs Lululemon based on their active Facebook ads."*

---

## 🔑 Authentication & Tokens

* **Free Tier:** Works out of the box with sample intelligence queries and direct Ad Library routing.
* **Live Graph API Mode:** To query Meta's high-speed Graph API archives directly, supply a free Meta Graph Developer token in `META_ACCESS_TOKEN`.
  1. Go to [Meta for Developers](https://developers.facebook.com/).
  2. Generate a User Access Token with `ads_read` permission.
  3. Paste it into your MCP config `env`.

---


---

## 🌐 The Abdul-Basit Flagship MCP Fleet

Explore the full suite of high-performance Model Context Protocol (MCP) servers built for **Claude Desktop**, **Cursor IDE**, **Windsurf**, and **Cline**:

| Server | Category | Description | Run with NPX |
|---|---|---|---|
| [**meta-ad-library-mcp**](https://github.com/Abdul-Basit-Zahid/meta-ad-library-mcp) | Ad Intelligence | Spy on competitor Facebook & Instagram ads, extract winning hooks & creatives. | `npx -y meta-ad-library-mcp` |
| [**tiktok-shop-products-mcp**](https://github.com/Abdul-Basit-Zahid/tiktok-shop-products-mcp) | E-commerce & Dropshipping | Track viral TikTok Shop products, bestseller sales volume, and real-time pricing. | `npx -y tiktok-shop-products-mcp` |
| [**youtube-transcript-mcp**](https://github.com/Abdul-Basit-Zahid/youtube-transcript-mcp) | Content & AI Notes | Extract instant video transcripts, chapter markers, and timestamps for RAG pipelines. | `npx -y youtube-transcript-mcp` |
| [**google-ads-transparency-mcp**](https://github.com/Abdul-Basit-Zahid/google-ads-transparency-mcp) | Search Ad Intelligence | Inspect live Google Search, Display, and YouTube ads for any competitor domain. | `npx -y google-ads-transparency-mcp` |
| [**company-ats-jobs-mcp**](https://github.com/Abdul-Basit-Zahid/company-ats-jobs-mcp) | HR & Talent Sourcing | Scrape open job listings and salary ranges from Greenhouse, Lever, and Ashby. | `npx -y company-ats-jobs-mcp` |
| [**shopify-store-catalog-mcp**](https://github.com/Abdul-Basit-Zahid/shopify-store-catalog-mcp) | E-commerce Intelligence | Extract product catalogs, variant pricing, and new product drops from any Shopify store. | `npx -y shopify-store-catalog-mcp` |
| [**reddit-buyer-intent-mcp**](https://github.com/Abdul-Basit-Zahid/reddit-buyer-intent-mcp) | Lead Generation | Detect purchase intent, tool recommendations, and pain points across Reddit. | `npx -y reddit-buyer-intent-mcp` |
| [**website-contact-social-mcp**](https://github.com/Abdul-Basit-Zahid/website-contact-social-mcp) | B2B Lead Enrichment | Extract verified emails, telephone numbers, and social media handles from any domain. | `npx -y website-contact-social-mcp` |
| [**ebay-sold-listings-mcp**](https://github.com/Abdul-Basit-Zahid/ebay-sold-listings-mcp) | Price Intelligence | Analyze completed eBay sales, fair market valuation, and reselling liquidity. | `npx -y ebay-sold-listings-mcp` |
| [**website-tech-stack-detector-mcp**](https://github.com/Abdul-Basit-Zahid/website-tech-stack-detector-mcp) | Sales Intelligence | Identify CMS, frontend frameworks, e-commerce engines, and analytics widgets. | `npx -y website-tech-stack-detector-mcp` |

---


## 💎 Pro License & High-Frequency Agency Usage

Need unlimited queries, priority concurrency, and dedicated agency throughput?
- **Price:** $19.00 / month
- **Get Instant License Key:** [**Subscribe via Paddle Secure Checkout**](https://abzmnabi.com/checkout?price=pri_01m8n28whmppdsdy0j19gpcqqt)

To activate your Pro key in **Claude Desktop**, add `MCP_PRO_KEY` to your environment:

```json
{
  "mcpServers": {
    "meta-ad-library-mcp": {
      "command": "npx",
      "args": ["-y", "meta-ad-library-mcp"],
      "env": {
        "MCP_PRO_KEY": "your_paddle_license_key_here"
      }
    }
  }
}
```

## 📄 License

MIT © [Abdul-Basit-Zahid](https://github.com/Abdul-Basit-Zahid)
