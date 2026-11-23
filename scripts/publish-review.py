#!/usr/bin/python3
"""Publish the game and a dated review to this Mac's private gateway."""

import argparse
import fcntl
import json
import os
import re
import shutil
import subprocess
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit


REPO = Path(__file__).resolve().parents[1]
APP = REPO / "the-getaway"
REVIEWS = REPO / "output/review"
SITE = Path.home() / "Library/Application Support/UntaggedReview"
RELEASES = SITE / "releases"
DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}(?:-[a-z0-9]+)*")
RELEASE = re.compile(r"[0-9]{8}T[0-9]{12}Z-[0-9a-f]{7,64}")
URL = "https://untagged.exmachina"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=REPO, text=True).strip()


def dated_reviews(parent):
    if not parent.exists():
        return []
    return sorted(p for p in parent.iterdir() if DATE.fullmatch(p.name)
                  and p.is_dir() and not p.is_symlink() and (p / "index.html").is_file())


def public_files(directory, names):
    hidden = [name for name in names if name.startswith(".")]
    for name in set(names) - set(hidden):
        if (Path(directory) / name).is_symlink():
            raise ValueError(f"Symlink in publication input: {directory}/{name}")
    return hidden


class GateFiles(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if value and ((tag, key) == ("img", "src") or (tag, key) == ("a", "href")):
                url = urlsplit(value)
                if url.path and not url.scheme and not url.netloc:
                    self.paths.add(unquote(url.path))


def publish(review):
    sha = git("rev-parse", "HEAD")
    dirty = bool(git("status", "--porcelain", "--untracked-files=normal"))
    subprocess.run(["yarn", "build"], cwd=APP, env={**os.environ, "VITE_BASE": "/"}, check=True)
    if sha != git("rev-parse", "HEAD"):
        raise SystemExit("HEAD changed during the build. Run the publish again.")
    now = datetime.now(timezone.utc)
    release = RELEASES / f"{now:%Y%m%dT%H%M%S%fZ}-{sha[:12]}"
    current = SITE / "current"

    with TemporaryDirectory(prefix=".publish-", dir=SITE) as temp:
        stage = Path(temp) / "site"
        shutil.copytree(APP / "dist", stage, ignore=public_files)
        if not (stage / "index.html").is_file():
            raise ValueError("Game index missing from dist")
        reviews = stage / "review"
        reviews.mkdir()
        for previous in dated_reviews(current / "review"):
            if previous.name != review.name:
                shutil.copytree(previous, reviews / previous.name, copy_function=os.link)
        gate = reviews / review.name
        shutil.copytree(review, gate, ignore=public_files)
        # The local gate links to Vite. The published copy opens this release.
        index = gate / "index.html"
        html = index.read_text().replace('href="http://localhost:5174/"', 'href="/"')
        index.write_text(html)
        links = [f'<li><a href="{p.name}/">{p.name}</a></li>' for p in reversed(dated_reviews(reviews))]
        (reviews / "index.html").write_text(
            '<!doctype html><meta charset="utf-8"><title>Untagged · Review</title>'
            '<h1>Untagged · Review</h1><ul>' + "".join(links) + "</ul>\n")
        version = {"sha": sha, "dirty": dirty, "publishedAt": now.isoformat(), "review": review.name}
        (stage / "version.json").write_text(json.dumps(version, indent=2) + "\n")
        files = GateFiles()
        files.feed(html)
        for path in files.paths:
            target = ((stage if path.startswith("/") else gate) / path.lstrip("/")).resolve()
            if target.is_dir():
                target = target / "index.html"
            if not target.is_relative_to(stage) or not target.is_file():
                raise ValueError(f"Missing published gate link or image: {path}")
        link = Path(temp) / "current"
        link.symlink_to(Path("releases") / release.name)
        stage.rename(release)
        try:
            link.replace(current)
        except OSError:
            shutil.rmtree(release)
            raise

    # Limit deletion to release directories created by this publisher.
    older = sorted((p for p in RELEASES.iterdir() if p != release and RELEASE.fullmatch(p.name)
                    and p.is_dir() and not p.is_symlink()), reverse=True)
    for path in older[4:]:
        shutil.rmtree(path)
    print(f"{release.name}\n{URL}/\n{URL}/review/{review.name}/\n{URL}/version.json")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("review_date", nargs="?", help="YYYY-MM-DD with optional slug (default: latest available gate)")
    args = parser.parse_args()
    available = dated_reviews(REVIEWS)
    selected = next((p for p in reversed(available)
                     if args.review_date is None or args.review_date == p.name), None)
    if selected is None:
        parser.error("No matching dated review with index.html in output/review")
    os.umask(0o077)
    RELEASES.mkdir(parents=True, exist_ok=True)
    with (SITE / ".publish.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        publish(selected)


if __name__ == "__main__":
    main()
