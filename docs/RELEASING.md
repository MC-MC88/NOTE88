# Releasing

## One-time setup

1. In **Settings, Pages**, set Source to **GitHub Actions**.
2. Add the three signing secrets described in [SIGNING.md](SIGNING.md).

## Making a release

1. Open **Actions, Release, Run workflow** and pick patch, minor or major.
2. The workflow builds `NOTE88.apk`, bumps the version, tags it, publishes the release, and redeploys the download site and the web app.

If `RELEASE_NOTES.md` exists it becomes the release text and is removed afterwards. Otherwise the commit messages since the last tag are used.

## Update packages

Upload a file named `NOTE88-update.zip` to the repository root, then run Release. The workflow unpacks it over the repository, deletes anything listed in a `.delete` file inside the zip (one path per line) and commits the result. Files in `.github/workflows` are never taken from the zip.

## Site only

Changes under `site/`, `assets/`, `branding/` or the interface in `app/src/main/assets/www` redeploy the website and the web app automatically through the **Pages** workflow.

## Cleanup

Run **Cleanup** to delete old workflow runs and remove leftover files from older repositories.

## Clearing the commit history

Run **Clear Commit History** from the Actions tab to replace the whole history with a single commit. Do this before making a release, because a release tag keeps pointing at the commit it was made from. Leave **Delete all tags** off unless you want to remove the existing releases as well. GitHub does not take workflow files from update packages, so add `.github/workflows/clear-history.yml` to the repository by hand.
