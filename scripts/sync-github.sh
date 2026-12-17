#!/usr/bin/env sh
# Publishes main to GitHub as one new commit on top of GitHub's own history,
# so Bitbucket's internal history never leaves the company.
# Usage: scripts/sync-github.sh ["commit message"]
set -eu

if git fetch -q github main 2>/dev/null; then
  [ "$(git rev-parse 'FETCH_HEAD^{tree}')" = "$(git rev-parse 'main^{tree}')" ] && { echo "GitHub is up to date"; exit 0; }
  parent="-p FETCH_HEAD"
else
  parent=""
fi

tag=$(git describe --tags --exact-match main 2>/dev/null || true)
commit=$(git commit-tree 'main^{tree}' $parent -m "${1:-${tag:-Update from $(git rev-parse --short main)}}")
git push github "$commit:refs/heads/main"
[ -z "$tag" ] || git push github "$commit:refs/tags/$tag"
