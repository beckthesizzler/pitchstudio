import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Blk } from "../blocks"
import { blankDoc, newId, type Doc, type Dot, type Pt, type Zone } from "../model"
import { Pitch } from "../pitch"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES } from "../tokens"
import { Foot, Kick } from "./idea"
import type { TplDef } from "./types"

/* Zones Grid (image 36): four teams, each on its own pitch. A green oval is where the team is strong; a dashed coral oval is where it is open.
   Beside each pitch: what the strength is, and where the team can be hurt. At the bottom, where two of them collide. */

const W = 1200, H = 1480
const ROW = 235, TOP = 301
const TEAM = ["#a50044", "#ffffff", "#3b6cf0", "#d52b2b", "#1b1c22", "#e8b21a", "#2f9e5b", "#6cabdd"]
const KINDS = [{ id: "strong", label: "Strength" }, { id: "open", label: "Open zone" }]

function Row({ i }: { i: number }) {
  const P = usePage()
  const colour = P.doc.f[`tc${i}`] || TEAM[(i - 1) % TEAM.length]
  const white = colour.toLowerCase() === "#ffffff"
  const cycle = () => P.set(d => { const at = TEAM.findIndex(c => c.toLowerCase() === (d.f[`tc${i}`] || TEAM[(i - 1) % TEAM.length]).toLowerCase()); d.f[`tc${i}`] = TEAM[(at + 1) % TEAM.length] })
  const addZone = (kind: "strong" | "open") => P.set(d => {
    const p = (d.p[`zp${i}`] ??= { dots: [], arrows: [], zones: [], tags: [] })
    p.zones.push(kind === "strong" ? { id: newId(), x: 60, y: 10, w: 24, h: 40, shape: "oval", kind } : { id: newId(), x: 8, y: 22, w: 14, h: 28, shape: "oval", kind })
  })
  const dot = (d: Dot, p: Pt): ReactNode => <circle cx={p[0]} cy={p[1]} r={7.5} fill={colour} stroke={white ? "#cfcabb" : "#fff"} strokeWidth={2} />
  const zone = (z: Zone, b: { x: number; y: number; w: number; h: number }): ReactNode => z.kind === "open"
    ? <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w / 2} ry={b.h / 2} fill="var(--openf)" stroke="var(--open)" strokeWidth={2} strokeDasharray="5 4" />
    : <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w / 2} ry={b.h / 2} fill="var(--strongf)" stroke="var(--strong)" strokeWidth={2.4} />
  return (
    <Blk id={`t${i}`} label={`Team ${i}`} className="zn-row" style={{ top: TOP + (i - 1) * ROW, borderTop: i === 1 ? 0 : undefined }}>
      <div className="tm">
        <span className="bar" style={{ background: colour, border: white ? "1.5px solid var(--ink)" : undefined }} onClick={P.edit ? cycle : undefined} title={P.edit ? "Click to change the colour" : undefined} />
        <T k={`t${i}`} className="nm" q="TEAM" glue={false} />
        <T k={`t${i}s`} className="sb" single glue={false} q="4-3-3 · Coach" />
        {P.edit && <div className="zn-add"><button onClick={() => addZone("strong")}>+ Strength</button><button onClick={() => addZone("open")}>+ Open zone</button></div>}
      </div>
      <div className="pit">
        <Pitch k={`zp${i}`} w={300} h={195} look={{ turf: "var(--pitch)", stripes: 0, lines: "rgba(255,255,255,0.38)", lineW: 1.4, radius: 8, border: "var(--pbd)", borderW: 4, arcs: false }} dot={dot} zone={zone} hint={false} maxDots={11}
          adders={[{ t: "us", label: "+ Player" }]} zoneKinds={KINDS} />
      </div>
      <div className="col s"><span className="lb">STRONG</span><T k={`t${i}sh`} className="hd" q="Where he is strong, in a line" /><T k={`t${i}st`} className="tx" q="A fact that proves it" /></div>
      <div className="col o"><span className="lb">OPEN</span><T k={`t${i}oh`} className="hd" q="Where he can be hurt, in a line" /><T k={`t${i}ot`} className="tx" q="A fact that proves it" /></div>
    </Blk>
  )
}

function View() {
  return (
    <div className="zn">
      <Kick />
      <Blk id="head" label="Headline" className="zn-head">
        <T k="l1" className="l" fit={76} q="WHERE THEY’RE STRONG." />
        <T k="l2" className="l" fit={76} q="WHERE THEY’RE OPEN." />
      </Blk>
      <div className="zn-when"><T k="when1" single glue={false} q="How many teams" /><T k="when2" single glue={false} q="When" /></div>
      <Blk id="legend" label="Legend" className="zn-leg">
        <span className="k"><i className="s" /><T k="legS" as="span" single glue={false} q="MAIN STRENGTH" /></span>
        <span className="k"><i className="o" /><T k="legO" as="span" single glue={false} q="OPEN ZONE" /></span>
        <T k="dir" as="span" className="dir" single glue={false} q="EVERY TEAM ATTACKS LEFT TO RIGHT →" />
      </Blk>
      {[1, 2, 3, 4].map(i => <Row key={i} i={i} />)}
      <Blk id="collide" label="Where they collide" className="zn-col"><span className="lab">WHERE THEY<br />COLLIDE</span><T k="collide" className="tx" q="Where one team's strength meets another's open zone" /></Blk>
      <Foot />
    </div>
  )
}

export const ZONES_CSS = `
.zn { position: relative; width: ${W}px; height: ${H}px; background: var(--bg); color: var(--ink); overflow: hidden; }
.zn-head { position: absolute; left: 60px; top: 84px; width: 790px; }
.zn-head .l { font-family: ${COND}; font-weight: 800; line-height: 0.98; color: var(--ink); text-transform: uppercase; }
.zn-when { position: absolute; right: 60px; top: 108px; text-align: right; font: 400 18px/1.55 ${INTER}; color: var(--mut); }
.zn-leg { position: absolute; left: 60px; right: 60px; top: 264px; display: flex; align-items: center; gap: 30px; font: 400 12.5px ${MONO}; letter-spacing: 2.2px; color: var(--mut); text-transform: uppercase; }
.zn-leg .k { display: inline-flex; align-items: center; gap: 10px; }
.zn-leg i { width: 26px; height: 15px; border-radius: 50%; display: inline-block; }
.zn-leg i.s { background: var(--strongf); border: 1.5px solid var(--strong); }
.zn-leg i.o { background: var(--openf); border: 1.5px dashed var(--open); }
.zn-leg .dir { margin-left: auto; }
.zn:before { content: ""; position: absolute; left: 60px; right: 60px; top: 300px; border-top: 1px solid var(--rule); }
.zn-row { position: absolute; left: 60px; width: 1080px; height: ${ROW}px; border-top: 1px solid var(--rule); box-sizing: border-box; }
.zn-row .tm { position: absolute; left: 0; top: 76px; width: 200px; }
.zn-row .bar { display: block; width: 34px; height: 7px; border-radius: 4px; margin-bottom: 12px; box-sizing: border-box; }
.rd-edit .zn-row .bar { cursor: pointer; }
.zn-row .nm { font: 800 40px/1 ${COND}; text-transform: uppercase; color: var(--ink); text-wrap: balance; }
.zn-row .sb { font: 400 15px ${INTER}; color: var(--mut); margin-top: 7px; }
.zn-row .zn-add { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 12px; }
.zn-row .zn-add button { background: #0e0f12; color: #d8f34a; border: 0; border-radius: 99px; font: 600 11px ${INTER}; padding: 4px 9px; cursor: pointer; }
.zn-row .pit { position: absolute; left: 216px; top: 21px; }
.zn-row .col { position: absolute; top: 58px; width: 258px; }
.zn-row .col.s { left: 542px; } .zn-row .col.o { left: 824px; width: 256px; }
.zn-row .lb { display: block; font: 700 12.5px ${MONO}; letter-spacing: 2.2px; }
.zn-row .col.s .lb { color: var(--sl); } .zn-row .col.o .lb { color: var(--ol); }
.zn-row .hd { font: 700 20px/1.25 ${INTER}; color: var(--ink); margin-top: 9px; text-wrap: pretty; }
.zn-row .tx { font: 400 14px/1.55 ${INTER}; color: var(--mut); margin-top: 9px; text-wrap: pretty; }
.zn-col { position: absolute; left: 60px; top: 1288px; width: 1080px; box-sizing: border-box; background: var(--box); border-radius: 18px; padding: 26px 28px 26px 28px; display: flex; gap: 22px; align-items: center; }
.zn-col .lab { font: 700 12.5px/1.5 ${MONO}; letter-spacing: 2.2px; color: var(--acc); width: 100px; flex: none; }
.zn-col .tx { font: 400 20px/1.5 ${INTER}; color: var(--ink); width: 640px; text-wrap: pretty; }
`

/* the example: the four contenders, from the pitch in the image */
const zc = (ox: number, oy: number) => (x: number, y: number): Pt => [Math.round(((x - ox) / 300) * 105 * 10) / 10, Math.round(((y - oy) / 195) * 68 * 10) / 10]
const dots = (c: (x: number, y: number) => Pt, list: [number, number][]): Dot[] => list.map(([x, y]) => { const p = c(x, y); return { id: newId(), t: "us", x: p[0], y: p[1] } })
const oval = (kind: "strong" | "open", x: number, y: number, w: number, h: number): Zone => ({ id: newId(), x, y, w, h, shape: "oval", kind })

function example(): Doc {
  const d = blankDoc("zones")
  Object.assign(d.f, {
    series: "FRAMEWORKS Nº 09", tagline: "TEAM ANALYSIS · EUROPE",
    l1: "WHERE THEY’RE STRONG.", l2: "WHERE THEY’RE OPEN.", when1: "Four contenders", when2: "December 2026",
    legS: "MAIN STRENGTH", legO: "OPEN ZONE", dir: "EVERY TEAM ATTACKS LEFT TO RIGHT →",
    t1: "BARCELONA", t1s: "4-2-3-1 · Flick", t1sh: "The front four.", t1st: "Raphinha has 26 goals this season. The City winner was Barça’s 400th under Flick.",
    t1oh: "The right channel when Yamal stays high.", t1ot: "Madrid scored twice at Camp Nou from balls into the channels.",
    t2: "REAL MADRID", t2s: "4-2-3-1 · Mourinho", t2sh: "Going direct, down the wide channels.", t2st: "At Camp Nou: 4 direct attacks and 15.1 m per move, the most any side has managed against Barça.",
    t2oh: "Central midfield.", t2ot: "Mourinho has hinted the Valverde–Tchouaméni pivot is over.",
    t3: "PSG", t3s: "4-3-3 · Luis Enrique", t3sh: "The midfield three keep the ball and press as one.", t3st: "16 games unbeaten in all competitions.",
    t3oh: "Their own third under a high press.", t3ot: "At Villa, their first shot on target was the 88th-minute equaliser.",
    t4: "ARSENAL", t4s: "4-2-3-1 · Arteta", t4sh: "Once ahead, they don’t lose.", t4st: "Unbeaten in 22 straight league games after scoring first.",
    t4oh: "The centre-backs, late on.", t4ot: "On his return, a Saliba lapse let Brentford level in the 88th.",
    collide: "Madrid’s strength points straight at Barça’s open zone. Direct balls into the channels: that is how they won at Camp Nou.",
    src: "Sources: SI, The Analyst, Flashscore, Daily Cannon, Irish News (Oct–Dec 2026). Zones are my read.",
    tc1: "#a50044", tc2: "#ffffff", tc3: "#3b6cf0", tc4: "#d52b2b",
  })
  const a = zc(276, 321), b = zc(276, 557), c = zc(276, 792), e = zc(276, 1027)
  d.p.zp1 = { dots: dots(a, [[348, 349], [330, 392], [387, 395], [292, 418], [330, 443], [387, 453], [347, 486], [450, 417], [510, 417], [462, 352], [462, 483]]), arrows: [], tags: [], zones: [oval("strong", 56, 4.9, 30, 57.5), oval("open", 27, 51.3, 32, 14.6)] }
  d.p.zp2 = { dots: dots(b, [[347, 584], [330, 627], [387, 630], [293, 652], [330, 679], [387, 675], [347, 721], [450, 652], [510, 652], [462, 587], [462, 719]]), arrows: [], tags: [], zones: [oval("strong", 51, 2.8, 28, 15.7), oval("strong", 51, 49.2, 28, 15.4), oval("open", 33.2, 18.5, 11.9, 30)] }
  d.p.zp3 = { dots: dots(c, [[347, 819], [329, 862], [381, 887], [293, 887], [329, 913], [347, 957], [418, 848], [418, 929], [484, 822], [512, 887], [484, 954]]), arrows: [], tags: [], zones: [oval("strong", 32.9, 11.5, 24.5, 44), oval("open", 4.6, 9.4, 17.9, 48)] }
  d.p.zp4 = { dots: dots(e, [[347, 1055], [329, 1097], [293, 1122], [329, 1147], [347, 1191], [387, 1100], [387, 1145], [450, 1123], [462, 1057], [462, 1188], [510, 1123]]), arrows: [], tags: [], zones: [oval("strong", 32.9, 18.5, 28.7, 31.4), oval("open", 14.7, 17.4, 9.5, 27.9)] }
  d.meta.example = true
  return d
}

export const zones: TplDef = {
  id: "zones", door: "idea", name: "Zones Grid", mins: "~10 min",
  palettes: () => PALETTES.zones,
  width: () => W,
  View,
  example: () => example(),
  exampleOf: "Four contenders",
  fit: ["l1", "l2"],
  source: "src",
  guide: {
    head: { title: "Headline", q: "Two lines: where they are strong, where they are open. Each stays on one line.", ex: "l1" },
    legend: { title: "Legend", q: "Says what the two kinds of oval mean. Edit the words if you use other names.", ex: "legS" },
    t1: { title: "A team", q: "Name the team and its shape. Drag players, then add an oval for a strength or an open zone and drag its corner to size it.", ex: "t1sh" },
    t2: { title: "A team", q: "Name the team and its shape. Drag players, then add an oval for a strength or an open zone and drag its corner to size it.", ex: "t2sh" },
    t3: { title: "A team", q: "Name the team and its shape. Drag players, then add an oval for a strength or an open zone and drag its corner to size it.", ex: "t3sh" },
    t4: { title: "A team", q: "Name the team and its shape. Drag players, then add an oval for a strength or an open zone and drag its corner to size it.", ex: "t4sh" },
    collide: { title: "Where they collide", q: "Where one team's strength points straight at another's open zone.", ex: "collide" },
    foot: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
  },
}
