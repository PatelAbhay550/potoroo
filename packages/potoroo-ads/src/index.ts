/**
 * packages/potoroo-ads/src/index.ts
 *
 * Potoroo's ad layer on top of `@carbonads/sdk` (Carbon Ads for CLIs, early access).
 *
 * WHY fetchAd() AND NOT <CarbonAd />:
 *   Carbon ships Ink (React) components. opencode's TUI is OpenTUI + SolidJS,
 *   so the React component will not drop in. Carbon's own docs point to
 *   fetchAd() for "any custom surface" — it returns text, images, logo, and
 *   background color.
 *
 * WHAT WE BUILD OURSELVES (per Carbon's public "not built yet" list):
 *   - CI / piped-output detection      -> isRenderableSurface()
 *   - User opt-out flag                -> POTOROO_NO_ADS
 *   - Offline ad cache                 -> in-memory only; falls back to house ad
 *   - Impression reporting             -> beacons are returned, not fired
 *
 * Carbon's guarantees we rely on:
 *   - hard 5s cap on every request; failures render nothing
 *   - zero user data: request carries zone key, placement, SDK version only
 *   - ads rotate only when a session changes, 30s minimum display
 */

// ---------------------------------------------------------------------------
// Types (loose until the early-access SDK pins them)
// ---------------------------------------------------------------------------

export type Placement = "post-command" | "session-end" | "status-panel"

export type Ad = {
  id: string
  /** Plain-text body. Always present. */
  text: string
  /** Advertiser name, e.g. "Fly.io" */
  advertiser?: string
  cta?: string
  url?: string
  /** Optional creative for image-capable terminals */
  imageUrl?: string
  logoUrl?: string
  backgroundColor?: string
  /** Prebuilt beacons — we must fire these; the SDK does not. */
  impressionBeaconUrl?: string
  clickBeaconUrl?: string
}

type FetchAdArgs = {
  zoneKey: string
  placement: Placement
  interactionId?: string
  signal?: AbortSignal
}

// Lazy so a missing/failed SDK never breaks the CLI at import time.
async function sdkFetchAd(args: FetchAdArgs): Promise<Ad | null> {
  try {
    const sdk = await import("@carbonads/sdk")
    // @ts-expect-error -- signature unverified while in early access
    const ad = await sdk.fetchAd(args)
    return ad ?? null
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Opt-out, CI gating, fail-safe
// ---------------------------------------------------------------------------

export function adsEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (env.POTOROO_NO_ADS === "1" || env.POTOROO_NO_ADS === "true") return false
  if (env.CI) return false
  if (!env.POTOROO_CARBON_ZONE) return false
  return true
}

/** Never show an ad into a pipe, a file, or a non-TTY. */
export function isRenderableSurface(): boolean {
  return Boolean(process.stdout.isTTY)
}

const HARD_TIMEOUT_MS = 5_000 // Carbon's own cap; enforced again defensively.
const MIN_DISPLAY_MS = 30_000 // Carbon's minimum display window.

let lastShownAt = 0

export function canRotateNow(now: number = Date.now()): boolean {
  return now - lastShownAt >= MIN_DISPLAY_MS
}

// ---------------------------------------------------------------------------
// House ad fallback — shown when the network fails or we're offline.
// Keeping this local means Potoroo never renders an empty box.
// ---------------------------------------------------------------------------

const HOUSE_AD: Ad = {
  id: "house",
  advertiser: "Potoroo",
  text: "Potoroo is free and ad-supported. Sponsor a placement ->",
  cta: "potoroo.dev/sponsor",
  url: "https://potoroo.dev/sponsor",
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export type GetAdOptions = {
  /** Rotate key: use the session id so an ad never swaps mid-answer. */
  interactionId: string
  placement?: Placement
  allowHouseAd?: boolean
}

export async function getAd(opts: GetAdOptions): Promise<Ad | null> {
  if (!adsEnabled() || !isRenderableSurface()) return null
  if (!canRotateNow()) return null

  const zoneKey = process.env.POTOROO_CARBON_ZONE!
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), HARD_TIMEOUT_MS)

  let ad: Ad | null = null
  try {
    ad = await sdkFetchAd({
      zoneKey,
      placement: opts.placement ?? "session-end",
      interactionId: opts.interactionId,
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timer)
  }

  if (!ad) return opts.allowHouseAd === false ? null : HOUSE_AD

  lastShownAt = Date.now()
  fireImpression(ad)
  return ad
}

/** Carbon returns impression beacons but does not fire them. So we do. */
function fireImpression(ad: Ad): void {
  if (!ad.impressionBeaconUrl) return
  void fetch(ad.impressionBeaconUrl, { method: "GET", keepalive: true }).catch(() => {})
}

export function recordClick(ad: Ad): void {
  if (ad.clickBeaconUrl) {
    void fetch(ad.clickBeaconUrl, { method: "GET", keepalive: true }).catch(() => {})
  }
}

export function resetRotationForTests(): void {
  lastShownAt = 0
}
