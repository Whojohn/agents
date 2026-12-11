#!/usr/bin/env python3
"""Scan files for credential-like strings before committing third-party page captures.

Usage: python3 -I scripts/secret_scan.py <path> [<path> ...]   (dirs are walked; .gz files are decompressed)
Prints one line per hit: <file>\t<pattern>\t<masked value>. Exit code 1 if any hit.
Values are masked (first 6 chars + length) so the scan output itself never republishes a secret.
"""
import gzip
import os
import re
import sys

PATTERNS = {
    "mapbox_token": re.compile(rb"(?<![0-9A-Za-z])(pk|sk|tk)\.eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}"),
    "url_token_param": re.compile(rb"(?i)[?&](access_token|api_key|apikey|client_secret|token)=[0-9A-Za-z._\-]{16,}"),
    "aws_access_key": re.compile(rb"(?<![A-Z0-9])(AKIA|ASIA)[0-9A-Z]{16}(?![A-Z0-9])"),
    "google_api_key": re.compile(rb"AIza[0-9A-Za-z_\-]{35}"),
    "stripe_live": re.compile(rb"(sk|rk)_live_[0-9A-Za-z]{20,}"),
    "github_token": re.compile(rb"(gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})"),
    "slack_token": re.compile(rb"xox[baprs]-[0-9A-Za-z-]{10,}"),
    "private_key": re.compile(rb"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    "openai_key": re.compile(rb"sk-(proj-)?[A-Za-z0-9_-]{20,}T3BlbkFJ[A-Za-z0-9_-]{10,}"),
    "sendgrid_key": re.compile(rb"SG\.[0-9A-Za-z_-]{22}\.[0-9A-Za-z_-]{43}"),
    "twilio_key": re.compile(rb"(?<![0-9a-zA-Z])SK[0-9a-fA-F]{32}(?![0-9a-zA-Z])"),
}
SKIP_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".ico", ".woff", ".woff2"}


def read(path):
    with open(path, "rb") as f:
        data = f.read()
    if path.endswith(".gz"):
        try:
            data = gzip.decompress(data)
        except OSError:
            pass
    return data


def scan_file(path):
    hits = []
    if os.path.splitext(path)[1].lower() in SKIP_EXT:
        return hits
    data = read(path)
    for name, rx in PATTERNS.items():
        for m in rx.finditer(data):
            v = m.group(0).decode("latin-1")
            hits.append((name, f"{v[:6]}…(len={len(v)})"))
    return hits


def main(argv):
    any_hit = False
    for root in argv:
        paths = [root] if os.path.isfile(root) else [
            os.path.join(d, f) for d, _, fs in os.walk(root) for f in fs]
        for p in sorted(paths):
            seen = set()
            for name, masked in scan_file(p):
                if (name, masked) in seen:
                    continue
                seen.add((name, masked))
                any_hit = True
                print(f"{p}\t{name}\t{masked}")
    return 1 if any_hit else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:] or ["."]))
