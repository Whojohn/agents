# Scrapling 0.5.2 CrawlSpider (generic template) + AsyncStealthySession (patchright = Playwright fork); cookie login
# usage: scrapling_spider.py out.jsonl [keepfrag] [idle]
import sys, json
from scrapling.spiders.templates.crawler import CrawlSpider, CrawlRule
from scrapling.spiders.links import LinkExtractor
from scrapling.fetchers import AsyncStealthySession
KEEP = "keepfrag" in sys.argv[2:]
IDLE = "idle" in sys.argv[2:]   # documented option network_idle
OUT = open(sys.argv[1], "w")
COOKIES = [{"name": "Admin-Token", "value": "admin-token", "domain": "127.0.0.1", "path": "/"}]
class S(CrawlSpider):
    name = "spa"
    start_urls = ["http://127.0.0.1:9530/vue-element-admin/#/dashboard"]
    allowed_domains = {"127.0.0.1:9530"}   # Scrapling compares netloc incl. port (request.py:72-73)
    fp_keep_fragments = KEEP
    logging_level = 20
    def configure_sessions(self, manager):
        manager.add("browser", AsyncStealthySession(headless=True, cookies=COOKIES, network_idle=IDLE))
    def rules(self):
        return [CrawlRule(LinkExtractor(keep_fragment=KEEP))]   # callback None -> parse()
    async def parse(self, response):
        links = LinkExtractor(keep_fragment=KEEP).extract(response)
        OUT.write(json.dumps({"url": str(response.url), "has_sidebar": "el-menu" in str(response.html_content if hasattr(response, "html_content") else response.body), "links": links}) + "\n"); OUT.flush()
        async for x in super().parse(response):
            yield x
r = S().start()
print("stats:", getattr(r, "stats", None))
