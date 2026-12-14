import { readDoc, clone, type Doc } from "./model"
import type { BrandLite } from "./ctx"

/* Share link + Remix. The page travels inside the link itself ("/r#…", packed small), so nothing is uploaded and no new
   table or bucket is needed. Your pictures are private files, so they stay home: the shared page shows their spots empty. */

export type Shared = { doc: Doc; handle: string; brand: BrandLite }
export const MAX_LINK = 60000

const toB64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") }
const fromB64 = (t: string) => { const s = atob(t.replace(/-/g, "+").replace(/_/g, "/")); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u }
async function pipe(data: Uint8Array, s: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer())
}

/** The page as it goes into a link: no bin mark, no match squads, no private pictures */
export function forShare(doc: Doc): Doc {
  const d = clone(doc)
  d.binnedAt = null; delete d.meta.squads; d.meta.myTpl = false
  d.pics = {}
  return d
}

export async function encodeShare(doc: Doc, handle: string, brand: BrandLite): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify({ d: forShare(doc), h: handle, b: { ...brand, logo: brand.logo && brand.logo.startsWith("http") && brand.logo.length < 400 ? brand.logo : null } }))
  if (typeof CompressionStream !== "undefined") return "g" + toB64(await pipe(json, new CompressionStream("gzip")))
  return "p" + toB64(json)
}

export async function decodeShare(hash: string): Promise<Shared | null> {
  try {
    const t = hash.replace(/^#/, "")
    if (!t) return null
    const raw = fromB64(t.slice(1))
    const u = t[0] === "g" ? await pipe(raw, new DecompressionStream("gzip")) : t[0] === "p" ? raw : null
    if (!u) return null
    const j = JSON.parse(new TextDecoder().decode(u))
    const doc = readDoc(j.d)
    if (!doc) return null
    const b = j.b ?? {}
    return { doc, handle: String(j.h || "you").slice(0, 40), brand: { color: String(b.color || "#a50044"), color2: String(b.color2 || "#1d4ed8"), logo: typeof b.logo === "string" ? b.logo : null, initial: String(b.initial || j.h?.[0] || "Y").slice(0, 1).toUpperCase() } }
  } catch { return null }
}
