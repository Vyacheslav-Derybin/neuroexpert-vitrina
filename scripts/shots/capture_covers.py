# -*- coding: utf-8 -*-
"""Живые обложки витрины: скриншоты реальных страниц через Playwright + Pillow.

Запуск (из любой папки, пути реестра/вывода считаются от корня репозитория):
  python scripts/shots/capture_covers.py --all
  python scripts/shots/capture_covers.py --slug 01-orders-hub
  python scripts/shots/capture_covers.py --check
  python scripts/shots/capture_covers.py --slug 01-orders-hub --out <папка>
  python scripts/shots/capture_covers.py --update-registry

--check никогда не пишет в репозиторий: скриншоты снимаются во временную папку
и сравниваются с текущими webp (средняя абсолютная разница пикселей, порог 8/255).
Код возврата: 0 — всё актуально, 1 — есть устаревшие/отсутствующие/ошибки.
"""
from __future__ import annotations

import argparse
import functools
import hashlib
import http.server
import io
import json
import os
import sys
import tempfile
import threading
from datetime import datetime
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT = "assets/showcase/shots"
DEFAULT_REGISTRY = "assets/showcase/shots.json"
VIEWPORT = {"width": 1280, "height": 800}
DEFAULT_SIZES = [1280, 768, 480]
WEBP_QUALITY = 86
WEBP_METHOD = 6
DIFF_THRESHOLD = 8.0
SETTLE_MS = 600
PAGE_TIMEOUT_MS = 45000


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class CoverServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, request, client_address):
        pass


def start_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    srv = CoverServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}"


def resolve_path(value) -> Path:
    p = Path(value)
    return p if p.is_absolute() else (ROOT / p)


def display_path(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return str(path)


def load_registry(path: Path):
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        entries = data.get("covers") or data.get("items")
        if not isinstance(entries, list):
            raise SystemExit(f"В реестре {path} нет массива covers/items")
    elif isinstance(data, list):
        entries = data
    else:
        raise SystemExit(f"Реестр {path} должен быть JSON-массивом объектов")
    for entry in entries:
        if not isinstance(entry, dict) or "slug" not in entry or "url" not in entry:
            raise SystemExit(f"Запись реестра без slug/url: {entry!r}")
        entry.setdefault("file", entry["slug"])
        entry.setdefault("sizes", list(DEFAULT_SIZES))
        entry.setdefault("source", "live-screen")
        entry.setdefault("notes", "")
    return data, entries


def save_registry(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def entry_dest(entry: dict, args) -> Path:
    if args.out:
        return resolve_path(args.out)
    output_dir = entry.get("outputDir")
    if output_dir:
        return resolve_path(output_dir)
    return ROOT / DEFAULT_OUT


def is_default_scope(entry: dict) -> bool:
    output_dir = entry.get("outputDir")
    if not output_dir:
        return True
    return Path(output_dir).as_posix().strip("/") == DEFAULT_OUT


def has_external_output(entry: dict) -> bool:
    return not is_default_scope(entry)


def make_context(browser):
    return browser.new_context(
        viewport=VIEWPORT,
        device_scale_factor=1,
        reduced_motion="reduce",
        locale="ru-RU",
        timezone_id="Europe/Moscow",
        service_workers="block",
    )


def screenshot_page(context, base_url: str, url: str):
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    try:
        response = page.goto(base_url + url, wait_until="load", timeout=PAGE_TIMEOUT_MS)
        if response is None:
            raise RuntimeError(f"нет ответа от {url}")
        if response.status >= 400:
            raise RuntimeError(f"HTTP {response.status} для {url}")
        page.evaluate("document.fonts.ready.then(() => true)")
        page.wait_for_timeout(SETTLE_MS)
        page.evaluate("window.scrollTo(0, 0)")
        png = page.screenshot(type="png")
    finally:
        page.close()
    return png, errors


def build_variants(png_bytes: bytes, file_base: str, sizes):
    sizes = sorted({int(w) for w in sizes}, reverse=True)
    with Image.open(io.BytesIO(png_bytes)) as src:
        src.load()
        if src.size != (VIEWPORT["width"], VIEWPORT["height"]):
            raise RuntimeError(f"viewport screenshot {src.size}, ожидалось 1280x800")
        base = src.convert("RGB")
    main_width = sizes[0]
    variants = []
    for width in sizes:
        height = round(width * base.height / base.width)
        img = base if (width, height) == base.size else base.resize((width, height), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
        name = f"{file_base}.webp" if width == main_width else f"{file_base}-{width}.webp"
        variants.append({"width": width, "height": height, "name": name, "bytes": buf.getvalue()})
    return variants


def format_sizes(variants) -> str:
    return ",".join(f"{v['width']}x{v['height']}" for v in variants)


def format_bytes(variants) -> str:
    return "/".join(str(len(v["bytes"])) for v in variants)


def write_variants(dest_dir: Path, variants) -> bool:
    dest_dir.mkdir(parents=True, exist_ok=True)
    changed = False
    for variant in variants:
        target = dest_dir / variant["name"]
        old = target.read_bytes() if target.exists() else None
        if old != variant["bytes"]:
            changed = True
            tmp = target.with_name(target.name + ".tmp")
            tmp.write_bytes(variant["bytes"])
            os.replace(tmp, target)
    return changed


def mean_abs_diff(img_old: Image.Image, img_new: Image.Image) -> float:
    old = img_old.convert("RGB")
    new = img_new.convert("RGB")
    if old.size != new.size:
        new = new.resize(old.size, Image.Resampling.LANCZOS)
    diff = ImageChops.difference(old, new)
    stat = ImageStat.Stat(diff)
    return sum(stat.mean) / len(stat.mean)


def compare_variants(variants, dest_dir: Path, threshold: float):
    current = True
    max_diff = 0.0
    existing_bytes = []
    diffs = []
    problems = []
    for variant in variants:
        path = dest_dir / variant["name"]
        if not path.exists():
            current = False
            existing_bytes.append("-")
            diffs.append("-")
            problems.append(f"missing {variant['name']}")
            continue
        existing_bytes.append(str(path.stat().st_size))
        with Image.open(path) as im_old, Image.open(io.BytesIO(variant["bytes"])) as im_new:
            im_old.load()
            im_new.load()
            size_ok = im_old.size == (variant["width"], variant["height"])
            diff = mean_abs_diff(im_old, im_new)
        diffs.append(f"{diff:.2f}")
        max_diff = max(max_diff, diff)
        if not size_ok:
            current = False
            problems.append(
                f"size {variant['name']} {im_old.size[0]}x{im_old.size[1]}!={variant['width']}x{variant['height']}"
            )
        elif diff > threshold:
            current = False
            problems.append(f"diff {variant['width']}={diff:.2f}>{threshold:g}")
    return {
        "current": current,
        "max_diff": max_diff,
        "existing_bytes": existing_bytes,
        "diffs": diffs,
        "problems": problems,
    }


def today() -> str:
    return datetime.now().strftime("%Y-%m-%d")


def version_of(bytes_data: bytes) -> str:
    return hashlib.sha256(bytes_data).hexdigest()[:12]


def select_entries(entries, args, mode: str):
    by_slug = {entry["slug"]: entry for entry in entries}
    if args.slug:
        unknown = [slug for slug in args.slug if slug not in by_slug]
        if unknown:
            raise SystemExit(f"Неизвестный slug: {', '.join(unknown)}. Есть: {', '.join(by_slug)}")
        return [by_slug[slug] for slug in args.slug], []
    if args.all:
        return list(entries), []
    if mode == "check" or mode == "update-registry":
        selected = [entry for entry in entries if is_default_scope(entry)]
        skipped = [entry for entry in entries if not is_default_scope(entry)]
        return selected, skipped
    return list(entries), []


def capture_lines(variants, dest_dir: Path, status: str) -> str:
    return (
        f"sizes={format_sizes(variants)}  bytes={format_bytes(variants)}  "
        f"{status}  -> {display_path(dest_dir)}"
    )


def run_capture(entries, args, registry_path: Path, registry_data):
    update_registry = args.out is None or args.update_registry
    server, base_url = start_server(ROOT)
    failures = []
    registry_updates = 0
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = make_context(browser)
            try:
                for entry in entries:
                    slug = entry["slug"]
                    dest_dir = entry_dest(entry, args)
                    try:
                        png, page_errors = screenshot_page(context, base_url, entry["url"])
                        variants = build_variants(png, entry["file"], entry["sizes"])
                        changed = write_variants(dest_dir, variants)
                        status = "changed" if changed else "ok"
                        print(f"{slug:<28} {capture_lines(variants, dest_dir, status)}", flush=True)
                        if page_errors:
                            print(f"  warn {slug}: pageerror: {page_errors[0][:160]}", flush=True)
                        entry["capturedAt"] = today()
                        entry["version"] = version_of(variants[0]["bytes"])
                        registry_updates += 1
                    except Exception as exc:
                        failures.append(slug)
                        print(f"{slug:<28} FAILED: {str(exc)[:240]}", flush=True)
            finally:
                context.close()
                browser.close()
    finally:
        server.shutdown()
        server.server_close()

    if update_registry and registry_updates:
        save_registry(registry_path, registry_data)
        print(f"registry: {registry_updates} записей обновлено -> {display_path(registry_path)}", flush=True)
    elif registry_updates:
        print("registry: не изменён (используется --out; для записи добавьте --update-registry)", flush=True)

    if failures:
        print(f"CAPTURE: ok={len(entries) - len(failures)} failed={len(failures)} -> {', '.join(failures)}")
        return 1
    print(f"CAPTURE: ok={len(entries)} failed=0")
    return 0


def run_check(entries, skipped, args, threshold: float):
    outdated = []
    ok_count = 0
    server, base_url = start_server(ROOT)
    try:
        with tempfile.TemporaryDirectory(prefix="covers-check-") as tmp_root:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                context = make_context(browser)
                try:
                    for entry in entries:
                        slug = entry["slug"]
                        dest_dir = entry_dest(entry, args)
                        try:
                            png, page_errors = screenshot_page(context, base_url, entry["url"])
                            variants = build_variants(png, entry["file"], entry["sizes"])
                            tmp_dir = Path(tmp_root) / slug
                            tmp_dir.mkdir(parents=True, exist_ok=True)
                            for variant in variants:
                                (tmp_dir / variant["name"]).write_bytes(variant["bytes"])
                            result = compare_variants(variants, dest_dir, threshold)
                            bytes_text = "/".join(result["existing_bytes"])
                            diffs_text = "/".join(result["diffs"])
                            status = "ok" if result["current"] else "changed"
                            detail = ""
                            if result["problems"]:
                                detail = "  [" + "; ".join(result["problems"]) + "]"
                            print(
                                f"{slug:<28} sizes={format_sizes(variants)}  bytes={bytes_text}  "
                                f"diffs={diffs_text}  max={result['max_diff']:.2f}/{threshold:g}  {status}{detail}",
                                flush=True,
                            )
                            if page_errors:
                                print(f"  warn {slug}: pageerror: {page_errors[0][:160]}", flush=True)
                            if result["current"]:
                                ok_count += 1
                            else:
                                outdated.append(slug)
                        except Exception as exc:
                            outdated.append(slug)
                            print(f"{slug:<28} FAILED: {str(exc)[:240]}  changed", flush=True)
                finally:
                    context.close()
                    browser.close()
    finally:
        server.shutdown()
        server.server_close()

    for entry in skipped:
        print(
            f"{entry['slug']:<28} skip: outputDir={entry.get('outputDir')} не входит в дефолтный --check",
            flush=True,
        )

    if outdated:
        print(f"CHECK: ok={ok_count} outdated={len(outdated)} -> устарели: {', '.join(outdated)}")
        return 1
    print(f"CHECK: ok={ok_count} outdated=0 -> все обложки актуальны")
    return 0


def run_update_registry(entries, args, registry_path: Path, registry_data):
    updated = 0
    missing = []
    for entry in entries:
        dest_dir = entry_dest(entry, args)
        base_file = dest_dir / f"{entry['file']}.webp"
        if not base_file.exists():
            missing.append(entry["slug"])
            print(f"{entry['slug']:<28} missing: {display_path(base_file)}", flush=True)
            continue
        entry["capturedAt"] = today()
        entry["version"] = version_of(base_file.read_bytes())
        updated += 1
        print(
            f"{entry['slug']:<28} version={entry['version']}  capturedAt={entry['capturedAt']}  updated",
            flush=True,
        )
    if updated:
        save_registry(registry_path, registry_data)
        print(f"registry: {updated} записей обновлено -> {display_path(registry_path)}")
    if missing:
        print(f"REGISTRY: ok={updated} missing={len(missing)} -> {', '.join(missing)}")
        return 1
    print(f"REGISTRY: ok={updated} missing=0")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Съёмка живых обложек витрины (Playwright + Pillow) и проверка актуальности."
    )
    parser.add_argument("--slug", action="append", metavar="SLUG", help="снять/проверить одну карточку (можно повторять)")
    parser.add_argument("--all", action="store_true", help="снять все карточки реестра")
    parser.add_argument("--check", action="store_true", help="переснять во временную папку и сравнить с текущими webp")
    parser.add_argument(
        "--update-registry",
        action="store_true",
        help="обновить capturedAt/version в реестре (сам по себе — по текущим файлам, без браузера)",
    )
    parser.add_argument("--out", metavar="DIR", help=f"папка вывода (по умолчанию {DEFAULT_OUT} или outputDir записи)")
    parser.add_argument("--registry", default=DEFAULT_REGISTRY, metavar="FILE", help=f"реестр (по умолчанию {DEFAULT_REGISTRY})")
    parser.add_argument("--threshold", type=float, default=DIFF_THRESHOLD, help="порог средней разницы пикселей для --check (8/255)")
    args = parser.parse_args(argv)

    capture_mode = bool(args.all or args.slug)
    registry_only = bool(args.update_registry and not args.check and not capture_mode)

    if not (capture_mode or args.check or registry_only):
        parser.error("укажите --all, --slug <slug>, --check или --update-registry")
    if args.check and registry_only:
        parser.error("--check и --update-registry без съёмки несовместимы")

    registry_path = resolve_path(args.registry)
    registry_data, entries = load_registry(registry_path)

    if args.check:
        selected, skipped = select_entries(entries, args, "check")
        return run_check(selected, skipped, args, args.threshold)
    if capture_mode:
        selected, _ = select_entries(entries, args, "capture")
        return run_capture(selected, args, registry_path, registry_data)
    selected, _ = select_entries(entries, args, "update-registry")
    return run_update_registry(selected, args, registry_path, registry_data)


if __name__ == "__main__":
    raise SystemExit(main())
