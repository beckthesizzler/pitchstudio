import { usePage } from "../ctx"
import { Blk } from "../blocks"
import { blankDoc, plain, type Doc } from "../model"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES } from "../tokens"
import { AddPill, DragPill, Foot, Kick, pillRow, pillsOf, type Pill } from "./idea"
import type { TplDef } from "./types"

/* Matrix (images 30 and 31): two things that pull against each other, four boxes, and where things sit.
   Player pills: the boxes are colours, and you drag players into them. Bullets: the boxes are lists, and one is lit up.
   Both modes use the same words (four names, two axes, one takeaway), so switching keeps what you wrote. */

const W = 1200
const Y0 = 340
const PQ = [{ n: 1, l: 170, t: Y0, top: true }, { n: 2, l: 652, t: Y0, top: true }, { n: 3, l: 170, t: Y0 + 422, top: false }, { n: 4, l: 652, t: Y0 + 422, top: false }]
const BQ = [{ n: 1, l: 60, t: 336, h: 360 }, { n: 2, l: 626, t: 336, h: 360 }, { n: 3, l: 60, t: 736, h: 330 }, { n: 4, l: 626, t: 736, h: 330 }]

function Quad({ q, pills }: { q: typeof PQ[number]; pills: Pill[] }) {
  const P = usePage()
  const mine = pills.filter(p => p.q === q.n)
  const showPh = !mine.length && (P.edit || plain(P.doc.f[`q${q.n}ph`]))
  return (
    <Blk id={`q${q.n}`} label={plain(P.doc.f[`q${q.n}`]) || `Box ${q.n}`} className={`mx-q q${q.n}`} style={{ left: q.l, top: q.t }}>
      <div className="box" data-pillbox>
        {mine.map(p => (
          <DragPill key={p.id} rows="pills" p={p} className="mx-pill" minY={q.top ? 6 : 36} maxY={q.top ? 64 : 94}>
            <span className="pl"><i /><T k={`pl_${p.id}`} as="span" single glue={false} q="Player" /></span>
            {(plain(P.doc.f[`pn_${p.id}`]) || (P.edit && P.sel === `pill-${p.id}`)) && <T k={`pn_${p.id}`} className="nt" single glue={false} q="A note (optional)" optional />}
          </DragPill>
        ))}
        {showPh && <div className="ph" style={{ top: q.top ? "38%" : "66%" }}><T k={`q${q.n}ph`} as="span" single glue={false} q="Your pick?" optional /></div>}
        <div className={`txt ${q.top ? "up" : "dn"}`}>
          <T k={`q${q.n}`} className="qt" fit={27} q="Name this box" />
          <T k={`q${q.n}s`} className="qs" q="What it means for him" />
        </div>
        {P.edit && <AddPill rows="pills" q={q.n} x={50} y={q.top ? 30 : 70} className="mx-add" />}
      </div>
    </Blk>
  )
}

function PillsView() {
  const P = usePage()
  const pills = pillsOf(P.doc, "pills")
  return (
    <div className="mx mx-p">
      <Kick />
      <Blk id="head" label="Headline" className="mx-head">
        <T k="head" className="h" fit={128} q="THE NAME OF YOUR MATRIX" />
        <T k="sub" className="s" q="One line on how to read it" />
      </Blk>
      <Blk id="axes" label="The two axes" className="mx-axes">
        <svg width={W} height={1300} style={{ position: "absolute", left: 0, top: 0 }}>
          <g stroke="var(--head)" strokeWidth={5} fill="var(--head)">
            <line x1={135} y1={Y0 + 842} x2={135} y2={Y0 + 20} /><polygon points={`135,${Y0 - 4} 122,${Y0 + 22} 148,${Y0 + 22}`} stroke="none" />
            <line x1={135} y1={Y0 + 842} x2={1090} y2={Y0 + 842} /><polygon points={`1112,${Y0 + 842} 1086,${Y0 + 829} 1086,${Y0 + 855}`} stroke="none" />
          </g>
        </svg>
        <div className="ay"><T k="ay" as="span" single glue={false} className="b" q="UP AXIS" /><T k="ayS" as="span" single glue={false} className="s" q="what it measures" /></div>
        <div className="ax"><T k="ax" as="span" single glue={false} className="b" q="ACROSS AXIS" /><T k="axS" as="span" single glue={false} className="s" q="what it measures" /></div>
      </Blk>
      {PQ.map(q => <Quad key={q.n} q={q} pills={pills} />)}
      <Blk id="take" label="Takeaway" className="mx-take">
        <T k="take" className="tk" q="What the grid tells you, in two or three sentences" />
        <div className="rule" />
        <div className="pr"><T k="proofL" as="span" className="pl" single glue={false} q="PROVED WHERE, WHEN" optional /> <T k="proof" as="span" className="px" q="The match or moment that proves it (optional)" optional /></div>
      </Blk>
      <Foot />
    </div>
  )
}

function BQuad({ q }: { q: typeof BQ[number] }) {
  const P = usePage()
  const hot = Number(P.doc.n.hot) === q.n
  const bullets = [1, 2, 3, 4].filter(i => P.edit || plain(P.doc.f[`q${q.n}b${i}`]))
  const showW = P.edit || plain(P.doc.f[`q${q.n}w`])
  return (
    <Blk id={`q${q.n}`} label={plain(P.doc.f[`q${q.n}`]) || `Box ${q.n}`} className={`mx-b q${q.n}${hot ? " hot" : ""}`} style={{ left: q.l, top: q.t, height: q.h }}>
      <T k={`q${q.n}`} className="qt" fit={44} q="NAME THIS BOX" />
      <ul>{bullets.map(i => <li key={i}><i /><T k={`q${q.n}b${i}`} className="bt" q="A point about this box" optional={i > 2} /></li>)}</ul>
      {showW && <div className="wh"><T k={`q${q.n}wl`} className="wl" single glue={false} q="WHERE IT SHOWS (optional)" optional /><T k={`q${q.n}w`} className="wt" q="A real match or number that shows it (optional)" optional /></div>}
      {P.edit && <button className="ip-add mx-hot" onPointerDown={e => e.stopPropagation()} onClick={() => P.set(d => { d.n.hot = hot ? 0 : q.n })}>{hot ? "Not lit up" : "Light up"}</button>}
    </Blk>
  )
}

function BulletsView() {
  return (
    <div className="mx mx-b-page">
      <Kick />
      <Blk id="head" label="Headline" className="mx-head">
        <T k="head" className="h" fit={128} q="THE NAME OF YOUR MATRIX" />
        <T k="sub" className="s" q="One line on how to read it" />
      </Blk>
      <Blk id="axes" label="The two axes" className="mx-axes">
        <svg width={W} height={1340} style={{ position: "absolute", left: 0, top: 0 }}>
          <g stroke="var(--head)" strokeWidth={5} fill="var(--head)">
            <line x1={600} y1={1160} x2={600} y2={352} /><polygon points="600,326 587,356 613,356" stroke="none" />
            <line x1={60} y1={700} x2={1056} y2={700} /><polygon points="1084,700 1054,687 1054,713" stroke="none" />
          </g>
        </svg>
        <T k="ay" className="ay" single glue={false} q="UP AXIS" />
        <T k="ax" className="ax" single glue={false} q="ACROSS AXIS" />
        <span className="e" style={{ left: 640, top: 310 }}>high</span><span className="e" style={{ left: 640, top: 1140 }}>low</span>
        <span className="e" style={{ left: 60, top: 712 }}>low</span><span className="e" style={{ right: 30, top: 670 }}>high</span>
      </Blk>
      {BQ.map(q => <BQuad key={q.n} q={q} />)}
      <Blk id="take" label="Takeaway" className="mx-btake"><T k="take" className="tk" q="The one line the grid proves" /></Blk>
      <Foot />
    </div>
  )
}

function View() {
  const P = usePage()
  return P.doc.mode === "bullets" ? <BulletsView /> : <PillsView />
}

export const MATRIX_CSS = `
.mx { position: relative; width: ${W}px; background: var(--bg); color: var(--ink); overflow: hidden; }
.mx-p { height: 1580px; }
.mx-b-page { height: 1340px; }
.mx-head { position: absolute; left: 100px; width: 1000px; top: 78px; text-align: center; }
.mx-head .h { font-family: ${COND}; font-weight: 800; line-height: 1.02; color: var(--head); text-transform: uppercase; }
.mx-head .s { font: 400 26px/1.35 ${INTER}; color: var(--mut); margin: 10px auto 0; max-width: 940px; text-wrap: balance; }
.mx-axes { position: absolute; left: 0; top: 0; width: ${W}px; height: 0; }
.mx-axes > * { position: absolute; }
.mx-axes svg { overflow: visible; pointer-events: none; }
/* player pills */
.mx-p .ay { left: 40px; top: ${Y0}px; height: 822px; display: flex; align-items: center; justify-content: center; gap: 14px; writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; }
.mx-p .ay .b, .mx-p .ax .b { font: 800 44px/1 ${COND}; color: var(--ink); text-transform: uppercase; }
.mx-p .ay .s, .mx-p .ax .s { font: 400 24px/1 ${INTER}; color: var(--mut); }
.mx-p .ay .s:before, .mx-p .ax .s:before { content: "· "; }
.mx-p .ax { left: 300px; width: 600px; top: ${Y0 + 866}px; display: flex; align-items: baseline; justify-content: center; gap: 12px; }
.mx-q { position: absolute; }
.mx-q .box { position: relative; width: 458px; height: 398px; border-radius: 8px; background: var(--qbg); color: var(--qink); }
.mx-q.q1 { --qbg: var(--q1); --qink: var(--q1i); } .mx-q.q2 { --qbg: var(--q2); --qink: var(--q2i); }
.mx-q.q3 { --qbg: var(--q3); --qink: var(--q3i); } .mx-q.q4 { --qbg: var(--q4); --qink: var(--q4i); }
.mx-q .txt { position: absolute; left: 18px; right: 18px; text-align: center; }
.mx-q .txt.up { bottom: 26px; } .mx-q .txt.dn { top: 26px; }
.mx-q .qt { font: 700 27px/1.25 ${INTER}; }
.mx-q .qs { font: 400 22px/1.3 ${INTER}; margin-top: 8px; text-wrap: balance; }
.mx-q .qs.rd-t { --q: color-mix(in srgb, var(--qink) 55%, transparent); }
.mx-q .qt.rd-t.is-empty:before, .mx-q .qs.rd-t.is-empty:before { color: color-mix(in srgb, var(--qink) 55%, transparent); }
.mx-pill .pl { display: inline-flex; align-items: center; gap: 9px; background: #fff; color: #141414; border-radius: 99px; padding: 8px 18px 8px 13px; box-shadow: 0 2px 7px rgba(0,0,0,0.18); font: 700 19px/1.2 ${INTER}; white-space: nowrap; }
.mx-pill .pl i { width: 14px; height: 14px; border-radius: 50%; background: var(--pd); flex: none; }
.mx-pill .pl .rd-t.is-empty:before { color: #9a968c; }
.mx-pill .nt { position: absolute; left: 50%; top: calc(100% + 7px); transform: translateX(-50%); font: 500 14px/1.2 ${INTER}; color: var(--qink); white-space: nowrap; text-align: center; }
.mx-q .ph { position: absolute; left: 50%; transform: translate(-50%, -50%); border: 2px dashed color-mix(in srgb, var(--qink) 45%, transparent); border-radius: 99px; padding: 6px 20px; font: 600 19px ${INTER}; color: color-mix(in srgb, var(--qink) 60%, transparent); white-space: nowrap; }
.mx-add { right: 12px; top: 12px; }
.mx-q.q3 .mx-add, .mx-q.q4 .mx-add { top: auto; bottom: 12px; }
.mx-take { position: absolute; left: 96px; top: ${Y0 + 972}px; width: 1008px; box-sizing: border-box; background: var(--card); border-radius: 16px; padding: 28px 30px 24px; text-align: center; }
.mx-take .tk { font: 600 24px/1.5 ${INTER}; color: var(--ink); text-wrap: balance; }
.mx-take .rule { border-top: 1.5px dotted color-mix(in srgb, var(--ink) 30%, transparent); margin: 16px 0 14px; }
.mx-take .pr { font: 400 15.5px/1.5 ${INTER}; color: var(--mut); text-wrap: balance; padding: 0 20px; }
.mx-take .pl { font: 700 11px ${MONO}; letter-spacing: 1.4px; color: var(--acc); text-transform: uppercase; margin-right: 6px; }
/* bullets */
.mx-b-page .mx-head .s { color: var(--ink); font-size: 25px; }
.mx-b-page .ay { left: 500px; width: 200px; top: 250px; height: 56px; display: flex; align-items: flex-end; justify-content: center; text-align: center; font: 700 24px/1.12 ${INTER}; color: var(--head); text-wrap: balance; }
.mx-b-page .ax { right: 30px; width: 200px; top: 716px; text-align: right; font: 700 24px/1.05 ${INTER}; color: var(--head); text-wrap: balance; }
.mx-axes .e { font: 400 21px/1 ${INTER}; color: var(--ink); }
.mx-b { position: absolute; width: 528px; box-sizing: border-box; padding: 32px 22px 0 24px; border-radius: 16px; }
.mx-b.hot { background: var(--hot); }
.mx-b .qt { font: 800 44px/1 ${COND}; color: var(--head); text-transform: uppercase; width: 420px; }
.mx-b ul { list-style: none; margin: 20px 0 0; padding: 0 0 0 4px; }
.mx-b li { display: flex; gap: 14px; align-items: baseline; margin-bottom: 7px; }
.mx-b li i { width: 7px; height: 7px; border-radius: 50%; background: var(--ink); flex: none; transform: translateY(-4px); }
.mx-b .bt { font: 400 20px/1.5 ${INTER}; color: var(--ink); text-wrap: pretty; }
.mx-b .wh { margin-top: 14px; }
.mx-b .wl { font: 700 11px ${MONO}; letter-spacing: 1.8px; color: var(--acc); text-transform: uppercase; }
.mx-b .wt { font: 400 16px/1.45 ${INTER}; color: var(--ink); margin-top: 4px; text-wrap: pretty; }
.mx-hot { right: 14px; top: 10px; }
.mx-btake { position: absolute; left: 60px; width: 1080px; top: 1186px; text-align: center; }
.mx-btake .tk { font: 500 30px/1.35 ${INTER}; color: var(--ink); text-wrap: balance; }
.mx-btake .tk em { font-weight: 700; }
`

const P1 = (id: string, x: number, y: number, q: number) => pillRow(id, x, y, q)

function example(mode: string): Doc {
  const d = blankDoc("matrix")
  d.mode = mode === "bullets" ? "bullets" : "pills"
  if (d.mode === "pills") {
    Object.assign(d.f, {
      series: "FRAMEWORKS Nº 01", tagline: "GROUPING · CENTRE-BACKS",
      head: "THE CENTRE-BACK MATRIX", sub: "Every centre-back sits somewhere. Where he sits tells you what he needs.",
      ay: "DEFENDING", ayS: "without the ball", ax: "BUILDING", axS: "with the ball",
      q1: "Defends, can't build", q1s: "Pair him with a passer.",
      q2: "Defends and builds", q2s: "Build the back line around him.",
      q3: "Neither yet", q3s: "Cover, not a starter.", q3ph: "Your pick?",
      q4: "Builds, can't defend", q4s: "Protect him with a high line, a sweeper-keeper and a screen.",
      take: "A defend-first centre-back needs a passer beside him. A build-first one needs a system around him. <em>The top-right needs neither.</em>",
      proofL: "PROVED v CITY, 8 DEC",
      proof: "Eric García struggled physically with Haaland. With Joan García sweeping behind him and Rodri screening in front, City still managed just 0.39 xG from open play.",
      src: "My read. Placements are opinion: tell me where yours sit. City numbers: SI, FotMob.",
    })
    d.rows.pills = [P1("a1", 41, 20, 1), P1("a2", 67.7, 45, 1), P1("b1", 67, 14.5, 2), P1("b2", 42.6, 35, 2), P1("b3", 71, 55.5, 2), P1("d1", 60.5, 38, 4), P1("d2", 30, 63, 4)]
    Object.assign(d.f, { pl_a1: "Araujo", pl_a2: "Konaté", pl_b1: "Bastoni", pl_b2: "Acheampong", pl_b3: "Cubarsí", pl_d1: "Eric García", pn_d1: "v Haaland, 8 Dec ↓", pl_d2: "Christensen" })
  } else {
    Object.assign(d.f, {
      series: "FRAMEWORKS Nº 04", tagline: "TEAM ANALYSIS · DEFENDING",
      head: "PRESS HIGH, DEFEND HIGH", sub: "Press the ball. Hold the line. Squeeze the space in between.",
      ay: "pressure on the ball", ax: "height of the back line",
      q1: "HIGH PRESS / LOW LINE", q1b1: "Forwards jump, the back line drops", q1b2: "A gap opens between midfield and defence", q1b3: "Their 10 turns in that gap", q1b4: "Looks brave, defends stretched",
      q2: "HIGH PRESS / HIGH LINE", q2b1: "A 30-metre block from the 9 to the back line", q2b2: "The offside trap works because the passer has no time", q2b3: "Needs a sweeper-keeper behind it", q2b4: "One missed press and it is a through ball",
      q2wl: "WHERE FLICK'S BARÇA LIVE", q2w: "City managed 0.39 xG from open play at Camp Nou on 8 Dec. Barça usually allow 0.94.",
      q3: "NO PRESS / LOW LINE", q3b1: "A compact low block", q3b2: "Concede territory, protect the box", q3b3: "Score in transition or not at all", q3b4: "Safe, rarely dominant",
      q3wl: "WHERE IT WORKED", q3w: "Mourinho at Camp Nou, 25 Oct: 37.8% of the ball, a back five at times, and a 2–1 win.",
      q4: "NO PRESS / HIGH LINE", q4b1: "The passer has time to pick the run", q4b2: "Every ball in behind is a race", q4b3: "The offside trap becomes a gamble", q4b4: "The most dangerous place to be",
      q4wl: "WHERE BARÇA BROKE", q4w: "The Clásico: 45.4% of Madrid’s attacking touches came down Barça’s right. Both goals came from balls into the channels.",
      take: "A high line doesn't survive on courage. <em>It survives on pressure on the ball.</em>",
      src: "Sources: SI (8 Dec), The Analyst and Flashscore (25 Oct).",
    })
    d.n.hot = 2
  }
  d.meta.example = true
  return d
}

export const matrix: TplDef = {
  id: "matrix", door: "idea", name: "Matrix", mins: "~10 min",
  modes: [{ id: "pills", name: "Player pills" }, { id: "bullets", name: "Bullets" }],
  palettes: mode => (mode === "bullets" ? PALETTES.matrixB : PALETTES.matrixP),
  width: () => W,
  View,
  example,
  exampleOf: "The centre-back matrix, and Press high, defend high",
  fit: ["head", "q1", "q2", "q3", "q4"],
  source: "src",
  guide: {
    head: { title: "Headline", q: "The name of your matrix. It stays on one line.", ex: "head" },
    axes: { title: "The two axes", q: "What goes up, and what goes across. Name each one.", ex: "ay" },
    q1: { title: "Top left", q: "Name this box, then say what it means.", ex: "q1" },
    q2: { title: "Top right", q: "Name this box, then say what it means.", ex: "q2" },
    q3: { title: "Bottom left", q: "Name this box, then say what it means.", ex: "q3" },
    q4: { title: "Bottom right", q: "Name this box, then say what it means.", ex: "q4" },
    pills: { title: "Players", q: "Click a name to select it, drag it to where it sits, click again to type.", ex: "pl_a1" },
    take: { title: "Takeaway", q: "What the grid tells you, then the match that proves it.", ex: "take" },
    foot: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
  },
}
