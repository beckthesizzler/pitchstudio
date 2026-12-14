import { useRef, type CSSProperties, type ReactNode } from "react"
import { usePage } from "../ctx"
import { Sign, Stamp } from "../blocks"
import { GameShot } from "../shot"
import { T } from "../text"
import { Label, Pitch, type Region } from "../pitch"
import { Dial, Timeline, useScore } from "../parts"
import { PHASES, Wheel, bias, useRatings, type Rating } from "../phase"
import { FORMATIONS, formation, relay } from "../team"
import { blankDoc, newId, plain, type Doc, type Dot, type Pt, type Row } from "../model"
import { COND, HAND, INTER, MONO, PALETTES, SERIF } from "../tokens"
import type { TplDef } from "./types"

/* Start from scratch (image 06): a blank page built from our blocks. Every block here is one of the pieces the 16
   templates are made from. Blocks sit anywhere on the page: select one to move, resize, recolour, copy, save or delete it.
   Words, pitches and pictures of a block all live under its id (the id, or id_something) so a block can be copied or saved whole. */

export type Kind = "text" | "heading" | "shot" | "shape" | "arrow" | "table" | "full" | "half" | "players" | "formation" | "timeline" | "dial" | "wheel" | "venn" | "matrix" | "score" | "pin" | "ranking" | "brand"

export const SIZES: Record<string, { name: string; w: number; h: number }> = {
  x: { name: "X 4:5", w: 1080, h: 1350 }, square: { name: "Square", w: 1080, h: 1080 }, story: { name: "Story", w: 1080, h: 1920 },
  a4: { name: "A4", w: 1080, h: 1527 }, carousel: { name: "Carousel", w: 1080, h: 1350 },
}
const sizeOf = (d: Doc) => SIZES[d.mode] ?? SIZES.x
export const slides = (d: Doc) => (d.mode === "carousel" ? Math.max(2, Math.min(10, d.n.slides ?? 3)) : 1)

const SWATCH = ["#a50044", "#1d4ed8", "#e8b21a", "#16161a", "#2f6b45", "#6b675f"]
const FACE: { head: string[]; body: string[] } = { head: [COND, INTER, SERIF], body: [INTER, SERIF, HAND] }
export const FACE_NAME = { head: ["Barlow", "Inter", "Lora"], body: ["Inter", "Lora", "Kalam"] }
const TEXTSIZE = [28, 38, 52]
const PITCH_LOOK = { turf: "var(--pitch)", stripes: 6, stripe: 0.16, lines: "rgba(255,255,255,0.7)", lineW: 1.4, radius: 6, marks: true }
const HALF: Region = [52.5, 0, 105, 68]
const WHEEL_COL: Record<Rating, string> = { strong: "#3fae5a", neutral: "#e8b21a", weak: "#e07a3a", low: "#8a8f98" }

/* ── the catalogue (the left rail) ── */
type Def = { kind: Kind; label: string; icon: string; group: "BASICS" | "FOOTBALL"; nw: number; nh: (d: Doc, r: Row) => number; fluid?: boolean; seed?: (d: Doc, id: string) => void }
const rowsOf = (d: Doc, id: string, def: number) => Math.max(1, Math.min(12, d.n[`${id}_n`] ?? def))
export const CATALOGUE: Def[] = [
  { kind: "text", label: "Text", icon: "T", group: "BASICS", nw: 520, nh: () => 90, fluid: true },
  { kind: "heading", label: "Heading", icon: "H", group: "BASICS", nw: 984, nh: () => 100, fluid: true },
  { kind: "shot", label: "Game Shot", icon: "▣", group: "BASICS", nw: 480, nh: () => 300 },
  { kind: "shape", label: "Shape", icon: "◆", group: "BASICS", nw: 260, nh: () => 170 },
  { kind: "arrow", label: "Arrow", icon: "↗", group: "BASICS", nw: 320, nh: () => 80 },
  { kind: "table", label: "Table", icon: "▦", group: "BASICS", nw: 560, nh: (d, r) => Math.max(1, d.n[`${r.id}_rows`] ?? 3) * 58 },
  { kind: "full", label: "Full pitch", icon: "▭", group: "FOOTBALL", nw: 640, nh: () => 412, seed: (d, id) => { d.p[id] = { dots: [], arrows: [], zones: [], tags: [] } } },
  { kind: "half", label: "Half pitch", icon: "◧", group: "FOOTBALL", nw: 420, nh: () => 544, seed: (d, id) => { d.p[id] = { dots: [], arrows: [], zones: [], tags: [] } } },
  { kind: "players", label: "Players", icon: "●", group: "FOOTBALL", nw: 380, nh: (d, r) => rowsOf(d, String(r.id), 5) * 56, seed: (d, id) => { d.n[`${id}_n`] = 5 } },
  { kind: "formation", label: "Formation", icon: "⋯", group: "FOOTBALL", nw: 640, nh: () => 412, seed: (d, id) => { d.p[id] = { dots: formation("4-3-3").on.map(p => ({ id: newId(), t: "us", x: p[0], y: p[1] })), arrows: [], zones: [], tags: [] }; d.f[`${id}_fm`] = "4-3-3" } },
  { kind: "timeline", label: "Timeline", icon: "—◆—", group: "FOOTBALL", nw: 900, nh: () => 96 },
  { kind: "dial", label: "Balance dial", icon: "8/10", group: "FOOTBALL", nw: 460, nh: () => 200 },
  { kind: "wheel", label: "Phase wheel", icon: "✹", group: "FOOTBALL", nw: 340, nh: () => 340 },
  { kind: "venn", label: "Venn", icon: "◎", group: "FOOTBALL", nw: 480, nh: () => 440 },
  { kind: "matrix", label: "2×2 matrix", icon: "⊞", group: "FOOTBALL", nw: 460, nh: () => 470 },
  { kind: "score", label: "Score header", icon: "2–1", group: "FOOTBALL", nw: 760, nh: () => 130 },
  { kind: "pin", label: "Pin", icon: "①", group: "FOOTBALL", nw: 76, nh: () => 76 },
  { kind: "ranking", label: "Ranking rows", icon: "▤", group: "FOOTBALL", nw: 520, nh: (d, r) => rowsOf(d, String(r.id), 5) * 60, seed: (d, id) => { d.n[`${id}_n`] = 5 } },
]
export const BRAND_DEF: Def = { kind: "brand", label: "Your brand", icon: "★", group: "BASICS", nw: 260, nh: () => 110 }
const defOf = (k: string) => (k === "brand" ? BRAND_DEF : CATALOGUE.find(c => c.kind === k)) as Def

export const newBlockId = () => "b" + newId().slice(0, 5)
export const blocksOf = (d: Doc): Row[] => d.rows.blk ?? []
const heightOf = (d: Doc, r: Row) => { const df = defOf(String(r.kind)); const s = Number(r.w) / df.nw; return df.nh(d, r) * (df.fluid ? 1 : s) }
export const bottomOf = (d: Doc, pg: number) => blocksOf(d).filter(r => Number(r.pg ?? 0) === pg).reduce((m, r) => Math.max(m, Number(r.y) + heightOf(d, r)), 0)

/** Adds a block at a spot on the page (or below what is already there) and returns its id */
export function addBlock(d: Doc, kind: Kind, pg: number, at?: { x: number; y: number }, withId?: string): string {
  const df = defOf(kind), id = withId ?? newBlockId()
  const W = sizeOf(d).w
  const w = df.fluid ? Math.min(df.nw, W - 96) : Math.min(df.nw, W - 96)
  const x = at ? Math.max(0, Math.min(W - w, Math.round(at.x - w / 2))) : Math.round((W - w) / 2)
  const y = at ? Math.max(0, Math.round(at.y - 30)) : Math.min(sizeOf(d).h - 120, bottomOf(d, pg) + (blocksOf(d).some(r => Number(r.pg ?? 0) === pg) ? 36 : 60))
  ;(d.rows.blk ??= []).push({ id, kind, x, y, w, pg, c: 0, v: 0, r: 0 })
  df.seed?.(d, id)
  return id
}
const mine = (key: string, id: string) => key === id || key.startsWith(id + "_")
const ownKeys = (m: Record<string, unknown>, id: string) => Object.keys(m).filter(k => mine(k, id))

export function copyBlock(d: Doc, id: string, nid: string): boolean {
  const r = blocksOf(d).find(x => x.id === id)
  if (!r) return false
  ;(d.rows.blk ??= []).push({ ...r, id: nid, x: Number(r.x) + 36, y: Number(r.y) + 36 })
  const re = (k: string) => nid + k.slice(id.length)
  for (const k of ownKeys(d.f, id)) d.f[re(k)] = d.f[k]
  for (const k of ownKeys(d.n, id)) d.n[re(k)] = d.n[k]
  for (const k of ownKeys(d.p, id)) d.p[re(k)] = JSON.parse(JSON.stringify(d.p[k]))
  for (const k of ownKeys(d.pics, id)) d.pics[re(k)] = { ...d.pics[k] }
  for (const k of ownKeys(d.rows, id)) d.rows[re(k)] = JSON.parse(JSON.stringify(d.rows[k]))
  return true
}
export function removeBlock(d: Doc, id: string) {
  d.rows.blk = blocksOf(d).filter(r => r.id !== id)
  for (const m of [d.f, d.n, d.p, d.pics, d.rows] as Record<string, unknown>[]) for (const k of ownKeys(m, id)) delete m[k]
}

/** A block lifted out of the page so it can be saved and put on any page later */
export type SavedBlock = { name: string; kind: Kind; w: number; c: number; v: number; r: number; f: Record<string, string>; n: Record<string, number>; p: Doc["p"]; pics: Doc["pics"]; rows: Doc["rows"] }
export function liftBlock(d: Doc, id: string): SavedBlock | null {
  const r = blocksOf(d).find(x => x.id === id)
  if (!r) return null
  const pick = <T,>(m: Record<string, T>) => Object.fromEntries(ownKeys(m, id).map(k => [id === k ? "" : k.slice(id.length), m[k]])) as Record<string, T>
  const nm = plain(d.f[`${id}_t`] ?? d.f[`${id}_h`] ?? "") || defOf(String(r.kind)).label
  return JSON.parse(JSON.stringify({ name: nm.slice(0, 28), kind: r.kind, w: r.w, c: r.c, v: r.v, r: r.r, f: pick(d.f), n: pick(d.n), p: pick(d.p), pics: pick(d.pics), rows: pick(d.rows) }))
}
export function dropSaved(d: Doc, s: SavedBlock, pg: number, withId?: string): string {
  const id = addBlock(d, s.kind, pg, undefined, withId)
  const r = blocksOf(d).find(x => x.id === id)!
  Object.assign(r, { w: s.w, c: s.c, v: s.v, r: s.r })
  const put = <T,>(to: Record<string, T>, from: Record<string, T>) => { for (const [k, v] of Object.entries(from)) to[id + k] = JSON.parse(JSON.stringify(v)) }
  put(d.f, s.f); put(d.n, s.n); put(d.p, s.p); put(d.pics, s.pics); put(d.rows, s.rows ?? {})
  return id
}

/* ── one block on the page ── */
const col = (c: number) => SWATCH[c % SWATCH.length]

function Body({ r }: { r: Row }) {
  const P = usePage()
  const id = String(r.id), kind = String(r.kind) as Kind
  const c = Number(r.c) || 0, v = Number(r.v) || 0
  const hf = FACE.head[P.doc.n._hf ?? 0], bf = FACE.body[P.doc.n._bf ?? 0]
  switch (kind) {
    case "text": return <T k={`${id}_t`} className="bl-text" style={{ fontSize: TEXTSIZE[v], fontFamily: bf, color: c === 0 ? "var(--ink)" : c === 1 ? "var(--acc)" : "var(--mut)" }} q="Click anywhere and type." />
    case "heading": return <T k={`${id}_t`} className="bl-head" fit={84} style={{ fontFamily: hf, color: c === 0 ? "var(--ink)" : "var(--acc)" }} q="YOUR HEADLINE" />
    case "shot": {
      const k = `${id}_s`, empty = !P.doc.pics[k] && !(P.doc.rows[`${k}men`] ?? []).length && !(P.doc.p[`${k}tags`]?.dots ?? []).length
      return <div className="bl-shotbox"><GameShot k={k} w={480} h={300} n={1 + blocksOf(P.doc).filter(q => q.kind === "shot").findIndex(q => q.id === id)} radius={6} />
        {empty && <div className={`bl-drop${P.edit ? " on" : ""}`}>{P.edit && <span>Drop a block<br />or a Game Shot</span>}</div>}</div>
    }
    case "shape": {
      const fill = col(c)
      const dark = ["#16161a", "#a50044", "#1d4ed8", "#2f6b45", "#6b675f"].includes(fill)
      return <div className="bl-shape"><svg width={260} height={170}>{v === 0 ? <rect x={2} y={2} width={256} height={166} rx={14} fill={fill} /> : v === 1 ? <ellipse cx={130} cy={85} rx={128} ry={83} fill={fill} /> : <polygon points="130,2 258,85 130,168 2,85" fill={fill} />}</svg>
        <T k={`${id}_t`} className="lab" optional glue={false} style={{ color: dark ? "#fff" : "#16161a" }} q="Label" /></div>
    }
    case "arrow": return <svg width={320} height={80} style={{ transform: `rotate(${Number(r.r) || 0}deg)`, display: "block", overflow: "visible" }}><line x1={8} y1={40} x2={296} y2={40} stroke={col(c)} strokeWidth={8} strokeLinecap="round" /><polygon points="312,40 282,20 282,60" fill={col(c)} /></svg>
    case "table": {
      const rows = Math.max(1, P.doc.n[`${id}_rows`] ?? 3), cols = Math.max(1, P.doc.n[`${id}_cols`] ?? 3)
      return <div className="bl-table" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>{Array.from({ length: rows * cols }, (_, i) => { const a = Math.floor(i / cols), b = i % cols; return <T key={i} k={`${id}_c${a}_${b}`} className={`cell${a === 0 ? " hd" : ""}`} single glue={false} optional q={a === 0 ? "Title" : "…"} /> })}</div>
    }
    case "full": case "half": return <BlockPitch id={id} half={kind === "half"} />
    case "formation": return <BlockPitch id={id} half={false} formation />
    case "players": {
      const n = rowsOf(P.doc, id, 5)
      return <div className="bl-list">{Array.from({ length: n }, (_, i) => <div key={i} className="row"><T k={`${id}_k${i}`} as="span" className="nm" single glue={false} optional q="#" /><T k={`${id}_p${i}`} as="span" className="pl" single glue={false} q="Player" /></div>)}</div>
    }
    case "ranking": {
      const n = rowsOf(P.doc, id, 5)
      const vals = Array.from({ length: n }, (_, i) => parseFloat(plain(P.doc.f[`${id}_v${i}`])) || 0), top = Math.max(1, ...vals)
      return <div className="bl-rank">{Array.from({ length: n }, (_, i) => <div key={i} className="row"><b>{i + 1}</b><div className="mid"><T k={`${id}_n${i}`} className="n" single glue={false} q="Name" /><i style={{ width: `${(vals[i] / top) * 100}%`, background: "var(--acc)" }} /></div><T k={`${id}_v${i}`} className="v" single glue={false} q="0" /></div>)}</div>
    }
    case "timeline": return <div className="bl-tl"><Timeline w={900} /></div>
    case "dial": return <BlockDial id={id} />
    case "wheel": return <BlockWheel id={id} />
    case "venn": return (
      <div className="bl-venn">
        <svg width={480} height={440}><circle cx={190} cy={170} r={140} fill="var(--acc)" fillOpacity={0.3} /><circle cx={290} cy={170} r={140} fill="var(--acc2)" fillOpacity={0.3} /><circle cx={240} cy={266} r={140} fill="var(--gold)" fillOpacity={0.42} /></svg>
        <T k={`${id}_1`} className="t t1" single glue={false} q="FIRST" /><T k={`${id}_2`} className="t t2" single glue={false} q="SECOND" /><T k={`${id}_3`} className="t t3" single glue={false} q="THIRD" /><T k={`${id}_0`} className="t t0" single glue={false} optional q="ALL" />
      </div>)
    case "matrix": return (
      <div className="bl-mx">
        <T k={`${id}_ay`} className="ax top" single glue={false} optional q="UP AXIS" /><T k={`${id}_ax`} className="ax right" single glue={false} optional q="ACROSS AXIS" />
        {[1, 2, 3, 4].map(i => <div key={i} className={`q q${i}`}><T k={`${id}_q${i}`} className="qt" glue={false} q="Box name" /></div>)}
      </div>)
    case "score": return (
      <div className="bl-score"><T k={`${id}_h`} className="tm" single glue={false} q="HOME" /><T k={`${id}_s`} className="sc" single glue={false} q="0–0" /><T k={`${id}_a`} className="tm r" single glue={false} q="AWAY" /></div>)
    case "pin": return <div className="bl-pin" style={{ background: col(c) }}><T k={`${id}_t`} as="span" single glue={false} q="1" /></div>
    case "brand": return <div className="bl-brand"><Stamp size={96} /><b>@{P.handle}</b></div>
  }
}
function BlockDial({ id }: { id: string }) {
  const s = useScore({ k: id, big: 54, steps: 10 })
  return <div className="bl-dial"><div className="top"><T k={`${id}_t`} className="cap" single glue={false} q="What it measures" />{s.num}</div><Dial k={id} w={460} left="LOW" right="HIGH" /></div>
}

function BlockPitch({ id, half, formation: isFm }: { id: string; half?: boolean; formation?: boolean }) {
  const P = usePage()
  const w = half ? 420 : 640, h = half ? 544 : 412
  const dot = (d: Dot, p: Pt): ReactNode => <g><circle cx={p[0]} cy={p[1]} r={9.5} fill={d.t === "them" ? "var(--acc2)" : "var(--acc)"} stroke="#fff" strokeWidth={2.2} /><Label p={p} d={d} text={d.name ?? ""} size={13} gap={16} /></g>
  return <Pitch k={id} w={w} h={h} region={half ? HALF : undefined} look={PITCH_LOOK} dot={dot} hint={false} maxDots={isFm ? 22 : 30} adders={isFm ? undefined : [{ t: "us", label: "+ Ours" }, { t: "them", label: "+ Theirs" }]} />
}

function BlockWheel({ id }: { id: string }) {
  const rt = useRatings()
  return <div className="bl-wheel"><Wheel r={158} rIn={54} colours={WHEEL_COL} track="rgba(120,112,98,0.28)" hub="var(--bg)" dots gap={1.4} dashOut={8} dash="rgba(120,112,98,0.5)"
    center={<div className="hub"><T k={`${id}_t`} className="hn" single glue={false} optional q="Name" /><span>{bias(rt)}</span></div>} /></div>
}

const CYCLE: Partial<Record<Kind, number>> = { shape: 6, arrow: 6, pin: 6, text: 3, heading: 2 }

function Block({ r }: { r: Row }) {
  const P = usePage()
  const id = String(r.id), kind = String(r.kind) as Kind
  const df = defOf(kind)
  const sel = P.edit && P.sel === id
  const ref = useRef<HTMLDivElement>(null)
  const W = sizeOf(P.doc).w
  const x = Number(r.x), y = Number(r.y), w = Number(r.w)
  const s = df.fluid ? 1 : w / df.nw
  const h = df.nh(P.doc, r) * s
  const upd = (fn: (b: Row, d: Doc) => void) => P.set(d => { const b = blocksOf(d).find(q => q.id === id); if (b) fn(b, d) })
  const scaleOfPage = () => { const pg = ref.current?.closest(".rd-page") as HTMLElement | null; return pg ? pg.getBoundingClientRect().width / pg.offsetWidth : 1 }
  const drag = (mode: "move" | "size") => (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation()
    const k = scaleOfPage(), sx = e.clientX, sy = e.clientY, x0 = x, y0 = y, w0 = w
    const mv = (ev: PointerEvent) => {
      const dx = (ev.clientX - sx) / k, dy = (ev.clientY - sy) / k
      if (mode === "move") {
        let nx = Math.max(-w0 / 2, Math.min(W - w0 / 2, x0 + dx)); const ny = Math.max(0, y0 + dy)
        // back into line with the page's left edge, its middle or its right edge
        for (const t of [0, (W - w0) / 2, W - w0]) if (Math.abs(nx - t) < 8) nx = t
        upd(b => { b.x = Math.round(nx); b.y = Math.round(ny) })
      } else upd(b => { b.w = Math.round(Math.max(df.fluid ? 160 : df.nw * 0.2, Math.min(W - x0 + 40, w0 + dx))) })
    }
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up) }
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up)
  }
  const cyc = CYCLE[kind]
  const grow = (key: string, by: number, lo = 1, hi = 12) => upd((_b, d) => { d.n[`${id}_${key}`] = Math.max(lo, Math.min(hi, (d.n[`${id}_${key}`] ?? (key === "n" ? 5 : 3)) + by)) })
  return (
    <div ref={ref} className={`bk${sel ? " sel" : ""} k-${kind}`} data-bk={id} style={{ left: x, top: y, width: w, height: df.fluid ? undefined : h, minHeight: df.fluid ? 40 : undefined }}
      onPointerDownCapture={P.edit ? e => { if (!(e.target as HTMLElement).closest(".bk-tools")) { if (P.sel !== id) P.select(id) } } : undefined}>
      <div className="bki" style={df.fluid ? undefined : { width: df.nw, transform: `scale(${s})`, transformOrigin: "top left" } as CSSProperties}><Body r={r} /></div>
      {sel && (
        <div className={`bk-tools${y < 110 ? " dn" : ""}${x + 520 > W ? " rt" : ""}`} onPointerDown={e => e.stopPropagation()}>
          <button className="mv" onPointerDown={drag("move")}>Move</button>
          {cyc && kind !== "text" && kind !== "heading" && <button onClick={() => upd(b => { b.c = (Number(b.c) + 1) % cyc })}>Colour</button>}
          {(kind === "text" || kind === "heading") && <button onClick={() => upd(b => { b.c = (Number(b.c) + 1) % (kind === "text" ? 3 : 2) })}>Colour</button>}
          {kind === "text" && <button onClick={() => upd(b => { b.v = (Number(b.v) + 1) % 3 })}>Size</button>}
          {kind === "shape" && <button onClick={() => upd(b => { b.v = (Number(b.v) + 1) % 3 })}>Shape</button>}
          {kind === "arrow" && <button onClick={() => upd(b => { b.r = (Number(b.r) + 45) % 360 })}>Turn</button>}
          {kind === "table" && <><button onClick={() => grow("rows", 1)}>+ Row</button><button onClick={() => grow("cols", 1)}>+ Column</button><button onClick={() => grow("rows", -1)}>− Row</button><button onClick={() => grow("cols", -1)}>− Column</button></>}
          {(kind === "players" || kind === "ranking") && <><button onClick={() => grow("n", 1)}>+ Row</button><button onClick={() => grow("n", -1)}>− Row</button></>}
          {kind === "formation" && <button onClick={() => P.set(d => { const cur = d.f[`${id}_fm`] ?? "4-3-3"; const nx = FORMATIONS[(FORMATIONS.findIndex(f => f.name === cur) + 1) % FORMATIONS.length].name; d.f[`${id}_fm`] = nx; d.p[id].dots = relay(d.p[id].dots, nx, "us") })}>{P.doc.f[`${id}_fm`] ?? "4-3-3"} ▸</button>}
          <button onClick={() => { const nid = newBlockId(); P.set(d => { copyBlock(d, id, nid) }); setTimeout(() => P.select(nid), 0) }}>Copy</button>
          {P.saveBlock && <button onClick={() => P.saveBlock!(id)}>Save</button>}
          <button className="del" onClick={() => { P.set(d => removeBlock(d, id)); P.select(null) }}>Delete</button>
        </div>
      )}
      {sel && <i className="bk-size" title="Drag to resize" onPointerDown={drag("size")} />}
    </div>
  )
}

/* ── the page ── */
function View() {
  const P = usePage()
  const d = P.doc, sz = sizeOf(d)
  const pg = Number(d.f._page ?? 0)
  const list = blocksOf(d).filter(r => Number(r.pg ?? 0) === pg)
  const pageRef = useRef<HTMLDivElement>(null)
  const at = (e: { clientX: number; clientY: number }) => { const el = pageRef.current!; const rc = el.getBoundingClientRect(); const k = rc.width / el.offsetWidth; return { x: (e.clientX - rc.left) / k, y: (e.clientY - rc.top) / k } }
  const hf = FACE.head[d.n._hf ?? 0], bf = FACE.body[d.n._bf ?? 0]
  return (
    <div ref={pageRef} className={`bl${P.edit ? " grid" : ""}`} style={{ width: sz.w, height: sz.h, fontFamily: bf, ["--hf" as string]: hf, ["--bf" as string]: bf } as CSSProperties}
      onPointerDown={P.edit ? e => {
        if (e.target !== e.currentTarget) return
        P.select(null)
      } : undefined}
      onDoubleClick={P.edit ? e => {
        if (e.target !== e.currentTarget) return
        // click anywhere and type: a text block opens where you click
        const p = at(e), nid = newBlockId()
        P.set(dd => { addBlock(dd, "text", pg, p, nid) })
        setTimeout(() => { P.select(nid); (pageRef.current?.querySelector(`[data-f="${nid}_t"]`) as HTMLElement | null)?.focus() }, 60)
      } : undefined}
      onDragOver={P.edit ? e => { if (e.dataTransfer.types.includes("text/rd-block")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy" } } : undefined}
      onDrop={P.edit ? e => {
        const raw = e.dataTransfer.getData("text/rd-block"); if (!raw) return
        e.preventDefault()
        const p = at(e), nid = newBlockId()
        try { const j = JSON.parse(raw); P.set(dd => { if (j.saved) { dropSaved(dd, j.saved, pg, nid); const b = blocksOf(dd).find(x => x.id === nid)!; b.x = Math.round(p.x - Number(b.w) / 2); b.y = Math.round(p.y - 30) } else addBlock(dd, j.kind, pg, p, nid) }) } catch { return }
        setTimeout(() => P.select(nid), 0)
      } : undefined}>
      {list.map(r => <Block key={String(r.id)} r={r} />)}
      {P.edit && list.length === 0 && <div className="bl-hint">Drag a block in from the left, or double-click anywhere and type.</div>}
      <div className="bl-foot"><Sign /></div>
    </div>
  )
}

export const BLANK_CSS = `
.bl-shotbox { position: relative; width: 480px; height: 300px; }
.bl-drop { position: absolute; inset: -1px; background: var(--bg); border-radius: 6px; pointer-events: none; display: flex; align-items: center; justify-content: center; text-align: center; box-sizing: border-box; }
.bl-drop.on { border: 3px dashed color-mix(in srgb, var(--mut) 55%, transparent); }
.bl-drop span { font: 500 24px/1.35 ${INTER}; color: var(--mut); }
.bl-hint { position: absolute; left: 80px; right: 80px; top: 360px; text-align: center; font: 500 34px/1.4 ${INTER}; color: var(--mut); pointer-events: none; text-wrap: balance; }
.bl { position: relative; background: var(--bg); color: var(--ink); overflow: hidden; font-family: ${INTER}; }
.bl.grid { background-image: radial-gradient(circle, color-mix(in srgb, var(--ink) 22%, transparent) 1.6px, transparent 2px); background-size: 28px 28px; background-color: var(--bg); }
.bl-foot { position: absolute; left: 48px; bottom: 30px; font-size: 20px; }
.bl-foot .rd-sign { font-size: 20px; }
.bk { position: absolute; }
.rd-edit .bk { cursor: default; }
.rd-edit .bk:hover:not(.sel) { outline: 2px dashed color-mix(in srgb, var(--ink) 35%, transparent); outline-offset: 4px; }
.bk.sel { outline: 3px solid #d8f34a; outline-offset: 4px; z-index: 20; }
.bk-tools { position: absolute; left: 0; bottom: calc(100% + 14px); display: flex; flex-wrap: wrap; gap: 4px; max-width: 760px; z-index: 40; }
.bk-tools.dn { bottom: auto; top: calc(100% + 14px); }
.bk-tools.rt { left: auto; right: 0; justify-content: flex-end; }
.bk-tools button { background: #0e0f12; color: #fff; border: 0; border-radius: 8px; font: 600 17px ${INTER}; padding: 8px 14px; cursor: pointer; white-space: nowrap; }
.bk-tools button:hover { background: #2a2c33; }
.bk-tools .mv { cursor: grab; background: #d8f34a; color: #0e0f12; }
.bk-tools .del { color: #ff8a80; }
.bk-size { position: absolute; right: -14px; bottom: -14px; width: 26px; height: 26px; border-radius: 50%; background: #d8f34a; border: 3px solid #0e0f12; cursor: nwse-resize; z-index: 41; }
.bki { position: relative; }
.bl-text { line-height: 1.35; min-height: 1.35em; }
.bl-head { font-weight: 800; line-height: 1.02; text-transform: uppercase; }
.bl-shape { position: relative; width: 260px; height: 170px; }
.bl-shape svg { position: absolute; left: 0; top: 0; }
.bl-shape .lab { position: absolute; left: 20px; right: 20px; top: 50%; transform: translateY(-50%); text-align: center; font: 700 26px/1.15 ${INTER}; }
.bl-table { display: grid; width: 560px; border: 2px solid var(--ink); border-radius: 6px; overflow: hidden; }
.bl-table .cell { padding: 14px 16px; min-height: 58px; box-sizing: border-box; font: 500 22px/1.2 ${INTER}; border-right: 1.5px solid color-mix(in srgb, var(--ink) 30%, transparent); border-bottom: 1.5px solid color-mix(in srgb, var(--ink) 30%, transparent); }
.bl-table .cell.hd { font-weight: 800; background: color-mix(in srgb, var(--ink) 10%, transparent); text-transform: uppercase; font-size: 18px; letter-spacing: 1px; }
.bl-list { width: 380px; }
.bl-list .row { display: flex; align-items: center; gap: 14px; height: 56px; border-bottom: 1.5px solid color-mix(in srgb, var(--ink) 20%, transparent); }
.bl-list .nm { min-width: 40px; text-align: center; font: 800 20px ${MONO}; color: var(--acc); }
.bl-list .pl { font: 600 26px ${INTER}; flex: 1; }
.bl-rank { width: 520px; }
.bl-rank .row { display: flex; align-items: center; gap: 16px; height: 60px; }
.bl-rank .row b { width: 34px; font: 800 34px ${COND}; color: var(--acc); }
.bl-rank .mid { flex: 1; }
.bl-rank .n { font: 600 24px/1.1 ${INTER}; }
.bl-rank .mid i { display: block; height: 7px; border-radius: 4px; margin-top: 4px; min-width: 4px; }
.bl-rank .v { font: 700 24px ${MONO}; min-width: 60px; text-align: right; }
.bl-tl { width: 900px; padding-top: 24px; }
.bl-dial { width: 460px; }
.bl-dial .top { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.bl-dial .cap { font: 700 24px/1.2 ${INTER}; flex: 1; }
.bl-wheel { width: 340px; height: 340px; position: relative; }
.bl-wheel .hub { text-align: center; }
.bl-wheel .hn { font: 700 22px ${SERIF}; color: var(--ink); line-height: 1.1; }
.bl-wheel .hub span { display: block; font: 600 9px ${INTER}; letter-spacing: 1.6px; color: var(--mut); margin-top: 4px; }
.bl-venn { position: relative; width: 480px; height: 440px; }
.bl-venn svg { position: absolute; left: 0; top: 0; }
.bl-venn .t { position: absolute; font: 800 24px ${COND}; text-transform: uppercase; text-align: center; width: 170px; letter-spacing: 0.5px; }
.bl-venn .t1 { left: 40px; top: 120px; } .bl-venn .t2 { left: 270px; top: 120px; } .bl-venn .t3 { left: 155px; top: 330px; } .bl-venn .t0 { left: 155px; top: 220px; font-size: 20px; }
.bl-mx { position: relative; width: 460px; height: 470px; }
.bl-mx .q { position: absolute; width: 222px; height: 222px; border-radius: 10px; background: var(--card); border: 2px solid var(--ink); display: flex; align-items: center; justify-content: center; padding: 14px; box-sizing: border-box; text-align: center; }
.bl-mx .q1 { left: 0; top: 40px; } .bl-mx .q2 { left: 236px; top: 40px; } .bl-mx .q3 { left: 0; top: 274px; } .bl-mx .q4 { left: 236px; top: 274px; }
.bl-mx .q2 { background: var(--acc); color: #fff; } .bl-mx .qt { font: 700 26px/1.15 ${INTER}; }
.bl-mx .ax { position: absolute; font: 700 16px ${MONO}; letter-spacing: 1.2px; color: var(--mut); }
  .bl-mx .ax.top { left: 0; top: 0; }
.bl-mx .ax.right { right: 0; top: 0; text-align: right; }
.bl-score { display: flex; align-items: center; justify-content: space-between; gap: 20px; width: 760px; height: 130px; background: var(--ink); color: var(--bg); border-radius: 14px; padding: 0 36px; box-sizing: border-box; }
.bl-score .tm { flex: 1; font: 800 44px ${COND}; text-transform: uppercase; }
.bl-score .tm.r { text-align: right; }
.bl-score .sc { font: 800 78px ${COND}; color: var(--gold); min-width: 170px; text-align: center; }
.bl-pin { width: 76px; height: 76px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font: 800 38px ${COND}; box-shadow: 0 0 0 5px color-mix(in srgb, var(--bg) 85%, transparent); }
.bl-pin .rd-t { min-width: 20px; text-align: center; }
.bl-brand { display: flex; align-items: center; gap: 16px; width: 260px; }
.bl-brand b { font: 700 24px ${INTER}; }
`

/* ── the example: the page shown in image 06 ── */
const man = (x: number, y: number, t: string): Row => ({ x, y, t })
function example(): Doc {
  const d = blankDoc("blank", "x")
  d.n.slides = 3
  const put = (kind: Kind, x: number, y: number, w: number, extra: Partial<Row> = {}) => { const id = addBlock(d, kind, 0, undefined); const r = blocksOf(d).find(q => q.id === id)!; Object.assign(r, { x, y, w, ...extra }); return id }
  const h = put("heading", 48, 60, 984); d.f[`${h}_t`] = "MY IDEA, MY WAY"
  const tl = put("timeline", 90, 190, 900)
  d.g = [{ id: newId(), m: 34, name: "Fermín", side: "us" }, { id: newId(), m: 73, name: "Haaland", side: "them" }, { id: newId(), m: 78, name: "Raphinha", side: "us" }]
  put("half", 48, 330, 500)
  put("shot", 580, 330, 450)
  const t = put("text", 48, 960, 700); d.f[`${t}_t`] = ""
  d.meta.example = true
  void tl
  return d
}

export const blank: TplDef = {
  id: "blank", door: "none", name: "Blank page", mins: "your pace",
  palettes: () => PALETTES.blank,
  width: d => sizeOf(d).w,
  View,
  example: () => example(),
  pages: d => slides(d),
  pageNames: Array.from({ length: 10 }, (_, i) => `Slide ${i + 1}`),
  exampleOf: "A blank page",
  guide: {},
}
