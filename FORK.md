# Turning this scaffold into a true fork

This repo currently holds only the Potoroo scaffold (LICENSE, NOTICE, README,
scripts, ad package). The upstream source is not here yet — it is ~50k lines
and must come across with its commit history, which only a local `git` clone
can do.

## 1. Clone upstream, repoint it at potoroo

```bash
gh repo clone anomalyco/opencode potoroo
cd potoroo
git remote set-url origin git@github.com:PatelAbhay550/potoroo.git
git remote add upstream https://github.com/anomalyco/opencode.git
```

You are now on upstream's `main` at whatever the latest release is
(currently v2.7.0), with full history — every opencode commit is an ancestor.

## 2. Merge the scaffold in

```bash
git fetch origin
git merge origin/main --allow-unrelated-histories -X theirs \
  -m "Merge potoroo scaffold into upstream history"
git push -u origin main
```

`--allow-unrelated-histories` is required because the scaffold and the upstream
history share no common ancestor. `-X theirs` makes the scaffold win where
files overlap (README, LICENSE, NOTICE) — the scaffold LICENSE already
contains the upstream MIT notice, so nothing is lost.

Verify: `git log --oneline | tail -5` should show the earliest opencode
commits, and `git log --oneline | head -5` your scaffold commits.

## 3. Run the rebrand

```bash
bash scripts/potoroo-rebrand.sh
bun install
bun run typecheck
bun run --cwd packages/cli src/index.ts
```

Read the script first — it prints a manual checklist at the end. Two important
points it enforces:

- **`@opencode/pty` is never renamed.** It is a published external npm
  dependency (`0.6.1`), not a workspace package. Renaming it breaks install.
- **`LICENSE` must keep `Copyright (c) 2025 opencode`.** MIT requires the
  original notice to survive in every copy.

## 4. Pulling future upstream releases

```bash
git fetch upstream
git merge upstream/main
```

Expect conflicts in the renamed areas (that is normal for a rebrand fork).
`git checkout --theirs` / `--ours` on those files, then re-run the rebrand
script.

## 5. Publishing

```bash
# packages/cli/package.json
#   "name": "@potoroo/cli"
#   "private": false
npm publish --access public --workspace packages/cli
```

Publish under your own scope. Never publish under `@opencode/*` — that scope
belongs to the upstream project.

## Attribution checklist (do not skip)

- [x] `LICENSE` — MIT text with upstream copyright retained
- [x] `NOTICE` — upstream credit + non-affiliation statement
- [ ] Keep both files in any redistributed build or npm tarball
- [ ] Do not use the "opencode" name or logo to imply endorsement
