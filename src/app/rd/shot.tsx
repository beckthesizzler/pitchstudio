import type { ReactNode } from "react"
import { usePage } from "./ctx"
import { PicSpot } from "./blocks"
import { Pitch } from "./pitch"
import { T } from "./text"
import { INTER, MONO } from "./tokens"
import type { Dot, Pt, Row } from "./model"

/* A Game Shot on the page: your screenshot (from Live Analysis or your computer) with PitchStudio's broadcast marks over
   it: the score bug top left, the GAME SHOT chip top right, and tags (a ring at the player's feet, his name in bold
   outlined type). Until you add your own, a drawn stand-in shows. */

/** The drawn stand-in: a broadcast camera angle on a pitch, with players from the rows */
export function StandIn({ w, h, men }: { w: number; h: number; men: Row[] }) {
  const s = w / 780
  const band = (i: number) => { const y0 = (5 + i * 50) * s, y1 = (5 + (i + 1) * 50) * s; return <rect key={i} x={0} y={y0} width={w} height={y1 - y0} fill={i % 2 ? "#2f7a40" : "#357f46"} /> }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
      <rect width={w} height={h} fill="#2c6e3c" />
      {[0, 1, 2, 3, 4, 5, 6].map(band)}
      <g stroke="rgba(255,255,255,0.75)" strokeWidth={2 * s} fill="none">
        <path d={`M${155 * s},${5 * s} L${625 * s},${5 * s} M${155 * s},${5 * s} L${-40 * s},${300 * s} M${625 * s},${5 * s} L${820 * s},${300 * s} M${390 * s},${5 * s} L${390 * s},${h}`} />
        <ellipse cx={390 * s} cy={150 * s} rx={125 * s} ry={38 * s} />
      </g>
      {men.map((m, i) => {
        const x = Number(m.x) * w, y = Number(m.y) * h, sc = (0.75 + Number(m.y) * 0.5) * s * 1.7
        const kit = m.t === "a" ? "#a50044" : "#9fd0f2"
        return <g key={i} transform={`translate(${x},${y}) scale(${sc})`}>
          <ellipse cx={0} cy={0} rx={11} ry={3.5} fill="rgba(0,0,0,0.28)" />
          <rect x={-7.5} y={-22} width={15} height={21} rx={5} fill={kit} />
          <circle cx={0} cy={-27} r={5.5} fill="#f0c6a3" />
        </g>
      })}
    </svg>
  )
}

const tagDot = (d: Dot, p: Pt): ReactNode => (
  <g>
    <ellipse cx={p[0]} cy={p[1]} rx={27} ry={9} fill="none" stroke="#d8f34a" strokeWidth={3.5} />
    {d.name && <text x={p[0]} y={p[1] - 42} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={23} fill="#fff" style={{ paintOrder: "stroke", stroke: "#111", strokeWidth: 5, strokeLinejoin: "round" }}>{d.name.toUpperCase()}</text>}
  </g>
)

export function GameShot({ k, w, h, n, radius = 4 }: { k: string; w: number; h: number; n: number; radius?: number }) {
  const P = usePage()
  const men = P.doc.rows[`${k}men`] ?? []
  const has = !!P.doc.pics[k]
  return (
    <div className="rd-shot" style={{ width: w, height: h, borderRadius: radius }} onDoubleClick={e => { if (P.edit && !(e.target as Element).closest(".rd-dot, .rd-pop, .bug")) P.pickPic(k) }}>
      <PicSpot k={k} w={w} h={h} radius={radius} stand={<StandIn w={w} h={h} men={men} />} />
      <div className="ov">
        <Pitch k={`${k}tags`} w={w} h={h} look={{ turf: "transparent", stripes: 0, marks: false, radius }} dot={tagDot} addType="tag" hint={false}
          arrow={a => ({ color: "#d8f34a", width: 3, dash: a.kind === "ball" ? "7 6" : undefined, head: true })} />
      </div>
      <T k={`${k}bug`} className="bug" single q="HOME v AWAY" glue={false} />
      <span className="chip">GAME SHOT {n}</span>
      {P.edit && !has && <span className="swap">Double-click to add your Game Shot</span>}
    </div>
  )
}

export const SHOT_CSS = `
.rd-shot { position: relative; overflow: hidden; flex: none; }
.rd-shot .ov { position: absolute; inset: 0; }
.rd-shot .ov .rd-pitch { background: transparent; }
.rd-edit .rd-shot:hover .rd-corner { display: block; }
.rd-shot .bug { position: absolute; left: 18px; top: 16px; background: rgba(14,15,18,0.86); color: #fff; font: 800 19px/22px ${INTER}; padding: 8px 16px; border-radius: 6px; min-width: 110px; --q: rgba(255,255,255,0.5); }
.rd-shot .chip { position: absolute; right: 16px; top: 16px; background: rgba(14,15,18,0.86); color: #fff; font: 500 12px ${MONO}; letter-spacing: 2px; padding: 7px 18px; border-radius: 99px; pointer-events: none; }
.rd-shot .swap { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); background: rgba(14,15,18,0.8); color: #d8f34a; font: 600 12px ${INTER}; padding: 5px 10px; border-radius: 99px; pointer-events: none; white-space: nowrap; }
`
