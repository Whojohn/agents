# crawl4ai BFS deep crawl, default settings except max_depth (required arg) ; cookie login
import asyncio, json, sys, time
from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig, CacheMode
from crawl4ai.deep_crawling import BFSDeepCrawlStrategy
START = sys.argv[1]; OUT = sys.argv[2]; DEPTH = int(sys.argv[3]) if len(sys.argv) > 3 else 5
async def main():
    bc = BrowserConfig(headless=True, cookies=[{"name": "Admin-Token", "value": "admin-token", "url": "http://127.0.0.1:9530/"}])
    rc = CrawlerRunConfig(deep_crawl_strategy=BFSDeepCrawlStrategy(max_depth=DEPTH), cache_mode=CacheMode.BYPASS)
    rows = []
    async with AsyncWebCrawler(config=bc) as crawler:
        results = await crawler.arun(START, config=rc)
        for r in results:
            rows.append({"url": r.url, "redirected_url": getattr(r, "redirected_url", None), "success": r.success,
                         "depth": (r.metadata or {}).get("depth"),
                         "internal_links": [l.get("href") for l in r.links.get("internal", [])],
                         "has_sidebar": ("el-menu" in (r.html or "")), "html_len": len(r.html or "")})
    json.dump(rows, open(OUT, "w"), indent=1)
    print("pages", len(rows))
asyncio.run(main())
