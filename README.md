# Potoroo

> **Status: scaffold.** The upstream source has not been imported yet — see
> [FORK.md](./FORK.md) for the two commands that turn this into a true fork
> with full commit history.

Ad-funded AI coding agent for the terminal. Potoroo is an independent fork of
[opencode](https://github.com/anomalyco/opencode), used under the MIT License.

## Why Potoroo

Free to use. Monetized with a single, discreet sponsor line shown between agent
sessions — never mid-answer, never in piped or CI output, and never tracking you.
No account required. Bring your own model key, or point it at a free tier.

## Ads, honestly

Potoroo shows **one** sponsor placement:

| Property | Behavior |
| --- | --- |
| Placement | Status panel / session end — rotates only when a session changes |
| Minimum display | 30 seconds |
| Hard timeout | 5 seconds, then nothing renders |
| Data collected | None. Request carries zone key, placement, SDK version only |
| Opt out | `POTOROO_NO_ADS=1` |
| Suppressed in | CI, non-TTY, piped output |
| Offline | Falls back to a local house ad — never an empty box |

Ad delivery uses [Carbon Ads for CLIs](https://www.carbonads.net/cli) (early
access). Note their exclusivity policy: Carbon requires that a surface run no
other ad network, so this project does not mix networks.

## Repository layout

```
packages/potoroo-ads/   Ad layer (@potoroo/ads) built on @carbonads/sdk
scripts/potoroo-rebrand.sh   Renaming script applied to the upstream fork
NOTICE                  Upstream attribution (required — do not delete)
LICENSE                 MIT, upstream copyright retained
```

## Install

Not published yet. Planned: `npm i -g @potoroo/cli`.

## Development

Requires **Bun 1.4.4** (the version pinned by upstream).

```bash
bun install
bun run typecheck
bun run --cwd packages/cli src/index.ts
```

## License

MIT — see [LICENSE](./LICENSE). Original copyright (c) 2025 opencode; Potoroo
modifications copyright (c) 2025 Abhay Patel.

Potoroo is **not** affiliated with, endorsed by, or sponsored by the opencode
project or its maintainers. See [NOTICE](./NOTICE).
