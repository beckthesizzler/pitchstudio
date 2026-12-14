import { useId, useRef, useState, type ReactNode } from "react"
import { usePage } from "./ctx"
import { newId, type Arrow, type Dot, type PitchData, type Pt, type Zone } from "./model"
import { INTER, MONO } from "./tokens"

/* The pitch, shared by every template: horizontal or vertical, full or any part of it (a half, a third, a zoom).
   Positions are in pitch units (105 along, 68 across, attacking right), so a pitch can be drawn at any size or turned.
   While editing: drag a player to move him; drag from his lime handle to draw a pass (the ball) or a run; tap him to
   rename him, add a photo or make him the point of difference. Drop a name from the squad tray onto a player to swap him. */

export type Region = [number, number, number, number]   // x0, y0, x1, y1 in pitch units
export const FULL: Region = [0, 0, 105, 68]

export type Look = {
  turf?: string            // grass colour (defaults to --pitch)
  stripes?: number         // number of mown bands (0: none)
  stripe?: number          // how strong the bands are (0–1)
  lines?: string           // pitch-line colour
  lineW?: number
  radius?: number
  marks?: boolean          // draw the pitch markings
  border?: string          // an outline round the pitch
  borderW?: number         // how thick it is (3 by default)
  arcs?: boolean           // the D outside each penalty area
}
export type ArrowStyle = (a: Arrow) => { color: string; width: number; dash?: string; head?: boolean }
export type DotDraw = (d: Dot, p: Pt, ctx: { pod: boolean; edit: boolean }) => ReactNode

type Props = {
  k: string
  w: number; h: number
  region?: Region
  vertical?: boolean
  look?: Look
  dot: DotDraw
  arrow?: ArrowStyle
  zone?: (z: Zone, box: { x: number; y: number; w: number; h: number }, size: { w: number; h: number }) => ReactNode
  tag?: (t: { text: string; kind?: string }, p: Pt) => ReactNode
  under?: (map: (p: Pt) => Pt) => ReactNode    // drawn under the players (e.g. the faint pairing lines)
  over?: ReactNode                               // HTML over the pitch (legend, attack label)
  addType?: string                               // what a name dropped on empty grass becomes
  className?: string
  hint?: boolean                                 // show the "Drag from a player to draw" pill while selected
  maxDots?: number
  onPhoto?: (d: Dot) => void                     // "Add a photo" on a tapped player (templates that show his face)
  badge?: (n: number, p: Pt) => ReactNode        // how a numbered step is drawn
  adders?: { t: string; label: string }[]        // buttons that add an unnamed dot of a type (idea templates with no squad)
  zoneKinds?: { id: string; label: string }[]    // what a drawn zone can be (shown in the zone's menu)
}

export const defaultBadge = (n: number, p: Pt) => <g><circle cx={p[0]} cy={p[1]} r={13} fill="#14161a" /><text x={p[0]} y={p[1] + 5} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={14} fill="#d8f34a">{n}</text></g>

export const defaultArrow: ArrowStyle = a =>
  a.kind === "ball" ? { color: "var(--gold)", width: 3, head: true } : a.kind === "carry" ? { color: "var(--gold)", width: 3, head: true } : { color: "#ffffff", width: 2.2, dash: "6 5", head: true }

export function Pitch(P: Props) {
  const C = usePage()
  const data: PitchData = C.doc.p[P.k] ?? { dots: [], arrows: [], zones: [], tags: [] }
  const R = P.region ?? FULL
  const clipId = "clip-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const look = P.look ?? {}
  const svg = useRef<SVGSVGElement>(null)
  const [hot, setHot] = useState<{ kind: "dot" | "arrow" | "zone" | "tag"; id: string } | null>(null)
  const [draft, setDraft] = useState<{ a: Pt; b: Pt } | null>(null)
  const [pen, setPen] = useState<"ball" | "run">("ball")
  const [dropOn, setDropOn] = useState<string | null>(null)
  const edit = C.edit
  const selected = C.sel === P.k

  // pitch units <-> pixels
  const sx = P.vertical ? P.w / (R[3] - R[1]) : P.w / (R[2] - R[0])
  const sy = P.vertical ? P.h / (R[2] - R[0]) : P.h / (R[3] - R[1])
  const map = (p: Pt): Pt => (P.vertical ? [(p[1] - R[1]) * sx, P.h - (p[0] - R[0]) * sy] : [(p[0] - R[0]) * sx, (p[1] - R[1]) * sy])
  const unmap = (q: Pt): Pt => (P.vertical ? [R[0] + (P.h - q[1]) / sy, R[1] + q[0] / sx] : [R[0] + q[0] / sx, R[1] + q[1] / sy])
  const local = (e: { clientX: number; clientY: number }): Pt => {
    const m = svg.current?.getScreenCTM()
    if (!m) return [0, 0]
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return [pt.x, pt.y]
  }
  const clampP = (p: Pt): Pt => [Math.max(R[0] + 0.5, Math.min(R[2] - 0.5, p[0])), Math.max(R[1] + 0.5, Math.min(R[3] - 0.5, p[1]))]
  const change = (fn: (d: PitchData) => void) => C.set(d => { const p = (d.p[P.k] ??= { dots: [], arrows: [], zones: [], tags: [] }); fn(p) })

  // drag: move a dot / zone / tag / arrow end, or draw an arrow
  const drag = (e: React.PointerEvent, onMove: (p: Pt, moved: boolean) => void, onUp?: (moved: boolean, p: Pt) => void) => {
    if (!edit) return
    e.stopPropagation(); e.preventDefault()
    C.select(P.k)
    const start = local(e)
    let moved = false
    const mv = (ev: PointerEvent) => { const q = local(ev); if (Math.hypot(q[0] - start[0], q[1] - start[1]) > 3) moved = true; if (moved) onMove(unmap(q), true) }
    const up = (ev: PointerEvent) => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); onUp?.(moved, unmap(local(ev))) }
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up)
  }

  const lines = look.lines ?? "rgba(255,255,255,0.78)"
  const lw = look.lineW ?? 1.6
  const turf = look.turf ?? "var(--pitch)"
  const bands = look.stripes ?? 12
  const strength = look.stripe ?? 1

  // pitch markings, in pitch units, turned into pixel paths
  const seg = (a: Pt, b: Pt) => { const [x1, y1] = map(a), [x2, y2] = map(b); return `M${x1},${y1}L${x2},${y2}` }
  const rect = (x0: number, y0: number, x1: number, y1: number) => [seg([x0, y0], [x1, y0]), seg([x1, y0], [x1, y1]), seg([x1, y1], [x0, y1]), seg([x0, y1], [x0, y0])].join("")
  const ell = (cx: number, cy: number, r: number) => { const [x, y] = map([cx, cy]); return { cx: x, cy: y, rx: r * (P.vertical ? sy : sx), ry: r * (P.vertical ? sx : sy) } }
  const arc = (cx: number, cy: number, r: number, side: 1 | -1) => {
    // the "D" outside each penalty area: the part of the circle round the spot beyond 16.5
    const dx = 16.5 - 11, ang = Math.acos(dx / r)
    const pts: Pt[] = []
    for (let i = 0; i <= 16; i++) { const t = -ang + (2 * ang * i) / 16; pts.push([cx + side * r * Math.cos(t), cy + r * Math.sin(t)]) }
    return pts.map((p, i) => { const [x, y] = map(p); return `${i ? "L" : "M"}${x},${y}` }).join("")
  }
  const markings = [
    rect(0, 0, 105, 68), seg([52.5, 0], [52.5, 68]),
    rect(0, 13.84, 16.5, 54.16), rect(0, 24.84, 5.5, 43.16), rect(88.5, 13.84, 105, 54.16), rect(99.5, 24.84, 105, 43.16),
    ...(look.arcs === false ? [] : [arc(11, 34, 9.15, 1), arc(94, 34, 9.15, -1)]),
  ].join("")

  const arrowPath = (a: Pt, b: Pt, bend = 0) => {
    const A = map(a), B = map(b)
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2
    const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1
    const c: Pt = [mx - (dy / len) * bend * len, my + (dx / len) * bend * len]
    return { d: bend ? `M${A[0]},${A[1]}Q${c[0]},${c[1]} ${B[0]},${B[1]}` : `M${A[0]},${A[1]}L${B[0]},${B[1]}`, A, B, c: bend ? c : ([mx, my] as Pt) }
  }
  const head = (from: Pt, to: Pt, size: number, color: string) => {
    const ang = Math.atan2(to[1] - from[1], to[0] - from[0])
    const p = (r: number, t: number): string => `${to[0] - r * Math.cos(ang + t)},${to[1] - r * Math.sin(ang + t)}`
    return <polygon points={`${to[0]},${to[1]} ${p(size, 0.45)} ${p(size, -0.45)}`} fill={color} />
  }
  const aStyle = P.arrow ?? defaultArrow

  const hotDot = hot?.kind === "dot" ? data.dots.find(d => d.id === hot.id) : null
  const hotArrow = hot?.kind === "arrow" ? data.arrows.find(a => a.id === hot.id) : null
  const hotZone = hot?.kind === "zone" ? data.zones.find(z => z.id === hot.id) : null

  // a name dragged from the squad tray
  const onDrop = (e: React.DragEvent) => {
    const raw = e.dataTransfer.getData("text/rd-man")
    setDropOn(null)
    if (!raw || !edit) return
    e.preventDefault(); e.stopPropagation()
    const man = JSON.parse(raw) as { name: string; num?: string }
    const at = unmap(local(e))
    const near = data.dots.filter(d => d.name !== undefined || d.t === P.addType).map(d => ({ d, dist: Math.hypot(d.x - at[0], d.y - at[1]) })).sort((a, b) => a.dist - b.dist)[0]
    change(p => {
      if (near && near.dist < 6) { const t = p.dots.find(d => d.id === near.d.id)!; t.name = man.name; t.num = man.num ?? t.num }
      else if (P.addType && p.dots.filter(d => d.t === P.addType).length < (P.maxDots ?? 11)) p.dots.push({ id: newId(), t: P.addType, name: man.name, num: man.num, x: clampP(at)[0], y: clampP(at)[1] })
    })
    C.tip("drag")
  }

  return (
    <div className={`rd-pitch ${P.className ?? ""}`} style={{ position: "relative", width: P.w, height: P.h }}
      onDragOver={e => { if (edit && e.dataTransfer.types.includes("text/rd-man")) { e.preventDefault(); setDropOn("pitch") } }}
      onDragLeave={() => setDropOn(null)} onDrop={onDrop}
      onPointerDown={() => { if (edit) { C.select(P.k); setHot(null); C.guide(P.k) } }}>
      <svg ref={svg} width={P.w} height={P.h} viewBox={`0 0 ${P.w} ${P.h}`} style={{ display: "block", overflow: "visible", borderRadius: look.radius ?? 4 }}>
        <defs>
          <clipPath id={clipId}><rect x={0} y={0} width={P.w} height={P.h} rx={look.radius ?? 4} /></clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect x={0} y={0} width={P.w} height={P.h} fill={turf} />
          {bands > 0 && Array.from({ length: bands }, (_, i) => i).filter(i => i % 2 === 1).map(i => {
            const a = map([R[0] + ((R[2] - R[0]) * i) / bands, R[1]]), b = map([R[0] + ((R[2] - R[0]) * (i + 1)) / bands, R[3]])
            return <rect key={i} x={Math.min(a[0], b[0])} y={Math.min(a[1], b[1])} width={Math.abs(b[0] - a[0])} height={Math.abs(b[1] - a[1])} fill={`rgba(0,0,0,${0.075 * strength})`} />
          })}
          {look.marks !== false && <>
            <path d={markings} fill="none" stroke={lines} strokeWidth={lw} />
            <ellipse {...ell(52.5, 34, 9.15)} fill="none" stroke={lines} strokeWidth={lw} />
          </>}
          {P.under?.(map)}
          {data.zones.map(z => {
            const a = map([z.x, z.y]), b = map([z.x + z.w, z.y + z.h])
            const box = { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) }
            return <g key={z.id} style={{ cursor: edit ? "move" : undefined }}
              onPointerDown={e => { const s = { x: z.x, y: z.y }; const st = unmap(local(e)); setHot({ kind: "zone", id: z.id }); drag(e, p => change(pd => { const t = pd.zones.find(q => q.id === z.id); if (t) { t.x = s.x + p[0] - st[0]; t.y = s.y + p[1] - st[1] } })) }}>
              {P.zone ? P.zone(z, box, { w: P.w, h: P.h }) : <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="rgba(255,255,255,0.12)" stroke="#fff" strokeDasharray="5 4" />}
            </g>
          })}
          {data.arrows.map(a => {
            const s = aStyle(a), g = arrowPath(a.a, a.b, a.bend)
            const isHot = hotArrow?.id === a.id
            return <g key={a.id} style={{ cursor: edit ? "pointer" : undefined }} onPointerDown={e => { if (!edit) return; e.stopPropagation(); C.select(P.k); setHot({ kind: "arrow", id: a.id }) }}>
              <path d={g.d} fill="none" stroke="transparent" strokeWidth={14} />
              <path d={g.d} fill="none" stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} strokeLinecap="round" />
              {s.head !== false && !a.flat && head(g.c, g.B, 9 + s.width, s.color)}
              {a.both && !a.flat && head(g.c, g.A, 9 + s.width, s.color)}
              {a.n ? (P.badge ?? defaultBadge)(a.n, (() => { const t = a.nt ?? 0.5, u = 1 - t; return [u * u * g.A[0] + 2 * u * t * g.c[0] + t * t * g.B[0], u * u * g.A[1] + 2 * u * t * g.c[1] + t * t * g.B[1]] as Pt })()) : null}
              {isHot && edit && <>
                <circle cx={g.A[0]} cy={g.A[1]} r={6} fill="#d8f34a" stroke="#111" onPointerDown={e => drag(e, p => change(pd => { const t = pd.arrows.find(q => q.id === a.id); if (t) t.a = clampP(p) }))} />
                <circle cx={g.B[0]} cy={g.B[1]} r={6} fill="#d8f34a" stroke="#111" onPointerDown={e => drag(e, p => change(pd => { const t = pd.arrows.find(q => q.id === a.id); if (t) t.b = clampP(p) }))} />
              </>}
            </g>
          })}
          {draft && (() => { const g = arrowPath(draft.a, draft.b); const s = aStyle({ id: "", kind: pen, a: draft.a, b: draft.b }); return <g pointerEvents="none"><path d={g.d} stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} fill="none" />{head(g.A, g.B, 9 + s.width, s.color)}</g> })()}
          {data.tags.map(t => {
            const p = map([t.x, t.y])
            return <g key={t.id} style={{ cursor: edit ? "move" : undefined }} onPointerDown={e => { setHot({ kind: "tag", id: t.id }); const s = { x: t.x, y: t.y }, st = unmap(local(e)); drag(e, q => change(pd => { const z = pd.tags.find(v => v.id === t.id); if (z) { z.x = s.x + q[0] - st[0]; z.y = s.y + q[1] - st[1] } })) }}>
              {P.tag ? P.tag(t, p) : <text x={p[0]} y={p[1]} fill="#fff" fontFamily={MONO} fontSize={12} letterSpacing={2}>{t.text}</text>}
            </g>
          })}
          {data.dots.map(d => {
            const p = map([d.x, d.y])
            const pod = data.pod === d.id
            return <g key={d.id} className="rd-dot" style={{ cursor: edit ? "grab" : undefined }} data-drop={dropOn === d.id || undefined}
              onPointerDown={e => {
                const s = { x: d.x, y: d.y }, st = unmap(local(e))
                drag(e, q => change(pd => { const t = pd.dots.find(v => v.id === d.id); if (t) { const c = clampP([s.x + q[0] - st[0], s.y + q[1] - st[1]]); t.x = c[0]; t.y = c[1] } }),
                  moved => { if (!moved) { setHot({ kind: "dot", id: d.id }); C.tip("drag") } })
              }}>
              {P.dot(d, p, { pod, edit })}
              {edit && selected && (d.name !== undefined || d.t === P.addType) && <circle className="rd-handle" cx={p[0] + 13} cy={p[1] - 13} r={5.5} fill="#d8f34a" stroke="#111" strokeWidth={1.2}
                onPointerDown={e => {
                  const a: Pt = [d.x, d.y]
                  drag(e, q => setDraft({ a, b: clampP(q) }), (moved, q) => {
                    setDraft(null)
                    if (moved && Math.hypot(q[0] - a[0], q[1] - a[1]) > 2) change(pd => pd.arrows.push({ id: newId(), kind: pen, a, b: clampP(q), bend: 0 }))
                  })
                }} />}
            </g>
          })}
        </g>
        {look.border && <rect x={0} y={0} width={P.w} height={P.h} rx={look.radius ?? 4} fill="none" stroke={look.border} strokeWidth={look.borderW ?? 3} />}
      </svg>
      {P.over}
      {edit && selected && P.hint !== false && (
        <div className="rd-hint" onPointerDown={e => e.stopPropagation()}>
          <span>Drag from a player to draw</span>
          <button className={pen === "ball" ? "on" : ""} onClick={() => setPen("ball")}>Ball</button>
          <button className={pen === "run" ? "on" : ""} onClick={() => setPen("run")}>Run</button>
        </div>
      )}
      {edit && selected && P.adders && (
        <div className="rd-adders" onPointerDown={e => e.stopPropagation()}>
          {P.adders.map(a => <button key={a.t} onClick={() => change(pd => { if (pd.dots.length < (P.maxDots ?? 11)) pd.dots.push({ id: newId(), t: a.t, x: clampP([R[0] + (R[2] - R[0]) * 0.5, R[1] + (R[3] - R[1]) * 0.5])[0], y: clampP([R[0] + (R[2] - R[0]) * 0.5, R[1] + (R[3] - R[1]) * 0.5])[1] }) })}>{a.label}</button>)}
        </div>
      )}
      {edit && hotDot && (() => { const p = map([hotDot.x, hotDot.y]); return (
        <Pop x={p[0]} y={p[1] + 22} onClose={() => setHot(null)}>
          {(hotDot.name !== undefined || hotDot.t === P.addType) && <input autoFocus defaultValue={hotDot.name ?? ""} placeholder="Name" maxLength={28}
            onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }}
            onBlur={e => { const v = e.target.value.trim(); change(pd => { const t = pd.dots.find(q => q.id === hotDot.id); if (t) t.name = v }) }} />}
          <div className="row">
            {(hotDot.name !== undefined || hotDot.t === P.addType) && <button onClick={() => { change(pd => { pd.pod = pd.pod === hotDot.id ? undefined : hotDot.id }); setHot(null) }}>{data.pod === hotDot.id ? "Not point of difference" : "Point of difference"}</button>}
            {P.onPhoto && <button onClick={() => { P.onPhoto!(hotDot); setHot(null) }}>Add a photo</button>}
            <button className="del" onClick={() => { change(pd => { pd.dots = pd.dots.filter(q => q.id !== hotDot.id && q.pair !== hotDot.id); pd.dots.forEach(q => { if (q.pair === hotDot.id) q.pair = undefined }) }); setHot(null) }}>Remove</button>
          </div>
        </Pop>) })()}
      {edit && hotArrow && (() => { const g = arrowPath(hotArrow.a, hotArrow.b, hotArrow.bend); const m: Pt = [(g.A[0] + g.B[0]) / 2, (g.A[1] + g.B[1]) / 2]; return (
        <Pop x={m[0]} y={m[1] + 16} onClose={() => setHot(null)}>
          <div className="row">
            <button className={hotArrow.kind === "ball" ? "on" : ""} onClick={() => change(pd => { const t = pd.arrows.find(q => q.id === hotArrow.id); if (t) t.kind = "ball" })}>Ball</button>
            <button className={hotArrow.kind === "run" ? "on" : ""} onClick={() => change(pd => { const t = pd.arrows.find(q => q.id === hotArrow.id); if (t) t.kind = "run" })}>Run</button>
            <button className={hotArrow.kind === "carry" ? "on" : ""} onClick={() => change(pd => { const t = pd.arrows.find(q => q.id === hotArrow.id); if (t) t.kind = "carry" })}>Carry</button>
            <button onClick={() => change(pd => { const t = pd.arrows.find(q => q.id === hotArrow.id); if (t) t.n = t.n && t.n < 3 ? t.n + 1 : t.n ? undefined : 1 })}>{hotArrow.n ? `Step ${hotArrow.n}` : "Number it"}</button>
            <button onClick={() => change(pd => { const t = pd.arrows.find(q => q.id === hotArrow.id); if (t) t.bend = Math.max(-0.6, (t.bend ?? 0) - 0.15) })}>Curve ↺</button>
            <button onClick={() => change(pd => { const t = pd.arrows.find(q => q.id === hotArrow.id); if (t) t.bend = Math.min(0.6, (t.bend ?? 0) + 0.15) })}>Curve ↻</button>
            <button className="del" onClick={() => { change(pd => { pd.arrows = pd.arrows.filter(q => q.id !== hotArrow.id) }); setHot(null) }}>Delete</button>
          </div>
        </Pop>) })()}
      {edit && hotZone && (() => { const a = map([hotZone.x, hotZone.y]), b = map([hotZone.x + hotZone.w, hotZone.y + hotZone.h]); return (<>
        <div className="rd-zh" style={{ left: Math.max(a[0], b[0]) - 6, top: Math.max(a[1], b[1]) - 6 }}
          onPointerDown={e => { const st = unmap(local(e)), s = { w: hotZone.w, h: hotZone.h }; drag(e, q => change(pd => { const t = pd.zones.find(v => v.id === hotZone.id); if (t) { t.w = Math.max(3, s.w + (q[0] - st[0]) * (P.vertical ? 1 : 1)); t.h = Math.max(3, s.h + (q[1] - st[1])) } })) }} />
        <Pop x={(a[0] + b[0]) / 2} y={Math.max(a[1], b[1]) + 10} onClose={() => setHot(null)}>
          <input defaultValue={hotZone.label ?? ""} placeholder="Zone label" maxLength={30} onBlur={e => { const v = e.target.value; change(pd => { const t = pd.zones.find(q => q.id === hotZone.id); if (t) t.label = v }) }} onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }} />
          {P.zoneKinds && <div className="row">{P.zoneKinds.map(k => <button key={k.id} className={(hotZone.kind ?? P.zoneKinds![0].id) === k.id ? "on" : ""} onClick={() => change(pd => { const t = pd.zones.find(q => q.id === hotZone.id); if (t) t.kind = k.id })}>{k.label}</button>)}</div>}
          <div className="row"><button className="del" onClick={() => { change(pd => { pd.zones = pd.zones.filter(q => q.id !== hotZone.id) }); setHot(null) }}>Delete zone</button></div>
        </Pop></>) })()}
    </div>
  )
}

/** A small menu over the page */
export function Pop({ x, y, children, onClose }: { x: number; y: number; children: ReactNode; onClose: () => void }) {
  return (
    <div className="rd-pop" style={{ left: x, top: y }} onPointerDown={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape") onClose() }}>
      {children}
    </div>
  )
}

/** A player's name under (or beside) his dot, with a soft shadow so it reads on grass */
export function Label({ p, d, text, size = 12, color = "#fff", weight = 700, shadow = true, gap = 15, font = INTER }: { p: Pt; d?: Dot; text: string; size?: number; color?: string; weight?: number; shadow?: boolean; gap?: number; font?: string }) {
  const where = d?.lab ?? "below"
  if (where === "none" || !text) return null
  const [x, y] = where === "above" ? [p[0], p[1] - gap + 3] : where === "left" ? [p[0] - gap + 2, p[1] + size * 0.35] : where === "right" ? [p[0] + gap - 2, p[1] + size * 0.35] : [p[0], p[1] + gap + size * 0.55]
  const anchor = where === "left" ? "end" : where === "right" ? "start" : "middle"
  return <text x={x} y={y} textAnchor={anchor} fontFamily={font} fontSize={size} fontWeight={weight} fill={color}
    style={shadow ? { paintOrder: "stroke", stroke: "rgba(0,0,0,0.45)", strokeWidth: 3, strokeLinejoin: "round" } : undefined}>{text}</text>
}

export const PITCH_CSS = `
.rd-pitch { user-select: none; }
.rd-hint { position: absolute; left: 10px; top: 10px; display: flex; align-items: center; gap: 4px; background: rgba(14,15,18,0.88); color: #d8f34a; font: 600 12px ${INTER}; padding: 5px 6px 5px 11px; border-radius: 99px; z-index: 5; }
.rd-hint span { margin-right: 6px; }
.rd-hint button { background: rgba(255,255,255,0.1); color: #fff; border: 0; border-radius: 99px; font: 600 11px ${INTER}; padding: 4px 9px; cursor: pointer; }
.rd-hint button.on { background: #d8f34a; color: #0e0f12; }
.rd-pop { position: absolute; transform: translateX(-50%); z-index: 20; background: #16171b; border: 1px solid rgba(255,255,255,0.12); border-radius: 10px; padding: 8px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); display: flex; flex-direction: column; gap: 6px; min-width: 180px; }
.rd-pop input { background: #0e0f12; border: 1px solid rgba(255,255,255,0.14); color: #fff; border-radius: 7px; padding: 7px 9px; font: 500 13px ${INTER}; outline: none; }
.rd-pop input:focus { border-color: #d8f34a; }
.rd-pop .row { display: flex; flex-wrap: wrap; gap: 5px; }
.rd-pop button { background: rgba(255,255,255,0.08); color: #fff; border: 0; border-radius: 7px; padding: 6px 9px; font: 600 12px ${INTER}; cursor: pointer; white-space: nowrap; }
.rd-pop button:hover { background: rgba(255,255,255,0.16); }
.rd-pop button.on { background: #d8f34a; color: #0e0f12; }
.rd-pop button.del { color: #ff8a80; }
.rd-adders { position: absolute; left: 6px; bottom: 6px; display: flex; gap: 4px; z-index: 5; }
.rd-adders button { background: rgba(14,15,18,0.9); color: #d8f34a; border: 0; border-radius: 99px; font: 600 11px ${INTER}; padding: 4px 9px; cursor: pointer; white-space: nowrap; }
.rd-zh { position: absolute; width: 12px; height: 12px; background: #d8f34a; border: 1px solid #111; border-radius: 3px; cursor: nwse-resize; z-index: 6; }
.rd-dot .rd-handle { opacity: 0; transition: opacity .12s; cursor: crosshair; }
.rd-pitch:hover .rd-dot .rd-handle { opacity: .55; }
.rd-dot:hover .rd-handle { opacity: 1 !important; }
`
