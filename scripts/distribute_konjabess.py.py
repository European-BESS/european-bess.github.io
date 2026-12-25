import hashlib
import json
import os
import re
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

SITE_URL = os.getenv("SITE_URL", "https://www.konjabess.com").rstrip("/")
SITEMAP_URL = os.getenv("SITEMAP_URL", f"{SITE_URL}/sitemap.xml")
RSS_URL = os.getenv("RSS_URL", "")  # 可选，例如 https://www.konjabess.com/rss.xml
INDEXNOW_KEY = os.getenv("INDEXNOW_KEY", "").strip()
INDEXNOW_KEY_LOCATION = os.getenv(
    "INDEXNOW_KEY_LOCATION", f"{SITE_URL}/{INDEXNOW_KEY}.txt" if INDEXNOW_KEY else ""
)
WEBHOOK_URL = os.getenv("WEBHOOK_URL", "").strip()
STATE_FILE = Path(os.getenv("STATE_FILE", "state/published_entries.json"))
MAX_URLS_PER_RUN = int(os.getenv("MAX_URLS_PER_RUN", "500"))
DRY_RUN = os.getenv("DRY_RUN", "false").lower() == "true"

USER_AGENT = "KonjaBESS-Distributor/1.0 (+https://www.konjabess.com)"


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read().decode("utf-8", errors="replace")


def local_name(tag: str) -> str:
    return tag.split("}", 1)[-1].lower()


def parse_sitemap_recursive(url: str, visited: set[str] | None = None) -> list[dict]:
    if visited is None:
        visited = set()
    if url in visited:
        return []
    visited.add(url)

    xml_text = fetch_text(url)
    root = ET.fromstring(xml_text)
    root_tag = local_name(root.tag)

    entries: list[dict] = []

    if root_tag == "sitemapindex":
        for sm in root:
            loc = ""
            lastmod = ""
            for child in sm:
                name = local_name(child.tag)
                text = (child.text or "").strip()
                if name == "loc":
                    loc = text
                elif name == "lastmod":
                    lastmod = text
            if loc:
                entries.extend(parse_sitemap_recursive(loc, visited))
    elif root_tag == "urlset":
        for url_node in root:
            loc = ""
            lastmod = ""
            for child in url_node:
                name = local_name(child.tag)
                text = (child.text or "").strip()
                if name == "loc":
                    loc = text
                elif name == "lastmod":
                    lastmod = text
            if loc:
                entries.append(
                    {
                        "url": loc,
                        "version": lastmod or "no-lastmod",
                        "source": "sitemap",
                    }
                )
    return entries


def strip_cdata_or_tags(raw: str) -> str:
    cleaned = re.sub(r"<[^>]+>", " ", raw)
    return re.sub(r"\s+", " ", cleaned).strip()


def parse_rss_or_atom(url: str) -> list[dict]:
    if not url:
        return []
    xml_text = fetch_text(url)
    root = ET.fromstring(xml_text)
    root_tag = local_name(root.tag)
    entries: list[dict] = []

    if root_tag == "rss":
        channel = root.find("channel")
        items = channel.findall("item") if channel is not None else []
        for item in items:
            link = ""
            pub_date = ""
            title = ""
            desc = ""
            for child in item:
                name = local_name(child.tag)
                text = (child.text or "").strip()
                if name == "link":
                    link = text
                elif name in ("pubdate", "dc:date"):
                    pub_date = text
                elif name == "title":
                    title = text
                elif name == "description":
                    desc = text
            if link:
                digest = hashlib.sha256(f"{title}|{desc}".encode("utf-8")).hexdigest()[:12]
                entries.append(
                    {
                        "url": link,
                        "version": f"{pub_date}|{digest}",
                        "source": "rss",
                        "title": strip_cdata_or_tags(title),
                    }
                )
    elif root_tag == "feed":
        ns = {"atom": "http://www.w3.org/2005/Atom"}
        for entry in root.findall("atom:entry", ns):
            link = ""
            updated = ""
            title = ""
            for child in entry:
                name = local_name(child.tag)
                if name == "link":
                    href = child.attrib.get("href", "").strip()
                    rel = child.attrib.get("rel", "alternate")
                    if href and rel in ("alternate", ""):
                        link = href
                elif name in ("updated", "published"):
                    updated = (child.text or "").strip()
                elif name == "title":
                    title = (child.text or "").strip()
            if link:
                entries.append(
                    {
                        "url": link,
                        "version": updated or "atom",
                        "source": "atom",
                        "title": strip_cdata_or_tags(title),
                    }
                )
    return entries


def submit_indexnow_batches(urls: list[str], batch_size: int = 500) -> None:
    if not INDEXNOW_KEY:
        print("WARN: INDEXNOW_KEY 未配置，跳过 IndexNow 推送")
        return
    if DRY_RUN:
        print(f"[DRY_RUN] 将向 IndexNow 提交 {len(urls)} 条 URL")
        return

    for i in range(0, len(urls), batch_size):
        batch = urls[i : i + batch_size]
        payload = {
            "host": SITE_URL.replace("https://", "").replace("http://", ""),
            "key": INDEXNOW_KEY,
            "keyLocation": INDEXNOW_KEY_LOCATION,
            "urlList": batch,
        }
        req = urllib.request.Request(
            "https://api.indexnow.org/indexnow",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json; charset=utf-8"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                print(f"IndexNow batch {i // batch_size + 1}: HTTP {resp.status}, count={len(batch)}")
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="replace")
            print(f"ERROR: IndexNow batch {i // batch_size + 1} failed: HTTP {e.code} - {body}")
            raise


def notify_webhook(changed_items: list[dict]) -> None:
    if not WEBHOOK_URL or not changed_items:
        return
    preview = "\n".join(f"- {item['url']}" for item in changed_items[:15])
    more = f"\n...另有 {len(changed_items) - 15} 条" if len(changed_items) > 15 else ""
    text = f"konjabess.com 检测到 {len(changed_items)} 条页面更新：\n{preview}{more}"

    if DRY_RUN:
        print(f"[DRY_RUN] Webhook 通知:\n{text}")
        return

    req = urllib.request.Request(
        WEBHOOK_URL,
        data=json.dumps({"content": text}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        print(f"Webhook notified: HTTP {resp.status}")


def main() -> None:
    state: dict[str, dict] = {}
    if STATE_FILE.exists():
        state = json.loads(STATE_FILE.read_text(encoding="utf-8"))

    merged: dict[str, dict] = {}
    try:
        for item in parse_sitemap_recursive(SITEMAP_URL):
            merged[item["url"]] = item
    except Exception as e:
        print(f"WARN: Sitemap 解析失败 ({SITEMAP_URL}): {e}")

    if RSS_URL:
        try:
            for item in parse_rss_or_atom(RSS_URL):
                existing = merged.get(item["url"])
                if existing:
                    existing["version"] = f"{existing['version']}|{item['version']}"
                    if item.get("title"):
                        existing["title"] = item["title"]
                else:
                    merged[item["url"]] = item
        except Exception as e:
            print(f"WARN: RSS/Atom 解析失败 ({RSS_URL}): {e}")

    if not merged:
        print("未抓取到任何 URL，退出。")
        return

    changed: list[dict] = []
    for url, item in merged.items():
        prev = state.get(url)
        if not prev or prev.get("version") != item["version"]:
            changed.append(item)

    if not changed:
        print("没有新增或变更的 URL。")
        return

    changed = changed[:MAX_URLS_PER_RUN]
    changed_urls = [x["url"] for x in changed]
    print(f"检测到 {len(changed_urls)} 条待推送 URL")

    submit_indexnow_batches(changed_urls)
    notify_webhook(changed)

    now_iso = datetime.now(timezone.utc).isoformat()
    for item in changed:
        state[item["url"]] = {
            "version": item["version"],
            "pushed_at": now_iso,
        }

    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(
        json.dumps(state, ensure_ascii=False, indent=2, sort_keys=True),
        encoding="utf-8",
    )
    print(f"已更新状态文件: {STATE_FILE}")


if __name__ == "__main__":
    main()