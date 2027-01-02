#!/usr/bin/env python3
import argparse
import os
import re
import shutil
import subprocess
import sys

VERSION = re.compile(r"^v?(\d+)\.(\d+)\.(\d+)$")


def parse(tag):
    match = VERSION.match(tag)
    return tuple(int(part) for part in match.groups()) if match else None


def gh(*args):
    result = subprocess.run(["gh", *args], capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or "gh failed: " + " ".join(args))
    return result.stdout


def repository(given):
    name = given or os.environ.get("GITHUB_REPOSITORY")
    return name or gh("repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner").strip()


def rows(path, query):
    return [line.split("\t") for line in gh("api", "--paginate", path, "--jq", query).splitlines() if line]


def plan(releases, tags, keep):
    stable = sorted((parse(tag) for _, tag, draft, early in releases if draft == "false" and early == "false" and parse(tag)), reverse=True)
    if not stable:
        return [], [], None
    floor = stable[:keep][-1]
    old_releases = [(number, tag) for number, tag, _, _ in releases if parse(tag) and parse(tag) < floor]
    old_tags = [tag for tag in tags if parse(tag) and parse(tag) < floor]
    return old_releases, old_tags, floor


def delete(path, label):
    try:
        gh("api", "-X", "DELETE", path)
    except RuntimeError as error:
        print("Could not remove " + label + ": " + str(error))
        return 1
    print("Removed " + label)
    return 0


def main():
    parser = argparse.ArgumentParser(description="Remove past editions of NOTE88: old releases and their tags.")
    parser.add_argument("--yes", action="store_true", help="remove them; without this only a preview is shown")
    parser.add_argument("--keep", type=int, default=1, help="how many of the newest releases to keep (default 1)")
    parser.add_argument("--repo", help="owner/name, detected automatically")
    args = parser.parse_args()
    if args.keep < 1:
        parser.error("--keep must be 1 or more")
    if not shutil.which("gh"):
        sys.exit("The GitHub CLI is required: https://cli.github.com")

    try:
        repo = repository(args.repo)
        releases = rows("repos/%s/releases?per_page=100" % repo, ".[] | [.id, .tag_name, .draft, .prerelease] | @tsv")
        tags = [row[0] for row in rows("repos/%s/tags?per_page=100" % repo, ".[] | [.name] | @tsv")]
    except RuntimeError as error:
        sys.exit(str(error))

    old_releases, old_tags, floor = plan(releases, tags, args.keep)
    print("Repository: " + repo)
    if floor is None:
        print("No published release found, nothing is removed.")
        return
    print("Oldest edition kept: v%d.%d.%d" % floor)
    print("Releases to remove: " + (", ".join(tag for _, tag in old_releases) or "none"))
    print("Tags to remove: " + (", ".join(old_tags) or "none"))
    if not old_releases and not old_tags:
        return
    if not args.yes:
        print("Preview only. Run again with --yes to remove them for good.")
        return

    stuck = set()
    for number, tag in old_releases:
        if delete("repos/%s/releases/%s" % (repo, number), "release " + tag):
            stuck.add(tag)
    failed = len(stuck)
    for tag in old_tags:
        if tag not in stuck:
            failed += delete("repos/%s/git/refs/tags/%s" % (repo, tag), "tag " + tag)
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
