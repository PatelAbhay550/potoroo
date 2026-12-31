#!/usr/bin/env bash
# potoroo-rebrand.sh — rename an opencode fork to "potoroo"
#
# Run from the repo root AFTER the upstream source is in place:
#   bash scripts/potoroo-rebrand.sh
#
# Verified against opencode v2.7.0 (MIT, Copyright (c) 2025 opencode).

set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

echo "==> 0. Sanity checks"
[[ -f LICENSE ]] || { echo "no LICENSE — wrong directory?"; exit 1; }
grep -q "MIT License" LICENSE || { echo "expected MIT LICENSE"; exit 1; }
grep -q "Copyright (c) 2025 opencode" LICENSE || echo "WARN: LICENSE text differs from v2.7.0"
[[ -d packages/cli ]] || { echo "packages/cli not found — scaffold only, source not imported"; exit 1; }

# Never touch these — they are PUBLISHED EXTERNAL deps, not workspace packages.
#   @opencode/pty            (npm version "0.6.1", vendored separately)
#   anything in node_modules, dist, .git
PROTECT='@opencode/pty|node_modules|/dist/|\.git/'

files() { git grep -Il -- "$@" | grep -Ev "$PROTECT" || true; }

echo "==> 1. Package scope: @opencode/* -> @potoroo/* (workspace refs only)"
files '@opencode/' | xargs -r sed -i.bak -E \
  's#@opencode/(cli|core|server|tui|util|client|plugin|schema|protocol|script|ai)#@potoroo/\1#g'
find . -name '*.bak' -not -path './node_modules/*' -delete

echo "==> 2. Root package name + repository"
sed -i.bak -E \
  -e 's/"name": "opencode"/"name": "potoroo"/' \
  -e 's#"url": "https://github.com/anomalyco/opencode"#"url": "https://github.com/PatelAbhay550/potoroo"#' \
  package.json
sed -i.bak -E \
  -e 's#"url": "git\\+https://github.com/anomalyco/opencode\\.git"#"url": "git+https://github.com/PatelAbhay550/potoroo.git"#' \
  packages/*/package.json
find . -name '*.bak' -not -path './node_modules/*' -delete

echo "==> 3. CLI package bin entries"
sed -i.bak -E \
  -e 's#"opencode": "\./bin/opencode\.cjs"#"potoroo": "./bin/potoroo.cjs"#' \
  -e 's#"opencode2": "\./bin/opencode2\.cjs"#"potoroo2": "./bin/potoroo2.cjs"#' \
  packages/cli/package.json
find . -name '*.bak' -not -path './node_modules/*' -delete

echo "==> 4. Rename bin launcher files"
for f in packages/cli/bin/opencode.cjs packages/cli/bin/opencode2.cjs \
         packages/cli/bin/opencode packages/cli/bin/opencode2; do
  [[ -e "$f" ]] || continue
  git mv -f "$f" "${f/opencode/potoroo}"
done

echo "==> 5. Env var prefix: OPENCODE_ -> POTOROO_"
# NOTE: breaking change for existing config/CI. Document it in CHANGELOG.
files 'OPENCODE_' | xargs -r sed -i.bak -E 's/\bOPENCODE_/POTOROO_/g'
find . -name '*.bak' -not -path './node_modules/*' -delete

echo "==> 6. Config/home dir: .opencode -> .potoroo"
files '\.opencode' | xargs -r sed -i.bak -E 's#\.opencode#.potoroo#g'
find . -name '*.bak' -not -path './node_modules/*' -delete

echo "==> 7. Docs / site URLs: opencode.ai -> potoroo.dev"
files 'opencode\.ai' | xargs -r sed -i.bak -E 's#https?://(www\.)?opencode\.ai#https://potoroo.dev#g'
find . -name '*.bak' -not -path './node_modules/*' -delete

echo "==> 8. Remove upstream logos (replace with potoroo art)"
for l in .github/assets/logo-ornate-dark.svg .github/assets/logo-ornate-light.svg; do
  [[ -e "$l" ]] && git rm -f "$l" || true
done

cat <<'EOF'

==> 9. MANUAL STEPS — the script cannot do these
  [ ] Rewrite README.md (upstream has ~25 translated READMEs — delete or rewrite)
  [ ] Keep LICENSE untouched — it must retain "Copyright (c) 2025 opencode"
  [ ] Keep NOTICE in any redistributed build or npm tarball
  [ ] Replace the TUI ASCII banner + wordmark in packages/tui
  [ ] Remove opencode.ai/install curl script + brew/pacman/nix/AUR install lines
  [ ] Trim .github/workflows/release.yml to targets you actually publish
  [ ] Review OPENCODE_* -> POTOROO_* diff: some names may be user-visible strings
  [ ] Wire packages/potoroo-ads into the TUI status panel
  [ ] grep -ri "opencode" --exclude-dir={node_modules,.git} | wc -l   # expect leftovers
  [ ] bun run typecheck && bun run lint
EOF
