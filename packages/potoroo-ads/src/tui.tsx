/**
 * packages/potoroo-ads/src/tui.tsx
 *
 * SolidJS ad panel for opencode's TUI (OpenTUI + SolidJS).
 *
 * Usage in the status area:
 *
 *   import { CarbonAdPanel } from "@potoroo/ads/tui"
 *   <CarbonAdPanel sessionId={session.id} />
 *
 * Rendered as plain text by default. Only render `ad.imageUrl` after an OpenTUI
 * capability check confirms the terminal supports inline images.
 */

import { createSignal, createEffect, Show, onCleanup } from "solid-js"
import { getAd, recordClick, type Ad, type Placement } from "./index"

export function CarbonAdPanel(props: { sessionId: string; placement?: Placement }) {
  const [ad, setAd] = createSignal<Ad | null>(null)

  createEffect(() => {
    const sid = props.sessionId // re-runs only when the session changes
    let cancelled = false
    getAd({ interactionId: sid, placement: props.placement }).then((a) => {
      if (!cancelled) setAd(a)
    })
    onCleanup(() => {
      cancelled = true
    })
  })

  return (
    <Show when={ad()}>
      {(a) => (
        <box borderStyle="rounded" paddingX={1} flexDirection="column">
          <text>
            <b>{a().advertiser ?? "Sponsored"}</b>
          </text>
          <text>{a().text}</text>
          <Show when={a().cta}>
            <text fg="cyan">{a().cta} -></text>
          </Show>
          <text fg="gray">ads via Carbon</text>
        </box>
      )}
    </Show>
  )
}

/** Plain-text one-shot card for headless / post-command surfaces. */
export function adToText(ad: Ad): string {
  const parts = [ad.advertiser ? `${ad.advertiser}: ${ad.text}` : ad.text]
  if (ad.cta && ad.url) parts.push(`${ad.cta} ${ad.url}`)
  parts.push("(ads via Carbon — opt out with POTOROO_NO_ADS=1)")
  return parts.join("\n")
}

export { recordClick }
