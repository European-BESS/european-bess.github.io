#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Konja Power — 一键批量配置 Open Graph (OG) 标签与 Schema.org (Organization + sameAs) 结构化数据脚本
（v5：仅预置 european-bess.github.io 与 125Kw-261kWh-cabinet 两个仓库/单页配置，支持：
  1. 按仓库名/站点目录自动匹配专属 og:image（根目录 + 所有多语言子目录统一生效）
  2. 命令行 --repo / --image / --site-url 一键覆盖
  3. 保留「精确文件 > 目录前缀 > 仓库默认图 > 自动抓图 > LOGO_URL 兜底」完整优先级
）

用法示例:
    # 1. 自动根据当前目录（仓库文件夹名）匹配 REPO_OG_IMAGES 与 REPO_SITE_URLS
    python add_og_and_schema-v5.py --dry-run
    python add_og_and_schema-v5.py

    # 2. 手动指定目标目录、仓库名和专属分享图（覆盖根目录及所有子目录）
    python add_og_and_schema-v5.py --dir ./125Kw-261kWh-cabinet --image https://konjabess.com/125Kw-261kWh-cabinet/assets/cabinet-right.png

    # 3. 仅指定仓库键名，使用脚本内 REPO_OG_IMAGES 配置
    python add_og_and_schema-v5.py --dir ./docs --repo 125Kw-261kWh-cabinet
"""

import argparse
import html
import json
import os
import re
from pathlib import Path
from urllib.parse import urljoin

# ================== 品牌与社媒配置 ==================
BRAND_NAME = "Konja Power"
DEFAULT_SITE_URL = "https://konjabess.com"
LOGO_URL = "https://konjabess.com/assets/logo.png"
DEFAULT_DESCRIPTION = (
    "Konja Power — Commercial & Industrial Battery Energy Storage Systems (C&I BESS) "
    "and Utility-Scale Liquid-Cooled Energy Storage Solutions."
)

SOCIAL_SAME_AS = [
    "https://www.konjapower.com",
    "https://www.facebook.com/KONJABESS",
    "https://www.instagram.com/konjapowerbess",
    "https://www.linkedin.com/in/konjapower",
    "https://www.youtube.com/@KONJAPOWER",
    "https://x.com/konjapower",
    "https://www.tiktok.com/@KONJAPOWER",
]

# ================== 按不同 GitHub 仓库（单页）配置 ==================
# key: 仓库文件夹名（也可通过 --repo 传入）
# 只要匹配到仓库，该仓库的根目录和所有语言子目录都会统一使用这里的专属分享图和站点 URL
REPO_SITE_URLS = {
    "european-bess.github.io": "https://konjabess.com",
    "125Kw-261kWh-cabinet": "https://konjabess.com/125Kw-261kWh-cabinet",
}

REPO_OG_IMAGES = {
    "european-bess.github.io": "https://konjabess.com/assets/konjabess.png",
    "125Kw-261kWh-cabinet": "https://konjabess.com/125Kw-261kWh-cabinet/assets/konjabess.png",
}
# ====================================================================

# ================== 可选：仓库内细粒度覆盖 ==================
# 优先级 1：按具体 HTML 文件路径指定（相对网站根目录的 POSIX 路径）
CUSTOM_OG_IMAGES_BY_FILE = {
    # "index.html": "https://konjabess.com/assets/konjabess.png",
}

# 优先级 2：按目录/路径前缀指定（相对网站根目录）
CUSTOM_OG_IMAGES_BY_PREFIX = {
    # "de/": "https://konjabess.com/assets/konjabess.png",
}
# ============================================================

SKIP_DIRS = {".git", ".github", "node_modules", "__pycache__", ".venv", "venv"}

# 自动抓图黑白名单关键词（仅在未指定仓库图/文件图/前缀图时触发）
SKIP_IMG_KEYWORDS = ("favicon", "icon", "sprite", "avatar", "badge", "spinner")
PREFER_IMG_KEYWORDS = ("og-", "hero", "cabinet", "container", "case", "banner", "company")

MARKER_START = "<!-- KONJA_SEO_OG_SCHEMA_START -->"
MARKER_END = "<!-- KONJA_SEO_OG_SCHEMA_END -->"
# =====================================================


def extract_title(content: str) -> str:
    m = re.search(r"<title[^>]*>(.*?)</title>", content, flags=re.IGNORECASE | re.DOTALL)
    if m:
        return html.unescape(re.sub(r"\s+", " ", m.group(1)).strip())
    return BRAND_NAME


def extract_meta_description(content: str) -> str:
    patterns = [
        r'<meta[^>]+name=["\']description["\'][^>]+content=["\'](.*?)["\']',
        r'<meta[^>]+content=["\'](.*?)["\'][^>]+name=["\']description["\']',
    ]
    for pat in patterns:
        m = re.search(pat, content, flags=re.IGNORECASE | re.DOTALL)
        if m:
            desc = html.unescape(re.sub(r"\s+", " ", m.group(1)).strip())
            if desc:
                return desc
    return DEFAULT_DESCRIPTION


def extract_canonical(content: str, file_path: Path, root_dir: Path, site_url: str) -> str:
    patterns = [
        r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\'](.*?)["\']',
        r'<link[^>]+href=["\'](.*?)["\'][^>]+rel=["\']canonical["\']',
    ]
    for pat in patterns:
        m = re.search(pat, content, flags=re.IGNORECASE)
        if m and m.group(1).strip():
            return m.group(1).strip()

    base = site_url.rstrip("/")
    rel_posix = file_path.relative_to(root_dir).as_posix()
    if rel_posix == "index.html":
        return base + "/"
    if rel_posix.endswith("/index.html"):
        return f"{base}/{rel_posix[:-10]}"
    return f"{base}/{rel_posix}"


def extract_best_page_image(content: str, page_url: str, site_url: str, root_dir: Path | None = None) -> tuple[str, str]:
    candidates = re.findall(r'<img[^>]+src=["\']([^"\']+)["\']', content, flags=re.IGNORECASE)
    best_url = None
    best_score = -999

    base_url = page_url if page_url.endswith("/") else page_url + "/"
    clean_site_url = site_url.rstrip("/")

    for raw_src in candidates:
        src = html.unescape(raw_src).strip()
        if not src or src.startswith("data:") or src.lower().endswith(".svg"):
            continue

        lower_src = src.lower()
        if any(k in lower_src for k in SKIP_IMG_KEYWORDS):
            continue

        resolved = urljoin(base_url, src)
        if not resolved.startswith(("http://", "https://")):
            continue

        score = 0
        if any(k in lower_src for k in PREFER_IMG_KEYWORDS):
            score += 30
        if "logo" in lower_src:
            score -= 20

        if root_dir is not None and resolved.startswith(clean_site_url + "/"):
            rel_part = resolved[len(clean_site_url) + 1 :].split("?", 1)[0]
            if (root_dir / rel_part).is_file():
                score += 15
            else:
                clean_rel = src.lstrip("./")
                if (root_dir / clean_rel).is_file():
                    resolved = f"{clean_site_url}/{clean_rel}"
                    score += 10
                else:
                    score -= 30

        if score > best_score:
            best_score = score
            best_url = resolved

    if best_url:
        return best_url, "AUTO"
    return LOGO_URL, "LOGO_FALLBACK"


def resolve_og_image(
    content: str,
    file_path: Path,
    root_dir: Path,
    page_url: str,
    site_url: str,
    cli_image: str | None = None,
    repo_key: str | None = None,
) -> tuple[str, str]:
    """
    优先级：
    1. 命令行 --image 指定图（强制覆盖当前仓库根目录及所有子目录）
    2. CUSTOM_OG_IMAGES_BY_FILE（精确文件路径）
    3. CUSTOM_OG_IMAGES_BY_PREFIX（目录/路径前缀）
    4. REPO_OG_IMAGES[repo_key]（按 GitHub 仓库/单页指定的默认图）
    5. 自动抓取页面内最优 <img>
    6. LOGO_URL（最终兜底）
    """
    if cli_image:
        return cli_image, "CLI_IMAGE"

    rel_posix = file_path.relative_to(root_dir).as_posix()

    if rel_posix in CUSTOM_OG_IMAGES_BY_FILE:
        return CUSTOM_OG_IMAGES_BY_FILE[rel_posix], "CUSTOM_FILE"

    for prefix in sorted(CUSTOM_OG_IMAGES_BY_PREFIX.keys(), key=len, reverse=True):
        norm_prefix = prefix.strip("/")
        if rel_posix == norm_prefix or rel_posix.startswith(norm_prefix + "/") or rel_posix.startswith(prefix):
            return CUSTOM_OG_IMAGES_BY_PREFIX[prefix], f"CUSTOM_PREFIX:{prefix}"

    if repo_key and repo_key in REPO_OG_IMAGES:
        return REPO_OG_IMAGES[repo_key], f"REPO:{repo_key}"

    return extract_best_page_image(content, page_url, site_url, root_dir=root_dir)


def build_seo_block(title: str, description: str, page_url: str, site_url: str, og_image_url: str) -> str:
    esc_title = html.escape(title, quote=True)
    esc_desc = html.escape(description, quote=True)
    esc_url = html.escape(page_url, quote=True)
    esc_og_image = html.escape(og_image_url, quote=True)
    esc_brand = html.escape(BRAND_NAME, quote=True)

    schema_obj = {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": BRAND_NAME,
        "url": site_url.rstrip("/"),
        "logo": LOGO_URL,
        "sameAs": SOCIAL_SAME_AS,
    }
    schema_json = json.dumps(schema_obj, ensure_ascii=False, indent=2)

    lines = [
        f"  {MARKER_START}",
        "  <!-- Open Graph / Social Sharing -->",
        '  <meta property="og:type" content="website" />',
        f'  <meta property="og:site_name" content="{esc_brand}" />',
        f'  <meta property="og:title" content="{esc_title}" />',
        f'  <meta property="og:description" content="{esc_desc}" />',
        f'  <meta property="og:url" content="{esc_url}" />',
        f'  <meta property="og:image" content="{esc_og_image}" />',
        "  <!-- Twitter / X Card -->",
        '  <meta name="twitter:card" content="summary_large_image" />',
        f'  <meta name="twitter:title" content="{esc_title}" />',
        f'  <meta name="twitter:description" content="{esc_desc}" />',
        f'  <meta name="twitter:image" content="{esc_og_image}" />',
        "  <!-- Schema.org Organization + sameAs -->",
        '  <script type="application/ld+json">',
        schema_json,
        "  </script>",
        f"  {MARKER_END}",
    ]
    return "\n".join(lines)


def remove_existing_block(content: str) -> str:
    pattern = re.escape(MARKER_START) + r".*?" + re.escape(MARKER_END) + r"\s*"
    return re.sub(pattern, "", content, flags=re.DOTALL)


def process_html_file(
    file_path: Path,
    root_dir: Path,
    site_url: str,
    cli_image: str | None = None,
    repo_key: str | None = None,
    dry_run: bool = False,
) -> tuple[str, str, str]:
    try:
        original = file_path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return "SKIP_ENCODING", "", ""

    if not re.search(r"</head>", original, flags=re.IGNORECASE):
        return "SKIP_NO_HEAD", "", ""

    cleaned = remove_existing_block(original)
    title = extract_title(cleaned)
    description = extract_meta_description(cleaned)
    page_url = extract_canonical(cleaned, file_path, root_dir, site_url)
    og_image_url, img_source = resolve_og_image(
        cleaned,
        file_path,
        root_dir,
        page_url,
        site_url,
        cli_image=cli_image,
        repo_key=repo_key,
    )
    seo_block = build_seo_block(title, description, page_url, site_url, og_image_url)

    updated = re.sub(
        r"(</head>)",
        seo_block + "\n\\1",
        cleaned,
        count=1,
        flags=re.IGNORECASE,
    )

    if updated == original:
        return "UNCHANGED", og_image_url, img_source

    if not dry_run:
        file_path.write_text(updated, encoding="utf-8")
    return "UPDATED", og_image_url, img_source


def main():
    parser = argparse.ArgumentParser(
        description="按不同 GitHub 仓库/单页统一配置根目录及所有子目录的 Open Graph 分享图与 Schema.org (sameAs) 标签"
    )
    parser.add_argument("--dir", default=".", help="网站根目录路径（默认为当前目录）")
    parser.add_argument("--repo", default=None, help="手动指定仓库名（用于匹配 REPO_OG_IMAGES / REPO_SITE_URLS，默认自动取 --dir 文件夹名）")
    parser.add_argument("--image", default=None, help="直接指定当前仓库所有页面的 og:image URL（最高优先级）")
    parser.add_argument("--site-url", default=None, help="手动指定当前仓库站点 URL（覆盖 REPO_SITE_URLS）")
    parser.add_argument("--dry-run", action="store_true", help="仅预览将要修改的文件及选中的分享图，不实际写入")
    args = parser.parse_args()

    root_dir = Path(args.dir).resolve()
    if not root_dir.exists():
        raise SystemExit(f"错误: 目录不存在 -> {root_dir}")

    repo_key = args.repo or root_dir.name
    site_url = args.site_url or REPO_SITE_URLS.get(repo_key, DEFAULT_SITE_URL)

    print(f"目标目录: {root_dir}")
    print(f"识别仓库: {repo_key} | 站点 URL: {site_url}")
    if args.image:
        print(f"CLI 指定分享图: {args.image}\n")
    elif repo_key in REPO_OG_IMAGES:
        print(f"仓库默认分享图: {REPO_OG_IMAGES[repo_key]}\n")
    else:
        print("仓库未在 REPO_OG_IMAGES 中配置，将按「文件/前缀 -> 自动抓图 -> LOGO兜底」执行\n")

    stats = {"UPDATED": 0, "UNCHANGED": 0, "SKIP_NO_HEAD": 0, "SKIP_ENCODING": 0}

    for dirpath, dirnames, filenames in os.walk(root_dir):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fname in filenames:
            if not fname.lower().endswith(".html"):
                continue
            fpath = Path(dirpath) / fname
            status, img_url, img_source = process_html_file(
                fpath,
                root_dir,
                site_url=site_url,
                cli_image=args.image,
                repo_key=repo_key,
                dry_run=args.dry_run,
            )
            stats[status] = stats.get(status, 0) + 1
            rel = fpath.relative_to(root_dir).as_posix()
            img_info = f" | og:image [{img_source}] -> {img_url}" if img_url else ""
            print(f"[{status}] {rel}{img_info}")

    mode = "预览模式 (DRY RUN)" if args.dry_run else "写入完成"
    print(f"\n=== {mode} ===")
    print(f"已更新: {stats['UPDATED']} | 未变化: {stats['UNCHANGED']} | 无 </head>: {stats['SKIP_NO_HEAD']} | 编码跳过: {stats['SKIP_ENCODING']}")


if __name__ == "__main__":
    main()
