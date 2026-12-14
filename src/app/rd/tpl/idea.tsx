import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Badge, Blk, Sign } from "../blocks"
import { newId, type Doc } from "../model"
import { T } from "../text"
import { INTER, MONO } from "../tokens"

/* Pieces the five An Idea templates share: the kicker line, the footer, and the name pills you drag about
   (the Matrix's players, the Venn's players). Pills keep their place as a percentage of the box they sit in. */

export type Pill = { id: string; x: number; y: number; q: number; c: number; dim: boolean }
export const pillsOf = (d: Doc, key: string): Pill[] => (d.rows[key] ?? []).map(r => ({ id: String(r.id), x: Number(r.x), y: Number(r.y), q: Number(r.q ?? 0), c: Number(r.c ?? 0), dim: !!Number(r.dim ?? 0) }))
export const pillRow = (id: string, x: number, y: number, q = 0, c = 0, dim = 0) => ({ id, x, y, q, c, dim })

/** The line at the top of every idea page: the creator, the series number, and what kind of piece it is */
export function Kick() {
  const P = usePage()
  return (
    <div className="ik">
      <span className="l"><Badge size={24} style={{ marginRight: 10 }} />@{P.handle.toUpperCase()} · <T k="series" as="span" single q="FRAMEWORKS Nº 01" glue={false} /></span>
      <T k="tagline" as="span" single q="GROUPING · PLAYERS" glue={false} />
    </div>
  )
}

/** The line at the bottom: where the facts come from, and the made-with mark */
export function Foot({ q = "Where your facts come from" }: { q?: string }) {
  return (
    <Blk id="foot" label="Footer" className="if">
      <T k="src" className="src" q={q} />
      <Sign handle={false} />
    </Blk>
  )
}

/** A name you can drag. Click it once to select it (a small bar appears), drag to move, click again to type. */
export function DragPill({ rows, p, className, colours, minY = 4, maxY = 96, children }: { rows: string; p: Pill; className?: string; colours?: boolean; minY?: number; maxY?: number; children: ReactNode }) {
  const P = usePage()
  const key = `pill-${p.id}`
  const sel = P.edit && P.sel === key
  const upd = (fn: (r: Record<string, string | number>) => void) => P.set(d => { const r = (d.rows[rows] ?? []).find(x => String(x.id) === p.id); if (r) fn(r) })
  const begin = (e: React.PointerEvent, el: HTMLElement) => {
    const box = el.closest("[data-pillbox]") as HTMLElement | null
    if (!box) return
    e.preventDefault(); e.stopPropagation()
    const rect = box.getBoundingClientRect()
    const sx = e.clientX, sy = e.clientY, x0 = p.x, y0 = p.y
    const mv = (ev: PointerEvent) => {
      const x = Math.max(4, Math.min(96, x0 + ((ev.clientX - sx) / rect.width) * 100))
      const y = Math.max(minY, Math.min(maxY, y0 + ((ev.clientY - sy) / rect.height) * 100))
      upd(r => { r.x = Math.round(x * 10) / 10; r.y = Math.round(y * 10) / 10 })
    }
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up) }
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up)
  }
  return (
    <div className={`ip-pill${className ? " " + className : ""}${sel ? " sel" : ""}${p.dim ? " dim" : ""}`} data-c={p.c} style={{ left: p.x + "%", top: p.y + "%" }}
      onPointerDown={e => { if (!P.edit) return; P.select(key); P.guide(rows); if (!sel) begin(e, e.currentTarget as HTMLElement) }}>
      {children}
      {sel && (
        <div className="ip-tools" onPointerDown={e => e.stopPropagation()}>
          <button onPointerDown={e => begin(e, (e.currentTarget as HTMLElement).closest(".ip-pill") as HTMLElement)}>Move</button>
          {colours && <button onClick={() => upd(r => { r.c = (Number(r.c) + 1) % 8 })}>Colour</button>}
          <button onClick={() => upd(r => { r.dim = Number(r.dim) ? 0 : 1 })}>{p.dim ? "Unfade" : "Fade"}</button>
          <button onClick={() => { P.set(d => { d.rows[rows] = (d.rows[rows] ?? []).filter(x => String(x.id) !== p.id); delete d.f[`pl_${p.id}`]; delete d.f[`pn_${p.id}`] }); P.select(null) }}>Remove</button>
        </div>
      )}
    </div>
  )
}

/** "+ Player": adds a name pill (editing only) */
export function AddPill({ rows, q = 0, x = 50, y = 50, label = "+ Player", className, max = 8 }: { rows: string; q?: number; x?: number; y?: number; label?: string; className?: string; max?: number }) {
  const P = usePage()
  if (!P.edit || (P.doc.rows[rows] ?? []).filter(r => Number(r.q ?? 0) === q).length >= max) return null
  return <button className={`ip-add${className ? " " + className : ""}`} onPointerDown={e => e.stopPropagation()}
    onClick={() => { const id = newId(); P.set(d => { (d.rows[rows] ??= []).push(pillRow(id, x, y, q, 0, 0)) }); P.select(`pill-${id}`) }}>{label}</button>
}

export const IDEA_CSS = `
.ik { position: absolute; left: 60px; right: 60px; top: 30px; display: flex; justify-content: space-between; align-items: center; font: 500 14px ${MONO}; letter-spacing: 2.4px; color: var(--kick, var(--acc)); text-transform: uppercase; z-index: 2; }
.ik .l { display: block; white-space: nowrap; }
.ik .l .rd-badge { vertical-align: middle; }
.if { position: absolute; left: 60px; right: 60px; bottom: 26px; display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; }
.if .src { font: 400 14px/1.35 ${INTER}; color: var(--mut); max-width: 860px; }
.if .rd-sign { color: var(--mut); font-size: 14px; }
.ip-pill { position: absolute; transform: translate(-50%, -50%); z-index: 3; }
.ip-pill.dim { opacity: 0.6; }
.ip-pill.sel { z-index: 12; }
.rd-edit .ip-pill { cursor: grab; }
.ip-tools { position: absolute; left: 50%; bottom: calc(100% + 10px); transform: translateX(-50%); display: flex; gap: 3px; z-index: 30; }
.ip-tools button { background: #0e0f12; color: #fff; border: 0; border-radius: 7px; font: 600 17px ${INTER}; padding: 8px 13px; cursor: pointer; white-space: nowrap; }
.ip-tools button:hover { background: #2a2c33; }
.ip-tools button:first-child { cursor: grab; }
.ip-add { position: absolute; z-index: 8; background: #0e0f12; color: #d8f34a; border: 0; border-radius: 99px; font: 600 12px ${INTER}; padding: 6px 12px; cursor: pointer; white-space: nowrap; }
.ip-add:hover { background: #2a2c33; }
`
