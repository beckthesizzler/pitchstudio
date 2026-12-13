import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Badge, Blk, Sign, Stamp } from "../blocks"
import { blankDoc, newId, plain, type Arrow, type Doc, type Dot, type Pt, type Zone } from "../model"
import { Label, Pitch, type Region } from "../pitch"
import { GameShot } from "../shot"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES } from "../tokens"
import { formation, pickXI } from "../team"
import type { TplDef } from "./types"

/* Two-State (images 17 and 18): two pitches side by side, made in about 5 minutes. Two modes, the same words kept:
   Formations (two XIs, with reach lines and movement) and With and without the ball (the same XI in and out of
   possession, with a Game Shot and your text). */

const RF: Region = [-1.9, -1.9, 106.9, 69.9]
const RW: Region = [-0.9, -0.9, 105.9, 68.9]
const COLS: Record<string, string> = { w: "#ffffff", cb: "var(--acc)", cover: "var(--acc2)", gold: "var(--gold)", on: "var(--acc)" }

const fdot = (d: Dot, p: Pt): ReactNode => {
  if (d.t === "ghost") return <g><circle cx={p[0]} cy={p[1]} r={10} fill="none" stroke="#fff" strokeWidth={1.6} strokeDasharray="3 3" />{d.num && <text x={p[0]} y={p[1] + 4} textAnchor="middle" fontFamily={INTER} fontWeight={700} fontSize={11} fill="#fff">{d.num}</text>}</g>
  const c = COLS[d.t] ?? "#fff"
  return <g><circle cx={p[0]} cy={p[1]} r={11.5} fill={c} stroke={d.t === "w" ? "rgba(0,0,0,0.18)" : "#fff"} strokeWidth={d.t === "w" ? 1 : 2.2} /><Label p={p} d={d} text={d.name ?? ""} size={15} gap={18} /></g>
}
const wdot = (d: Dot, p: Pt): ReactNode => d.t === "off"
  ? <g><circle cx={p[0]} cy={p[1]} r={11} fill="none" stroke="#fff" strokeWidth={2.4} /><Label p={p} d={d} text={d.name ?? ""} size={10.5} gap={15} shadow={false} /></g>
  : <g><circle cx={p[0]} cy={p[1]} r={11} fill="var(--acc)" stroke="#fff" strokeWidth={2.4} /><Label p={p} d={d} text={d.name ?? ""} size={10.5} gap={15} shadow={false} /></g>
const farrow = (a: Arrow) => a.col === "gold" ? { color: "var(--gold)", width: 2.4, head: !a.flat } : { color: "#fff", width: 2.2, dash: a.kind === "run" ? "2 5" : "6 5", head: true }
function fzone(z: Zone, b: { x: number; y: number; w: number; h: number }): ReactNode {
  if (z.kind === "line") return <g><line x1={b.x} x2={b.x + b.w} y1={b.y} y2={b.y} stroke="#fff" strokeWidth={2} strokeDasharray="7 5" />{z.label && <text x={b.x + b.w - 6} y={b.y + 18} textAnchor="end" fontFamily={INTER} fontWeight={600} fontSize={10.5} fill="#fff">{z.label}</text>}</g>
  if (z.kind === "box") return <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill="rgba(216,243,74,0.16)" stroke="#d8f34a" strokeWidth={2.5} />
  return <g><rect x={b.x} y={b.y} width={b.w} height={b.h} fill="rgba(255,255,255,0.16)" />{z.label && <text x={b.x + b.w / 2} y={b.y + b.h * 0.3} textAnchor="middle" fontFamily={INTER} fontWeight={700} fontSize={13} fill="#fff" letterSpacing={0.4}>{z.label}</text>}</g>
}

function Legend() {
  const P = usePage()
  const items = (P.doc.rows.legend ?? []) as { t: string; c?: string; k: string }[]
  return <Blk id="legend" label="Legend" className="ts-legend">
    {items.map((it, i) => <span key={i} className="it">
      {it.t === "dot" ? <i className="dt" style={{ background: COLS[it.c ?? "cb"] }} /> : it.t === "line" ? <i className="ln" /> : <i className="ln dot" />}
      <T k={it.k} as="span" single q="What it means" glue={false} />
    </span>)}
  </Blk>
}

function View() {
  const P = usePage()
  const m = P.doc.mode || "formations"
  const kick = <span>@{P.handle.toUpperCase()} · <T k="series" as="span" single q={m === "formations" ? "FORMATIONS" : "FRAMEWORKS Nº 01"} /></span>
  if (m === "formations") return (
    <div className="ts f">
      <i className="ts-stripe" />
      <Blk id="head" label="Header" className="ts-head">
        <div className="ts-kick"><Badge size={24} />{kick}</div>
        <T k="head" className="ts-title" fit={98} q="YOUR TITLE" />
        <Stamp size={118} className="ts-stamp" />
      </Blk>
      <Blk id="pitches" label="Two formations" className="ts-two">
        {[1, 2].map(i => <div key={i} className="col">
          <T k={`t${i}`} className={`ft c${i}`} single q={i === 1 ? "4-3-3" : "3-4-3"} />
          <Pitch k={`p${i}`} w={498} h={766} region={RF} vertical look={{ turf: "var(--pitch)", stripes: 9, stripe: 0.7, lines: "rgba(255,255,255,0.9)", lineW: 2, radius: 0, border: "#2a4a33", arcs: true }} dot={fdot} arrow={farrow} zone={fzone} addType="w" />
        </div>)}
      </Blk>
      <Legend />
      <Blk id="foot" label="Footer" className="ts-foot"><T k="src" className="src" q="Where it comes from" /><Sign /></Blk>
    </div>
  )
  return (
    <div className="ts w">
      <i className="ts-stripe" />
      <Blk id="head" label="Header" className="ts-headw">
        <div className="ts-kick l"><Badge size={22} />{kick}</div>
        <T k="cat" className="ts-cat" single q="CATEGORY · TOPIC" />
      </Blk>
      <Blk id="lead" label="What you have to know" className="ts-lead"><T k="lead" q="What you have to know, in one or two sentences" /></Blk>
      <Blk id="shot" label="Game Shot" className="ts-shot">
        <GameShot k="shot1" w={780} h={290} n={1} />
        <T k="cap" className="cap" single q="A caption for the Game Shot" />
      </Blk>
      <Blk id="body" label="Your analysis" className="ts-body"><T k="body" q="Your analysis: what changes between the two shapes, and why" /></Blk>
      <Blk id="pitches" label="With and without the ball" className="ts-twow">{/* same words, second look */}
        {[1, 2].map(i => <div key={i} className="col">
          <T k={`t${i}`} className="wt" single q={i === 1 ? "With the ball" : "Without the ball"} />
          <Pitch k={`p${i}`} w={304} h={470} region={RW} vertical look={{ turf: i === 1 ? "var(--pitch)" : "var(--off)", stripes: 0, lines: "rgba(255,255,255,0.85)", lineW: 1.6, radius: 2, border: i === 1 ? "color-mix(in srgb, var(--pitch) 70%, #000)" : "color-mix(in srgb, var(--off) 75%, #000)", arcs: false }} dot={wdot} arrow={farrow} zone={fzone} addType={i === 1 ? "on" : "off"} />
          <T k={`b${i}`} className={`bl c${i}`} single q={i === 1 ? "THE SHAPE IN ONE LINE" : "THE SHAPE IN ONE LINE"} />
        </div>)}
      </Blk>
      <Blk id="foot" label="Footer" className="ts-foot"><T k="src" className="src" q="Where it comes from" /><Sign handle={false} /></Blk>
    </div>
  )
}

export const TWO_CSS = `
.ts { position: static; box-sizing: border-box; color: var(--ink); }
.ts-stripe { position: absolute; left: 0; top: 0; bottom: 0; width: 22px; background: linear-gradient(90deg, var(--acc2) 0 10px, var(--acc) 10px 22px); }
.ts.f { width: 1180px; padding: 27px 55px 26px 58px; }
.ts-head { position: relative; text-align: center; }
.ts-kick { display: inline-flex; align-items: center; gap: 14px; font: 500 16px ${MONO}; letter-spacing: 5.6px; color: var(--acc); white-space: nowrap; }
.ts-title { margin: 14px auto 0; width: 860px; font-family: ${COND}; font-weight: 800; line-height: 1; color: var(--ink); text-transform: uppercase; text-align: center; }
.ts-title em { color: var(--acc); }
.ts-stamp { position: absolute; right: -24px; top: -2px; }
.ts-two { display: grid; grid-template-columns: 498px 498px; gap: 71px; margin-top: 4px; }
.ts-two .ft { text-align: center; font: 800 64px/1 ${COND}; margin-bottom: 12px; }
.ts-two .ft.c1 { color: var(--acc2); } .ts-two .ft.c2 { color: var(--acc); }
.ts-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 26px; margin-top: 22px; font: 400 17.5px ${INTER}; }
.ts-legend .it { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.ts-legend .dt { width: 18px; height: 18px; border-radius: 50%; display: inline-block; }
.ts-legend .ln { width: 30px; height: 0; border-top: 2.4px solid var(--gold); display: inline-block; }
.ts-legend .ln.dot { border-top: 2.4px dotted var(--mut); }
.ts-foot { margin-top: 30px; display: flex; justify-content: space-between; align-items: center; gap: 30px; }
.ts-foot .src { font: italic 400 16px ${INTER}; color: var(--mut); }
.ts.w { width: 1200px; padding: 30px 60px 22px 60px; }
.ts-headw { display: flex; justify-content: space-between; align-items: center; }
.ts-kick.l { font-size: 13px; letter-spacing: 2.6px; gap: 12px; }
.ts-cat { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: var(--acc); }
.ts-lead { margin: 36px 0 0 24px; width: 750px; }
.ts-lead .rd-t { font: italic 400 32px/45px ${INTER}; color: #3a3a3e; }
.ts-lead .rd-t b { font-weight: 800; color: #2a2a2e; }
.ts-shot { margin: 24px auto 0; width: 780px; text-align: center; }
.ts-shot .cap { margin-top: 14px; font: 400 20px ${INTER}; color: var(--mut); }
.ts-body { margin: 34px 0 0 20px; }
.ts-body .rd-t { font: 400 26px/41px ${INTER}; color: #3a3a3e; }
.ts-body .rd-t b { font-weight: 700; color: #1b1b1f; }
.ts-twow { display: grid; grid-template-columns: 304px 304px; gap: 144px; justify-content: center; margin-top: 30px; }
.ts-twow .wt { text-align: center; font: 400 38px ${INTER}; color: #1b1b1f; margin-bottom: 18px; }
.ts-twow .bl { margin-top: 14px; font: 500 15px ${MONO}; letter-spacing: 3px; white-space: nowrap; }
.ts-twow .bl.c1 { color: var(--acc); } .ts-twow .bl.c2 { color: var(--mut); text-align: center; }
.ts.w .ts-foot { margin-top: 30px; } .ts.w .ts-foot .src { font: 400 14px ${INTER}; }
`

/* ── the examples ── */
const vconv = (R: Region, ox: number, oy: number, w: number, h: number) => (px: number, py: number): Pt => {
  const sx = w / (R[3] - R[1]), sy = h / (R[2] - R[0])
  return [R[0] + (h - (py - oy)) / sy, R[1] + (px - ox) / sx]
}
const dd = (c: (x: number, y: number) => Pt, t: string, x: number, y: number, name?: string, more: Partial<Dot> = {}): Dot => { const p = c(x, y); return { id: newId(), t, name, x: p[0], y: p[1], ...more } }
const aa = (c: (x: number, y: number) => Pt, kind: Arrow["kind"], col: string, a: [number, number], b: [number, number], more: Partial<Arrow> = {}): Arrow => ({ id: newId(), kind, col, a: c(...a), b: c(...b), bend: 0, ...more })

function dreamBarca(): Doc {
  const d = blankDoc("twoState", "formations")
  d.f = {
    series: "FORMATIONS", head: "MY DREAM <em>BARÇA</em>", t1: "4-3-3", t2: "3-4-3",
    src: "Illustrative lineup, not tracking data. Gordon and Raphinha swap between LW and 9.",
    lg1: "Ball-carrying centre-backs", lg2: "Covering centre-back", lg3: "Espart", lg4: "Reach: passes to teammates", lg5: "Movement",
    t1n: "", lead: "", body: "",
  }
  d.rows.legend = [{ t: "dot", c: "cb", k: "lg1" }, { t: "dot", c: "cover", k: "lg2" }, { t: "dot", c: "gold", k: "lg3" }, { t: "line", k: "lg4" }, { t: "dotted", k: "lg5" }]
  const L = vconv(RF, 58, 236, 498, 766), Rt = vconv(RF, 627, 236, 498, 766)
  d.p.p1 = {
    dots: [dd(L, "w", 307, 383, "Raphinha"), dd(L, "w", 142, 427, "Gordon"), dd(L, "w", 471, 427, "Yamal"), dd(L, "w", 203, 581, "Pedri / Gavi"), dd(L, "w", 409, 581, "Frenkie"), dd(L, "w", 307, 665, "Rodri / Bernal"),
      dd(L, "cb", 142, 764, "Bastoni"), dd(L, "cover", 252, 792, "Cubarsí"), dd(L, "cb", 362, 792, "Acheampong"), dd(L, "gold", 471, 764, "Espart"), dd(L, "w", 307, 907, "Joan García")],
    arrows: [aa(L, "ball", "white", [166, 418], [287, 389], { both: true })], zones: [], tags: [],
  }
  const z1 = Rt(627, 722), z2 = Rt(1125, 1002)
  d.p.p2 = {
    dots: [dd(Rt, "w", 876, 364, "Raphinha"), dd(Rt, "w", 725, 398, "Gordon"), dd(Rt, "w", 1028, 398, "Yamal"), dd(Rt, "w", 793, 482, "Pedri / Gavi"), dd(Rt, "w", 965, 524, "Frenkie"), dd(Rt, "w", 808, 607, "Rodri / Bernal"),
      dd(Rt, "gold", 931, 595, "Espart"), dd(Rt, "ghost", 869, 658, undefined, { num: "6" }), dd(Rt, "cb", 753, 707, "Bastoni"), dd(Rt, "cover", 876, 729, "Cubarsí"), dd(Rt, "cb", 1000, 707, "Acheampong"), dd(Rt, "w", 876, 855, "Joan García")],
    arrows: [
      aa(Rt, "ball", "white", [745, 392], [856, 366], { both: true }),
      aa(Rt, "ball", "gold", [756, 696], [791, 494], { flat: true }), aa(Rt, "ball", "gold", [758, 698], [804, 618], { flat: true }),
      aa(Rt, "ball", "gold", [995, 696], [936, 606], { flat: true }), aa(Rt, "ball", "gold", [998, 696], [966, 536], { flat: true }),
      aa(Rt, "run", "white", [742, 712], [677, 556], { bend: -0.42 }), aa(Rt, "run", "white", [745, 715], [677, 886], { bend: 0.45 }),
      aa(Rt, "run", "white", [1011, 712], [1079, 556], { bend: 0.42 }), aa(Rt, "run", "white", [1008, 715], [1079, 886], { bend: -0.45 }),
      aa(Rt, "run", "white", [817, 614], [858, 652]),
    ],
    zones: [{ id: newId(), kind: "band", x: z2[0], y: z1[1], w: z1[0] - z2[0], h: z2[1] - z1[1], label: "SPACE BEHIND THE LINE" }],
    tags: [],
  }
  d.meta.example = true
  return d
}

function withWithout(): Doc {
  const d = blankDoc("twoState", "withWithout")
  d.meta.match = { home: "Barcelona", away: "Manchester City", hs: 2, as: 1 }; d.meta.us = "Barcelona"; d.meta.them = "Manchester City"
  d.f = {
    series: "FRAMEWORKS Nº 07", cat: "TEAM ANALYSIS · SHAPES",
    lead: "<b>What you have to know:</b> with Pedri, De Jong and Yamal out, Flick’s Barça were two different teams against City, depending on who had the ball.",
    cap: "Give this game a rewatch: Barça 2–1 Man City, 8 December.", shot1bug: "BAR v MCI",
    body: "<b>Watch Olmo, not the front three:</b> a 10 playing beside Rodri as a 6. When he drops, his marker has to follow him deep or leave him free, and Joan García becomes the extra man City can’t mark. Enzo Fernández was booked after 29 minutes chasing it. Without the ball, Fermín steps up beside Raphinha into a 4-4-2 that presses from the front. Same eleven players. Two different teams.",
    t1: "With the ball", t2: "Without the ball", b1: "BASE OF 5: KEEPER, 2 CBs, 2 PIVOTS", b2: "4-4-2 PRESS",
    src: "Starting XI: UEFA. Shapes are my read, not tracking data. Game Shot: stand-in for your own screenshot.",
  }
  d.rows.shot1men = [
    [0.32, 0.83, "a"], [0.46, 0.57, "a"], [0.615, 0.565, "a"], [0.38, 0.65, "a"], [0.55, 0.69, "a"], [0.665, 0.81, "a"],
    [0.42, 0.83, "b"], [0.52, 0.53, "b"], [0.585, 0.87, "b"], [0.72, 0.65, "b"], [0.795, 0.46, "b"],
  ].map(([x, y, t]) => ({ x, y, t }))
  d.p.shot1tags = { dots: [{ id: newId(), t: "tag", name: "Rodri", x: (300 / 780) * 105, y: (189 / 290) * 68 }, { id: newId(), t: "tag", name: "Olmo", x: (430 / 780) * 105, y: (211 / 290) * 68 }], arrows: [], zones: [], tags: [] }
  const L = vconv(RW, 224, 910, 304, 470), Rr = vconv(RW, 672, 910, 304, 470)
  d.p.p1 = {
    dots: [dd(L, "on", 376, 972, "Raphinha"), dd(L, "on", 264, 1026, "Gordon"), dd(L, "on", 488, 1026, "Adeyemi"), dd(L, "on", 376, 1097, "Fermín"), dd(L, "on", 260, 1155, "G. Martín"), dd(L, "on", 492, 1173, "Koundé"),
      dd(L, "on", 340, 1209, "Rodri"), dd(L, "on", 412, 1227, "Olmo"), dd(L, "on", 322, 1272, "Cubarsí"), dd(L, "on", 430, 1272, "E. García"), dd(L, "on", 376, 1348, "J. García", { lab: "above" })],
    arrows: [], tags: [],
    zones: (() => { const a = L(290, 1188), b = L(462, 1376); return [{ id: newId(), kind: "box", x: b[0], y: a[1], w: a[0] - b[0], h: b[1] - a[1] }] })(),
  }
  d.p.p2 = {
    dots: [dd(Rr, "off", 792, 1008, "Raphinha"), dd(Rr, "off", 855, 1022, "Fermín"), dd(Rr, "off", 712, 1097, "Gordon"), dd(Rr, "off", 792, 1115, "Rodri"), dd(Rr, "off", 855, 1115, "Olmo"), dd(Rr, "off", 935, 1097, "Adeyemi"),
      dd(Rr, "off", 712, 1178, "G. Martín"), dd(Rr, "off", 784, 1187, "Cubarsí"), dd(Rr, "off", 864, 1187, "E. García"), dd(Rr, "off", 935, 1178, "Koundé"), dd(Rr, "off", 823, 1294, "J. García")],
    arrows: [], tags: [],
    zones: (() => { const a = Rr(672, 1222), b = Rr(976, 1222); return [{ id: newId(), kind: "line", x: a[0], y: a[1], w: 0.01, h: b[1] - a[1], label: "high line" }] })(),
  }
  d.meta.example = true
  return d
}

export const twoState: TplDef = {
  id: "twoState", door: "match", name: "Two-State", mins: "~5 min",
  modes: [{ id: "formations", name: "Formations" }, { id: "withWithout", name: "With and without the ball" }],
  palettes: mode => mode === "withWithout" ? PALETTES.withWithout : PALETTES.formations,
  width: d => (d.mode === "withWithout" ? 1200 : 1180),
  View,
  example: mode => (mode === "withWithout" ? withWithout() : dreamBarca()),
  exampleOf: "My Dream Barça",
  pick: (p, mode) => {
    const d = blankDoc("twoState", mode || "formations")
    const f = p.fixture!
    d.f.series = mode === "withWithout" ? `FRAMEWORKS Nº ${String(p.issue).padStart(2, "0")}` : "FORMATIONS"
    d.f.cat = "TEAM ANALYSIS · SHAPES"
    d.f.shot1bug = `${(p.us?.short ?? f.home).slice(0, 3).toUpperCase()} v ${(p.them?.short ?? f.away).slice(0, 3).toUpperCase()}`
    d.f.t1 = mode === "withWithout" ? "With the ball" : "4-3-3"; d.f.t2 = mode === "withWithout" ? "Without the ball" : "4-4-2"
    const lay = (name: string, t: string, which: "on" | "off") => {
      const fm = formation(name), xi = pickXI(p.us, fm), C = vconv(RW, 0, 0, 304, 470)
      void C
      return fm.on.map((pt, i) => ({ id: newId(), t, name: xi[i]?.name ?? "", x: which === "on" ? pt[0] : fm.off[i][0], y: which === "on" ? pt[1] : fm.off[i][1] }) as Dot)
    }
    if (mode === "withWithout") { d.p.p1 = { dots: lay("4-3-3", "on", "on"), arrows: [], zones: [], tags: [] }; d.p.p2 = { dots: lay("4-3-3", "off", "off"), arrows: [], zones: [], tags: [] } }
    else { d.p.p1 = { dots: lay("4-3-3", "w", "on"), arrows: [], zones: [], tags: [] }; d.p.p2 = { dots: lay("4-4-2", "w", "on"), arrows: [], zones: [], tags: [] } }
    d.f.lg1 = "Your key"; d.rows.legend = [{ t: "dot", c: "cb", k: "lg1" }, { t: "line", k: "lg2" }, { t: "dotted", k: "lg3" }]
    d.f.lg2 = "Reach: passes to teammates"; d.f.lg3 = "Movement"
    return d
  },
  fit: ["head"],
  source: "src",
  guide: {
    head: { title: "Title", q: "Name the idea. It stays on one line. ⌘I colours a word.", ex: "head" },
    pitches: { title: "Two pitches", q: "Drag players into each shape. Tap the label above each pitch to name it. Draw reach lines and movement from a player." },
    p1: { title: "First pitch", q: "Drag players into the first shape. Drag from a player to draw." }, p2: { title: "Second pitch", q: "The same players, the second shape." },
    t1: { title: "First shape", q: "Name the first shape.", ex: "t1" }, t2: { title: "Second shape", q: "Name the second shape.", ex: "t2" },
    legend: { title: "Legend", q: "What each colour and line means.", ex: "lg1" },
    lead: { title: "What you have to know", q: "Start with what the reader has to know, in one or two sentences. ⌘B for the bold run-in.", ex: "lead" },
    shot: { title: "Game Shot", q: "Double-click to drop in your Game Shot. Drag a name onto it to tag a player." },
    body: { title: "Your analysis", q: "What changes between the two shapes, and why. Start with a bold run-in.", ex: "body" },
    src: { title: "Source line", q: "Where your lineups come from.", ex: "src" },
  },
}
export { plain }
