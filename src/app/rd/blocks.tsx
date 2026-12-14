import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { resolvePic } from "./store"
import { usePage } from "./ctx"
import { Figure, lookFor } from "./figure"
import type { Pt } from "./model"
import { COND, INTER, MONO } from "./tokens"

/* Blocks: every part of a page can be selected, moved (it snaps back into line), reset or deleted. */

const SNAP = 10

export function Blk({ id, label, children, className, style, as: Tag = "div", noMove }: { id: string; label?: string; children: ReactNode; className?: string; style?: CSSProperties; as?: "div" | "section"; noMove?: boolean }) {
  const P = usePage()
  const ref = useRef<HTMLDivElement>(null)
  const [guide, setGuide] = useState<{ x?: number; y?: number } | null>(null)
  if (P.doc.hide.includes(id)) return null
  const off: Pt = P.doc.off[id] ?? [0, 0]
  const sel = P.edit && P.sel === id

  const startMove = (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation()
    const el = ref.current, page = el?.closest(".rd-page") as HTMLElement | null
    if (!el || !page) return
    const scale = page.getBoundingClientRect().width / page.offsetWidth
    const pr = page.getBoundingClientRect()
    const me = el.getBoundingClientRect()
    // where this block would sit with no offset, in page units
    const base = { x: (me.left - pr.left) / scale - off[0], y: (me.top - pr.top) / scale - off[1], w: me.width / scale, h: me.height / scale }
    const others = [...page.querySelectorAll<HTMLElement>("[data-blk]")].filter(b => b !== el).map(b => { const r = b.getBoundingClientRect(); return { l: (r.left - pr.left) / scale, r: (r.right - pr.left) / scale, t: (r.top - pr.top) / scale, b: (r.bottom - pr.top) / scale } })
    const xs = [0, page.offsetWidth / 2, ...others.flatMap(o => [o.l, o.r])], ys = others.flatMap(o => [o.t, o.b])
    const sx = e.clientX, sy = e.clientY, s0 = off
    const mv = (ev: PointerEvent) => {
      let dx = s0[0] + (ev.clientX - sx) / scale, dy = s0[1] + (ev.clientY - sy) / scale
      let gx: number | undefined, gy: number | undefined
      // back into its own line
      if (Math.abs(dx) < SNAP) { dx = 0; gx = base.x }
      if (Math.abs(dy) < SNAP) { dy = 0; gy = base.y }
      // or in line with another block's edge
      if (gx === undefined) for (const x of xs) { if (Math.abs(base.x + dx - x) < SNAP) { dx = x - base.x; gx = x; break } if (Math.abs(base.x + base.w + dx - x) < SNAP) { dx = x - base.x - base.w; gx = x; break } }
      if (gy === undefined) for (const y of ys) { if (Math.abs(base.y + dy - y) < SNAP) { dy = y - base.y; gy = y; break } }
      setGuide({ x: gx !== undefined ? gx - base.x - dx : undefined, y: gy !== undefined ? gy - base.y - dy : undefined })
      P.set(d => { d.off[id] = [Math.round(dx), Math.round(dy)] })
    }
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); setGuide(null) }
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up)
  }

  return (
    <Tag ref={ref as never} data-blk={id} className={`rd-blk${sel ? " sel" : ""}${className ? " " + className : ""}`}
      style={{ ...style, ...(off[0] || off[1] ? { transform: `translate(${off[0]}px, ${off[1]}px)` } : null) }}
      onPointerDownCapture={P.edit ? e => { if ((e.target as HTMLElement).closest?.(".ip-pill")) return; if (P.sel !== id) P.select(id); P.guide(id) } : undefined}>
      {children}
      {sel && (
        <div className="rd-tools" onPointerDown={e => e.stopPropagation()} data-label={label}>
          {!noMove && <button onPointerDown={startMove}>Move</button>}
          <button onClick={() => P.set(d => { delete d.off[id]; resetBlock(d, id) })}>Reset</button>
          <button onClick={() => { P.set(d => { d.hide.push(id) }); P.select(null) }}>Delete</button>
        </div>
      )}
      {guide?.x !== undefined && <div className="rd-guide v" style={{ left: guide.x }} />}
      {guide?.y !== undefined && <div className="rd-guide h" style={{ top: guide.y }} />}
    </Tag>
  )
}

/* Reset puts a block back where it belongs. The editor fills this in with "the words this block started with". */
let resetter: (d: import("./model").Doc, id: string) => void = () => {}
export const setResetter = (fn: typeof resetter) => { resetter = fn }
const resetBlock = (d: import("./model").Doc, id: string) => resetter(d, id)

/* The creator's stamp (a placeholder for each user's Creator Card stamp): a cream disc with their handle round the edge
   and their initial (or logo) on their colour. */
export function Stamp({ size = 88, style, className }: { size?: number; style?: CSSProperties; className?: string }) {
  const P = usePage()
  const c = P.brand.color
  const h = "@" + P.handle.toUpperCase()
  const ring = `${h} · ${h} · `
  const id = "st" + size
  return (
    <div className={`rd-stamp ${className ?? ""}`} style={{ width: size, height: size, ...style }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
        <defs>
          <path id={id + "p"} d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
          <pattern id={id + "dots"} width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="0.6" fill="rgba(0,0,0,0.18)" /></pattern>
        </defs>
        <circle cx="50" cy="50" r="49" fill="#f3e9dc" />
        <circle cx="50" cy="50" r="45.5" fill="none" stroke={c} strokeWidth="0.8" strokeDasharray="2 1.6" opacity="0.8" />
        <text fontFamily={MONO} fontSize="6.4" fontWeight={700} letterSpacing="0.9" fill={c}><textPath href={`#${id}p`} startOffset="0">{ring}</textPath></text>
        <circle cx="50" cy="50" r="27" fill="none" stroke={c} strokeWidth="0.7" strokeDasharray="1.4 1.2" />
        <circle cx="50" cy="50" r="23.5" fill={c} />
        <circle cx="50" cy="50" r="23.5" fill={`url(#${id}dots)`} />
        <circle cx="50" cy="50" r="19.5" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.2" />
        {P.brand.logo
          ? <image href={P.brand.logo} x="31" y="31" width="38" height="38" preserveAspectRatio="xMidYMid slice" clipPath="circle(19px)" />
          : <text x="50.5" y="59.5" textAnchor="middle" fontFamily={COND} fontWeight={800} fontSize="27" fill="#fff" transform="skewX(-6)" style={{ transformOrigin: "50px 50px" }}>{P.brand.initial}</text>}
      </svg>
    </div>
  )
}

/** The small lime initial badge before a kicker line */
export function Badge({ size = 22, style }: { size?: number; style?: CSSProperties }) {
  const P = usePage()
  return <span className="rd-badge" style={{ width: size, height: size, fontSize: size * 0.5, ...style }}>{P.brand.initial}</span>
}

/** The footer signature: "@handle made with PitchStudio" (the PitchStudio part can be switched off in Post) */
export function Sign({ handle = true, color, style }: { handle?: boolean; color?: string; style?: CSSProperties }) {
  const P = usePage()
  const mw = P.doc.meta.madeWith !== false
  if (!mw && !handle) return null
  return (
    <div className="rd-sign" style={{ color: color ?? "var(--mut)", ...style }}>
      {mw && <span className="ps">PS</span>}
      {handle && <b style={{ color: color ? undefined : "var(--ink)" }}>@{P.handle}</b>}
      {mw && <span>made with PitchStudio</span>}
    </div>
  )
}

/** The garnet and blue edge stripe down the left side of a page */
export function Stripe({ w = 10, split = 0.5, a = "var(--acc)", b = "var(--acc2)" }: { w?: number; split?: number; a?: string; b?: string }) {
  return <div className="rd-stripe" style={{ width: w, background: `linear-gradient(${a} 0 ${split * 100}%, ${b} ${split * 100}% 100%)` }} />
}

/* A picture spot: a Game Shot or a photo you drop in. Drag inside to move the picture, drag a corner to zoom (crop),
   double-click to swap it. Until you add one, a drawn stand-in or "Add a photo" shows. */
export function PicSpot({ k, w, h, radius = 0, stand, label = "Drop a Game Shot", style, className, round }: { k: string; w: number | string; h: number | string; radius?: number; stand?: ReactNode; label?: string; style?: CSSProperties; className?: string; round?: boolean }) {
  const P = usePage()
  const pic = P.doc.pics[k]
  const url = usePic(pic?.src)
  const [over, setOver] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const scaleOf = () => { const page = box.current?.closest(".rd-page") as HTMLElement | null; return page ? page.getBoundingClientRect().width / page.offsetWidth : 1 }
  const pan = (e: React.PointerEvent) => {
    if (!P.edit || !pic) return
    e.preventDefault(); e.stopPropagation()
    const s = scaleOf(), sx = e.clientX, sy = e.clientY, start = { ...pic }, el = box.current!
    const W = el.offsetWidth, H = el.offsetHeight
    const mv = (ev: PointerEvent) => P.set(d => { const q = d.pics[k]; if (!q) return; q.x = Math.max(0, Math.min(1, start.x - (ev.clientX - sx) / s / W / (start.z * 1.2))); q.y = Math.max(0, Math.min(1, start.y - (ev.clientY - sy) / s / H / (start.z * 1.2))) })
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up) }
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up)
  }
  const zoom = (e: React.PointerEvent) => {
    if (!pic) return
    e.preventDefault(); e.stopPropagation()
    const sy = e.clientY, sx = e.clientX, z0 = pic.z
    const mv = (ev: PointerEvent) => P.set(d => { const q = d.pics[k]; if (q) q.z = Math.max(1, Math.min(4, z0 + ((ev.clientX - sx) + (ev.clientY - sy)) / 160)) })
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up) }
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up)
  }
  return (
    <div ref={box} className={`rd-pic${over ? " over" : ""} ${className ?? ""}`} data-pic={k}
      style={{ width: w, height: h, borderRadius: round ? "50%" : radius, ...style }}
      onDoubleClick={() => P.edit && P.pickPic(k)}
      onClick={() => { if (P.edit && !pic && !stand) P.pickPic(k) }}
      onDragOver={e => { if (P.edit && (e.dataTransfer.types.includes("Files") || e.dataTransfer.types.includes("text/rd-shot"))) { e.preventDefault(); setOver(true) } }}
      onDragLeave={() => setOver(false)}
      onDrop={e => {
        setOver(false)
        if (!P.edit) return
        const shot = e.dataTransfer.getData("text/rd-shot")
        const file = e.dataTransfer.files?.[0]
        if (shot) { e.preventDefault(); P.set(d => { d.pics[k] = { src: shot, x: 0.5, y: 0.5, z: 1 } }); P.tip("shot") }
        else if (file && file.type.startsWith("image/")) {
          e.preventDefault()
          const r = new FileReader()
          r.onload = () => { const src = String(r.result); P.set(d => { d.pics[k] = { src, x: 0.5, y: 0.5, z: 1 } }); P.tip("shot") }
          r.readAsDataURL(file)
        }
      }}>
      {pic && url ? (
        <img src={url} alt="" draggable={false} onPointerDown={pan}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${pic.x * 100}% ${pic.y * 100}%`, transform: `scale(${pic.z})`, transformOrigin: `${pic.x * 100}% ${pic.y * 100}%`, display: "block", cursor: P.edit ? "grab" : undefined }} />
      ) : stand ?? (P.edit ? <div className="rd-pic-empty"><span>{label}</span></div> : null)}
      {P.edit && pic && <>
        {(["tl", "tr", "bl", "br"] as const).map(c => <i key={c} className={`rd-corner ${c}`} onPointerDown={zoom} />)}
      </>}
    </div>
  )
}

/** A stored picture address, ready for an <img> */
export function usePic(src: string | undefined) {
  const [url, setUrl] = useState<string | null>(src && (src.startsWith("data:") || src.startsWith("/") || src.startsWith("http")) ? src : null)
  useEffect(() => { let on = true; if (!src) { setUrl(null); return } resolvePic(src).then(u => { if (on) setUrl(u) }); return () => { on = false } }, [src])
  return url
}

/** A player's face: his photo if you added one, else the drawn stand-in */
export function Face({ k, name, w, h, crop = "bust", style, className, round, radius }: { k: string; name: string; w: number; h: number; crop?: "bust" | "head"; style?: CSSProperties; className?: string; round?: boolean; radius?: number }) {
  return (
    <PicSpot k={k} w={w} h={h} round={round} radius={radius} style={style} className={className} label="Add a photo"
      stand={<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "visible" }}><Figure look={lookFor(name)} size={crop === "head" ? w * 1.02 : w} crop={crop} /></div>} />
  )
}

export const BLOCK_CSS = `
.rd-page { position: relative; overflow: hidden; background: var(--bg); color: var(--ink); font-family: ${INTER}; }
.rd-page > * { margin-left: auto; margin-right: auto; }
.rd-blk { position: relative; }
.rd-edit .rd-blk:hover { outline: 1px dashed rgba(216,243,74,0.45); outline-offset: 3px; }
.rd-edit .rd-blk.sel { outline: 2px solid #d8f34a; outline-offset: 4px; z-index: 4; }
.rd-tools { position: absolute; right: -4px; top: -32px; display: flex; gap: 3px; z-index: 30; }
.rd-tools button { background: #0e0f12; color: #fff; border: 0; border-radius: 5px; font: 600 11px ${INTER}; padding: 5px 8px; cursor: pointer; }
.rd-tools button:hover { background: #2a2c33; }
.rd-tools button:first-child { cursor: grab; }
.rd-guide { position: absolute; background: #d8f34a; pointer-events: none; z-index: 29; }
.rd-guide.v { top: -4000px; bottom: -4000px; width: 1px; }
.rd-guide.h { left: -4000px; right: -4000px; height: 1px; }
.rd-stamp { flex: none; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.18)); }
.rd-badge { display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: #d8f34a; color: #0e0f12; font-family: ${INTER}; font-weight: 800; flex: none; }
.rd-sign { display: flex; align-items: center; gap: 7px; font: 400 12px ${INTER}; white-space: nowrap; }
.rd-sign b { font-weight: 600; }
.rd-sign .ps { width: 20px; height: 20px; border-radius: 50%; background: #d8f34a; color: #0e0f12; font: 800 8px ${INTER}; display: inline-flex; align-items: center; justify-content: center; letter-spacing: -0.2px; }
.rd-stripe { position: absolute; left: 0; top: 0; bottom: 0; }
.rd-pic { position: relative; overflow: hidden; flex: none; }
.rd-pic.over { box-shadow: 0 0 0 3px #d8f34a inset; }
.rd-pic-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; border: 1.5px dashed rgba(127,127,127,0.55); border-radius: inherit; color: var(--mut); font: 600 13px ${INTER}; cursor: pointer; background: rgba(127,127,127,0.08); text-align: center; padding: 8px; }
.rd-corner { display: none; position: absolute; width: 12px; height: 12px; background: #d8f34a; border: 1px solid #111; cursor: nwse-resize; z-index: 3; }
.rd-corner.tl { left: 2px; top: 2px; } .rd-corner.tr { right: 2px; top: 2px; cursor: nesw-resize; } .rd-corner.bl { left: 2px; bottom: 2px; cursor: nesw-resize; } .rd-corner.br { right: 2px; bottom: 2px; }
.rd-edit .rd-pic:hover .rd-corner { display: block; }
.rd-export .rd-pic-empty, .rd-export .rd-handle { display: none; }
`
