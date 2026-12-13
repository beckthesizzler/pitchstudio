import { useRef, useState } from "react"
import { usePage } from "./ctx"
import { newId, type Goal } from "./model"
import { Pop } from "./pitch"
import { COND, INTER, MONO } from "./tokens"

/* Pieces several templates share: the goal timeline, the 10-step score bar, the chaos-to-control dial. */

/** One straight line from 0' to 90' with an HT tick, coloured by the score: grey while level, the accent while we lead,
 *  slate while they do. Goals are dots with the scorer above. Click the line to add a goal; click a goal to change it. */
export function Timeline({ w, us = "var(--acc)", them = "#5b6370", level = "rgba(120,112,98,0.42)" }: { w: number; us?: string; them?: string; level?: string }) {
  const P = usePage()
  const goals = [...P.doc.g].sort((a, b) => a.m - b.m)
  const box = useRef<HTMLDivElement>(null)
  const [hot, setHot] = useState<{ id?: string; m: number } | null>(null)
  const X = (m: number) => (Math.max(0, Math.min(90, m)) / 90) * w
  const Y = 32
  // the line, piece by piece
  const segs: { a: number; b: number; c: string }[] = []
  let s = 0, at = 0
  for (const g of goals) { const c = s > 0 ? us : s < 0 ? them : level; segs.push({ a: at, b: g.m, c }); s += g.side === "us" ? 1 : -1; at = g.m }
  segs.push({ a: at, b: 90, c: s > 0 ? us : s < 0 ? them : level })
  // scorer labels: centred on their dot, pushed apart when they would touch
  const lab = goals.map(g => { const t = `${g.m}' ${g.name}`; const wd = t.length * 7.1 + 4; return { g, t, wd, x: X(g.m) - wd / 2 } })
  for (let i = 1; i < lab.length; i++) {
    const a = lab[i - 1], b = lab[i]
    if (a.x + a.wd + 10 > b.x) { a.x = X(a.g.m) - a.wd - 6; b.x = X(b.g.m) + 6 }
  }
  lab.forEach(l => { l.x = Math.max(0, Math.min(w - l.wd, l.x)) })
  const minuteAt = (clientX: number) => {
    const r = box.current!.getBoundingClientRect()
    return Math.max(1, Math.min(90, Math.round(((clientX - r.left) / r.width) * 90)))
  }
  const hotGoal = hot?.id ? P.doc.g.find(g => g.id === hot.id) : null
  return (
    <div ref={box} className="rd-tl" style={{ position: "relative", width: w, height: 52 }}
      onClick={e => { if (!P.edit) return; if ((e.target as HTMLElement).closest(".rd-pop")) return; setHot({ m: minuteAt(e.clientX) }); P.guide("timeline") }}>
      {lab.map(l => <span key={l.g.id} className="lab" style={{ left: l.x, color: l.g.side === "us" ? "var(--ink)" : them }}>{l.t}</span>)}
      <svg width={w} height={52} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {segs.map((g, i) => <line key={i} x1={X(g.a)} x2={X(g.b)} y1={Y} y2={Y} stroke={g.c} strokeWidth={4} />)}
        <line x1={X(45)} x2={X(45)} y1={Y - 8} y2={Y + 8} stroke="var(--ink)" strokeWidth={1.5} />
        {goals.map(g => <circle key={g.id} cx={X(g.m)} cy={Y} r={6.5} fill={g.side === "us" ? us : them} stroke="var(--bg)" strokeWidth={2}
          style={{ cursor: P.edit ? "pointer" : undefined }} onClick={e => { if (!P.edit) return; e.stopPropagation(); setHot({ id: g.id, m: g.m }) }} />)}
      </svg>
      <span className="tick" style={{ left: 0 }}>0'</span>
      <span className="tick" style={{ left: X(45), transform: "translateX(-50%)" }}>HT</span>
      <span className="tick" style={{ right: 0 }}>90'</span>
      {P.edit && hot && <GoalPop goal={hotGoal ?? null} m={hot.m} x={X(hot.m)} onClose={() => setHot(null)} />}
    </div>
  )
}

function GoalPop({ goal, m, x, onClose }: { goal: Goal | null; m: number; x: number; onClose: () => void }) {
  const P = usePage()
  const [name, setName] = useState(goal?.name ?? "")
  const [min, setMin] = useState(String(goal?.m ?? m))
  const [side, setSide] = useState<"us" | "them">(goal?.side ?? "us")
  const save = () => {
    const mm = Math.max(1, Math.min(90, parseInt(min) || m)), nm = name.trim()
    if (!nm) { onClose(); return }
    P.set(d => {
      const g = goal ? d.g.find(q => q.id === goal.id) : null
      if (g) { g.name = nm; g.m = mm; g.side = side } else d.g.push({ id: newId(), m: mm, name: nm, side })
    })
    onClose()
  }
  return (
    <Pop x={Math.max(110, x)} y={46} onClose={onClose}>
      <div className="row" style={{ alignItems: "center" }}>
        <input value={min} onChange={e => setMin(e.target.value.replace(/[^0-9]/g, "").slice(0, 2))} style={{ width: 44 }} aria-label="Minute" />
        <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Scorer" maxLength={24} onKeyDown={e => { if (e.key === "Enter") save() }} style={{ flex: 1 }} />
      </div>
      <div className="row">
        <button className={side === "us" ? "on" : ""} onClick={() => setSide("us")}>Our goal</button>
        <button className={side === "them" ? "on" : ""} onClick={() => setSide("them")}>Their goal</button>
        <button onClick={save}>Done</button>
        {goal && <button className="del" onClick={() => { P.set(d => { d.g = d.g.filter(q => q.id !== goal.id) }); onClose() }}>Delete</button>}
      </div>
    </Pop>
  )
}

/** A score out of 10: the big number and a 10-step bar. Click a step to set it. */
export function useScore({ k, big = 30, steps = 10, stepW = 21, gap = 3, h = 3, on = "var(--acc)", off = "rgba(120,112,98,0.25)" }: { k: string; big?: number; steps?: number; stepW?: number; gap?: number; h?: number; on?: string; off?: string }) {
  const P = usePage()
  const v = P.doc.n[k]
  return { num: <span className="rd-score" style={{ fontSize: big }}>{v ?? <i style={{ color: "var(--q)", fontStyle: "normal" }}>?</i>}<small>/10</small></span>,
    bar: <div className="rd-bar" style={{ gap }}>{Array.from({ length: steps }, (_, i) => <span key={i} onClick={P.edit ? () => P.set(d => { d.n[k] = d.n[k] === i + 1 ? i : i + 1 }) : undefined}
      style={{ width: stepW, height: h, background: v !== undefined && i < v ? on : off, cursor: P.edit ? "pointer" : undefined }} />)}</div> }
}

/** The chaos-to-control dial: drag the knob */
export function Dial({ k, w, from = "var(--acc)", to = "var(--acc2)", left = "CHAOS", right = "CONTROL" }: { k: string; w: number; from?: string; to?: string; left?: string; right?: string }) {
  const P = usePage()
  const v = P.doc.n[k]
  const bar = useRef<HTMLDivElement>(null)
  const set = (clientX: number) => { const r = bar.current!.getBoundingClientRect(); const t = Math.max(0, Math.min(1, (clientX - r.left) / r.width)); P.set(d => { d.n[k] = Math.round(t * 10) }) }
  return (
    <div className="rd-dial" style={{ width: w }}>
      <div ref={bar} className="track" style={{ background: `linear-gradient(90deg, ${from}, color-mix(in srgb, ${from} 50%, ${to}), ${to})` }}
        onPointerDown={e => { if (!P.edit) return; e.preventDefault(); set(e.clientX); const mv = (ev: PointerEvent) => set(ev.clientX); const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up) }; window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); P.guide(k) }}>
        <i className="knob" style={{ left: `${((v ?? 5) / 10) * 100}%`, opacity: v === undefined ? 0.45 : 1 }} />
      </div>
      <div className="ends"><span>{left}</span><span>{right}</span></div>
    </div>
  )
}

export const PARTS_CSS = `
.rd-tl .lab { position: absolute; top: 0; font: 600 13px ${INTER}; white-space: nowrap; }
.rd-tl .tick { position: absolute; top: 44px; font: 400 10px ${MONO}; color: var(--mut); letter-spacing: 1px; white-space: nowrap; }
.rd-edit .rd-tl { cursor: copy; }
.rd-score { font-family: ${COND}; font-weight: 800; line-height: 1; color: var(--ink); white-space: nowrap; }
.rd-score small { font-family: ${INTER}; font-weight: 400; font-size: 12px; color: var(--mut); margin-left: 1px; }
.rd-bar { display: flex; }
.rd-bar span { display: block; border-radius: 1px; }
.rd-dial .track { position: relative; height: 9px; border-radius: 5px; cursor: default; }
.rd-edit .rd-dial .track { cursor: ew-resize; }
.rd-dial .knob { position: absolute; top: 50%; width: 10px; height: 22px; background: #fff; border: 2px solid var(--ink); border-radius: 2px; transform: translate(-50%, -50%); }
.rd-dial .ends { display: flex; justify-content: space-between; margin-top: 7px; font: 400 9px ${MONO}; letter-spacing: 1px; color: var(--mut); }
`
