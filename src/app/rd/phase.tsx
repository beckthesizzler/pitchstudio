import type { ReactNode } from "react"
import { usePage } from "./ctx"
import { COND, INTER, SERIF } from "./tokens"

/* The six phases of football as a wheel: the right half with the ball (settled possession, attacking transition,
   attacking set plays), the left half without it (defensive set plays, settled defence, defensive transition).
   Wedge length shows the rating: Strong, Neutral, Weak or Low role. Click a wedge to change its rating. */

export const PHASES = [
  { id: "sp", name: "Settled possession", side: "with" },
  { id: "at", name: "Attacking transition", side: "with" },
  { id: "asp", name: "Attacking set plays", side: "with" },
  { id: "dsp", name: "Defensive set plays", side: "without" },
  { id: "sd", name: "Settled defence", side: "without" },
  { id: "dt", name: "Defensive transition", side: "without" },
] as const
export type Rating = "strong" | "neutral" | "weak" | "low"
export const RATINGS: Rating[] = ["strong", "neutral", "weak", "low"]
export const RATING_NAME: Record<Rating, string> = { strong: "STRONG", neutral: "NEUTRAL", weak: "WEAK", low: "LOW ROLE" }
const LEN: Record<Rating, number> = { strong: 1, neutral: 0.62, weak: 0.33, low: 0.18 }
export const wedgeLen = (rating: Rating | undefined, r: number, rIn: number) => rating ? rIn + (r - rIn) * LEN[rating] : rIn
/** Where a wedge's white dot sits, from the wheel's centre (phase i, clockwise from twelve o'clock) */
export function dotPos(i: number, rating: Rating | undefined, r: number, rIn: number): [number, number] {
  const len = wedgeLen(rating, r, rIn), mid = ((-90 + i * 60 + 30) * Math.PI) / 180, d = len - Math.min(12, (len - rIn) / 2)
  return [d * Math.cos(mid), d * Math.sin(mid)]
}
/** Which way a player leans: more with the ball, more without, or level */
export function bias(rt: Record<string, Rating | undefined>): string {
  const v = (id: string) => ({ strong: 3, neutral: 2, weak: 1, low: 0 } as Record<string, number>)[rt[id] ?? ""] ?? 0
  const w = v("sp") + v("at") + v("asp"), o = v("dsp") + v("sd") + v("dt")
  return w - o >= 2 ? "ATTACK-HEAVY" : o - w >= 2 ? "DEFENCE-HEAVY" : "BALANCED"
}

export const useRatings = (): Record<string, Rating | undefined> => {
  const P = usePage()
  const out: Record<string, Rating | undefined> = {}
  for (const r of P.doc.rows.ph ?? []) out[String(r.p)] = r.r as Rating
  return out
}
export function setRating(set: (fn: (d: import("./model").Doc) => void) => void, id: string, next?: Rating) {
  set(d => {
    const list = (d.rows.ph ??= [])
    const i = list.findIndex(r => r.p === id)
    const cur = i >= 0 ? (list[i].r as Rating) : undefined
    const r = next ?? RATINGS[(RATINGS.indexOf(cur ?? "low") + 1) % RATINGS.length]
    if (i >= 0) list[i] = { p: id, r }; else list.push({ p: id, r })
  })
}

/** The wheel. colours: one per rating; track: the empty part of a wedge */
export function Wheel({ r, rIn, colours, track, hub, center, dots, dash = "rgba(255,255,255,0.45)", gap = 1.6, dashOut = 10 }: {
  r: number; rIn: number; colours: Record<Rating, string>; track: string; hub: string; center: ReactNode; dots?: boolean; dash?: string; gap?: number; dashOut?: number
}) {
  const P = usePage()
  const rt = useRatings()
  const size = r * 2 + 4, c = r + 2
  const pt = (rad: number, deg: number) => [c + rad * Math.cos((deg * Math.PI) / 180), c + rad * Math.sin((deg * Math.PI) / 180)]
  const wedge = (a0: number, a1: number, r0: number, r1: number) => {
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0)
    return `M${x0},${y0} A${r1},${r1} 0 0 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 0 0 ${x3},${y3} Z`
  }
  return (
    <div style={{ position: "relative", width: size, height: size }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block", overflow: "visible" }}>
      {PHASES.map((ph, i) => {
        const a0 = -90 + i * 60 + gap, a1 = -90 + (i + 1) * 60 - gap
        const rating = rt[ph.id]
        const len = wedgeLen(rating, r, rIn)
        const off = dotPos(i, rating, r, rIn), dp = [c + off[0], c + off[1]]
        return <g key={ph.id} style={{ cursor: P.edit ? "pointer" : undefined }} onClick={P.edit ? () => { setRating(P.set, ph.id); P.guide("wheel") } : undefined}>
          <path d={wedge(a0, a1, rIn, r)} fill={track} />
          {rating && <path d={wedge(a0, a1, rIn, len)} fill={colours[rating]} />}
          {dots && rating && <circle cx={dp[0]} cy={dp[1]} r={4.5} fill="#fff" stroke="#2b3033" strokeWidth={1.5} />}
        </g>
      })}
      <line x1={c} x2={c} y1={c - r - dashOut} y2={c + r + dashOut} stroke={dash} strokeWidth={1.5} strokeDasharray="4 4" />
      <circle cx={c} cy={c} r={rIn - 2} fill={hub} />
    </svg>
    {/* the centre is plain HTML over the wheel (not inside the SVG), so exports keep its styles */}
    <div style={{ position: "absolute", left: c - rIn, top: c - rIn, width: rIn * 2, height: rIn * 2, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>{center}</div>
    </div>
  )
}

export const PHASE_CSS = `
.ph-hub-name { font: 700 28px ${SERIF}; color: #fff; text-align: center; line-height: 1.1; }
.ph-hub-sub { font: 500 10px ${INTER}; letter-spacing: 2px; color: #f3c6d6; margin-top: 4px; text-align: center; }
.ph-hub-num { font: 800 22px ${COND}; color: #fff; }
`
