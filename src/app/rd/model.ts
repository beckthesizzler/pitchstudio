/* Report and Design: one document shape for all 16 templates. Text, numbers, pitches, pictures and rows live in plain
   maps keyed by name, so switching a mode keeps every word: a mode only changes how the same keys are drawn. */

export type TplId =
  | "gameReport" | "micro" | "journal" | "twoState"
  | "playerAnalysis" | "playerReport" | "playerCard" | "compared" | "top" | "phaseWheel"
  | "matrix" | "iconGrid" | "venn" | "article" | "zones"
  | "blank"
export type Door = "match" | "player" | "idea"

export type Pt = [number, number]
/** A player or marker on a pitch, in pitch units (0–105 along, 0–68 across; the team attacks to the right) */
export type Dot = {
  id: string
  t: string          // how it is drawn: "on" (with the ball), "off" (without), "us", "them", "key"…; each template styles its own
  name?: string
  num?: string
  x: number; y: number
  pair?: string      // a dot this one is joined to by a faint dashed line
  lab?: "above" | "below" | "left" | "right" | "none"
}
export type Arrow = { id: string; kind: "ball" | "run" | "carry"; a: Pt; b: Pt; bend?: number; n?: number; nt?: number; col?: string; both?: boolean; flat?: boolean }
export type Zone = { id: string; x: number; y: number; w: number; h: number; shape?: "rect" | "oval"; label?: string; kind?: string; col?: string; lab?: "above" | "below" | "inside" }
export type Tag = { id: string; x: number; y: number; text: string; kind?: string }
export type PitchData = { dots: Dot[]; arrows: Arrow[]; zones: Zone[]; tags: Tag[]; pod?: string }
export type Goal = { id: string; m: number; name: string; side: "us" | "them" }
/** A picture spot: the picture's address and how it is cropped (x, y: 0–1 centre; z: zoom 1–4) */
export type Pic = { src: string; x: number; y: number; z: number }
export type Row = Record<string, string | number>

export type Fixture = {
  id: string; home: string; away: string; hs?: number | null; as?: number | null
  comp: string; date: string; venue?: string; round?: string; status: "played" | "next"
  goals?: Goal[]
}
export type SquadMan = { name: string; num?: string; pos: "GK" | "DF" | "MF" | "FW"; out?: boolean }
export type Squad = { team: string; short: string; colour: string; men: SquadMan[] }

export type Doc = {
  v: 2
  tpl: TplId
  mode: string
  pal: number
  f: Record<string, string>         // words (limited HTML: <b>, <em>, <br>)
  n: Record<string, number>         // numbers (scores, the balance dial)
  p: Record<string, PitchData>      // pitches
  g: Goal[]                         // the goal timeline
  pics: Record<string, Pic>         // picture spots
  rows: Record<string, Row[]>       // repeating rows (rankings, bullets, teams…)
  hide: string[]                    // deleted blocks
  off: Record<string, Pt>           // moved blocks
  on: string[]                      // optional blocks switched on
  meta: {
    title?: string
    us?: string; them?: string     // the team the report is about, and the opponent
    fixture?: string
    match?: { home: string; away: string; hs?: number | null; as?: number | null }   // for the library cards
    subject?: string               // the player (or idea) a piece is about
    squads?: Squad[]               // the two squads it was made from (ours first)
    madeWith: boolean
    example?: boolean              // still the untouched example
    myTpl?: boolean                // saved as my template
    page?: string                  // blank page size
    bgc?: string                   // blank page background
  }
  binnedAt?: string | null
}

export const newId = () => Math.random().toString(36).slice(2, 10)

export const emptyPitch = (): PitchData => ({ dots: [], arrows: [], zones: [], tags: [] })

export function blankDoc(tpl: TplId, mode = ""): Doc {
  return { v: 2, tpl, mode, pal: 0, f: {}, n: {}, p: {}, g: [], pics: {}, rows: {}, hide: [], off: {}, on: [], meta: { madeWith: true } }
}

/** Anything read back from the database, made safe. Returns null for anything that isn't a Report and Design document. */
export function readDoc(raw: unknown): Doc | null {
  if (!raw || typeof raw !== "object") return null
  const r = raw as Partial<Doc>
  if (r.v !== 2 || typeof r.tpl !== "string") return null
  const obj = <T,>(v: unknown, d: T): T => (v && typeof v === "object" && !Array.isArray(v) ? (v as T) : d)
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
  return {
    v: 2, tpl: r.tpl as TplId, mode: typeof r.mode === "string" ? r.mode : "", pal: typeof r.pal === "number" ? r.pal : 0,
    f: obj(r.f, {}), n: obj(r.n, {}), p: obj(r.p, {}), g: arr(r.g), pics: obj(r.pics, {}), rows: obj(r.rows, {}),
    hide: arr(r.hide), off: obj(r.off, {}), on: arr(r.on),
    meta: { madeWith: true, ...obj(r.meta, {}) }, binnedAt: typeof r.binnedAt === "string" ? r.binnedAt : null,
  }
}

/** Plain text of a stored field */
export const plain = (html: string | undefined) => (html ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim()

export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
