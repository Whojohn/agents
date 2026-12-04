# Standard CrawlSpider + LinkExtractor() defaults, every request rendered by scrapy-playwright; cookie login
import scrapy
from scrapy.spiders import CrawlSpider, Rule
from scrapy.linkextractors import LinkExtractor
COOKIE = {"Admin-Token": "admin-token"}
class S(CrawlSpider):
    name = "spa"
    allowed_domains = ["127.0.0.1"]
    start_urls = ["http://127.0.0.1:9530/vue-element-admin/#/dashboard"]
    custom_settings = {
        "DOWNLOAD_HANDLERS": {"http": "scrapy_playwright.handler.ScrapyPlaywrightDownloadHandler",
                              "https": "scrapy_playwright.handler.ScrapyPlaywrightDownloadHandler"},
        "TWISTED_REACTOR": "twisted.internet.asyncioreactor.AsyncioSelectorReactor",
        "PLAYWRIGHT_LAUNCH_OPTIONS": {"headless": True},
        # browser-side cookie (the SPA reads document.cookie; a Cookie request header alone is not enough)
        "PLAYWRIGHT_CONTEXTS": {"default": {"storage_state": {"cookies": [
            {"name": "Admin-Token", "value": "admin-token", "domain": "127.0.0.1", "path": "/"}]}}},
        "ROBOTSTXT_OBEY": False, "LOG_LEVEL": "INFO",
    }
    rules = (Rule(LinkExtractor(), callback="parse_item", follow=True,
                  process_request="use_pw"),)
    async def start(self):  # Scrapy >=2.13 entry point
        for u in self.start_urls:
            yield scrapy.Request(u, cookies=COOKIE, meta={"playwright": True})
    def use_pw(self, request, response):
        request.meta["playwright"] = True
        request.cookies = COOKIE
        return request
    def parse_start_url(self, response):
        return self.parse_item(response)
    def parse_item(self, response):
        links = [l.url for l in LinkExtractor().extract_links(response)]
        yield {"url": response.url, "request_url": response.request.url, "status": response.status,
               "has_sidebar": "el-menu" in response.text, "links": links}
