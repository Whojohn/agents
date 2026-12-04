# Request fingerprinter that keeps URL fragments (Scrapy's own fingerprint(keep_fragments=True))
from scrapy.utils.request import fingerprint
class FragmentFingerprinter:
    @classmethod
    def from_crawler(cls, crawler): return cls()
    def fingerprint(self, request): return fingerprint(request, keep_fragments=True)
