#!/usr/bin/env python3
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUTS = (
    "build",
    "app/build",
    "app/release",
    "app/debug",
    ".gradle",
    ".kotlin",
    "captures",
    ".externalNativeBuild",
    ".cxx",
    "app/.externalNativeBuild",
    "app/.cxx",
    "site/app",
    "site/fonts",
    "site/.nojekyll",
    ".unpack_tmp",
    ".notes.md",
)
PACKAGES = ("*.apk", "*.aab", "*.apk.idsig")


def build_outputs():
    found = [ROOT / name for name in OUTPUTS]
    for pattern in PACKAGES:
        found.extend(ROOT.glob(pattern))
    found.extend(path for path in ROOT.rglob("__pycache__") if ".git" not in path.parts)
    copies = ROOT / "site" / "assets"
    for source in (ROOT / "assets", ROOT / "branding"):
        if source.is_dir():
            found.extend(copies / path.relative_to(source) for path in source.rglob("*") if path.is_file())
    return sorted({path for path in found if path.exists() or path.is_symlink()})


def size(path):
    if path.is_dir() and not path.is_symlink():
        return sum(item.stat().st_size for item in path.rglob("*") if item.is_file() and not item.is_symlink())
    return path.lstat().st_size


def megabytes(number):
    return "%.1f MB" % (number / 1048576)


def clean_local(apply):
    paths = build_outputs()
    total = 0
    for path in paths:
        total += size(path)
        print(("Removing " if apply else "Would remove ") + path.relative_to(ROOT).as_posix())
        if not apply:
            continue
        if path.is_dir() and not path.is_symlink():
            shutil.rmtree(path)
        else:
            path.unlink()
    print("Build outputs: %d, %s" % (len(paths), megabytes(total)))
    return 0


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


def clean_remote(repo, keep, apply):
    base = "repos/%s/actions" % repo
    current = os.environ.get("GITHUB_RUN_ID", "")
    artifacts = rows(base + "/artifacts?per_page=100", ".artifacts[] | [.id, .name] | @tsv")
    caches = rows(base + "/caches?per_page=100", ".actions_caches[] | [.id, .key] | @tsv")
    runs = rows(base + "/runs?per_page=100", ".workflow_runs[] | [.id, .status, .name, .created_at] | @tsv")
    finished = [run for run in runs if run[1] == "completed" and run[0] != current]
    targets = [("%s/artifacts/%s" % (base, number), "artifact " + name) for number, name in artifacts]
    targets += [("%s/caches/%s" % (base, number), "cache " + key) for number, key in caches]
    targets += [("%s/runs/%s" % (base, number), "run %s %s %s" % (number, name, date)) for number, _, name, date in finished[keep:]]

    print("Repository: " + repo)
    failed = 0
    for path, label in targets:
        if not apply:
            print("Would remove " + label)
            continue
        try:
            gh("api", "-X", "DELETE", path)
            print("Removed " + label)
        except RuntimeError as error:
            failed += 1
            print("Could not remove " + label + ": " + str(error))
    print("GitHub items: %d (the %d newest runs are kept)" % (len(targets), keep))
    return failed


def main():
    parser = argparse.ArgumentParser(description="Clean NOTE88 build outputs, Actions artifacts, caches and old workflow runs.")
    parser.add_argument("--yes", action="store_true", help="remove them; without this only a preview is shown")
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument("--local", action="store_true", help="only the build outputs on this computer")
    scope.add_argument("--remote", action="store_true", help="only artifacts, caches and runs on GitHub")
    parser.add_argument("--keep", type=int, default=3, help="how many finished workflow runs to keep (default 3)")
    parser.add_argument("--repo", help="owner/name, detected automatically")
    args = parser.parse_args()
    if args.keep < 0:
        parser.error("--keep cannot be negative")

    failed = 0
    if not args.remote:
        failed += clean_local(args.yes)
    if not args.local:
        if not shutil.which("gh"):
            print("GitHub was skipped: install the GitHub CLI from https://cli.github.com")
            failed += 1 if args.remote else 0
        else:
            try:
                failed += clean_remote(repository(args.repo), args.keep, args.yes)
            except RuntimeError as error:
                print("GitHub was skipped: " + str(error))
                failed += 1 if args.remote else 0
    if not args.yes:
        print("Preview only. Run again with --yes to remove these.")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
