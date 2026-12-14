import { usePage } from "../ctx"
import { Blk } from "../blocks"
import { blankDoc, plain, type Doc } from "../model"
import { T } from "../text"
import { INTER, MONO, PALETTES, SERIF } from "../tokens"
import { AddPill, DragPill, Foot, Kick, pillRow, pillsOf } from "./idea"
import type { TplDef } from "./types"

/* Venn (image 33): three jobs, and who does which. Where the circles overlap says how many of the jobs a player does.
   The names are pills you drag to where they belong. Under it sits MY TAKE: the one line that is yours. */

const W = 1200, H = 1450
const BOX_TOP = 240, BOX_H = 900
const KIND = ["#c9e8ff", "#fff1a6", "#ebccc7", "#d8f34a", "#fddcbc", "#dcd5ff", "#ffcfe0", "#cdeed2"]

function View() {
  const P = usePage()
  const pills = pillsOf(P.doc, "pills")
  const showHint = P.edit
  return (
    <div className="vn">
      <Kick />
      <Blk id="head" label="Headline" className="vn-head">
        <T k="head" className="h" fit={72} q="THE NAME OF YOUR DIAGRAM" />
        <T k="sub" className="s" q="One line on how to read the three circles" />
      </Blk>
      <Blk id="venn" label="The three circles" className="vn-box">
        <div className="bx" data-pillbox style={{ height: BOX_H }}>
          <svg width={W} height={BOX_H} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
            <circle cx={470} cy={360} r={250} fill="var(--c1)" />
            <circle cx={730} cy={360} r={250} fill="var(--c2)" />
            <circle cx={600} cy={585} r={250} fill="var(--c3)" />
          </svg>
          <div className="ct c1"><T k="c1" className="n" single glue={false} q="FIRST JOB" /><T k="c1s" className="s" single glue={false} q="what it covers" /></div>
          <div className="ct c2"><T k="c2" className="n" single glue={false} q="SECOND JOB" /><T k="c2s" className="s" single glue={false} q="what it covers" /></div>
          <div className="ct c3"><T k="c3" className="n" single glue={false} q="THIRD JOB" /><T k="c3s" className="s" single glue={false} q="what it covers" /></div>
          <T k="v1" className="only" style={{ left: 250, top: 296, width: 170 }} q="Only this job: what goes wrong" />
          <T k="v2" className="only" style={{ left: 780, top: 296, width: 170 }} q="Only this job: what goes wrong" />
          <T k="v3" className="only" style={{ left: 515, top: 726, width: 170 }} q="Only this job: what goes wrong" />
          <T k="r12" className="rg" style={{ left: 450, top: 160, width: 300 }} single glue={false} q="BOTH 1 AND 2" />
          <T k="r123" className="rg" style={{ left: 450, top: 380, width: 300 }} single glue={false} q="ALL THREE" />
          <T k="r13" className="rg" style={{ left: 312, top: 494, width: 300 }} single glue={false} q="BOTH 1 AND 3" />
          <T k="r23" className="rg" style={{ left: 588, top: 494, width: 300 }} single glue={false} q="BOTH 2 AND 3" />
          {pills.map(p => (
            <DragPill key={p.id} rows="pills" p={p} className="vn-pill" colours minY={6} maxY={94}>
              <span className="pl" style={{ background: KIND[p.c % KIND.length] }}>
                <T k={`pl_${p.id}`} as="span" className="nm" single glue={false} q="Player" />
                {(plain(P.doc.f[`pn_${p.id}`]) || (P.edit && P.sel === `pill-${p.id}`)) && <T k={`pn_${p.id}`} as="span" className="nt" single glue={false} q="note" optional />}
              </span>
            </DragPill>
          ))}
          <AddPill rows="pills" x={50} y={50} className="vn-add" max={14} />
        </div>
      </Blk>
      <Blk id="take" label="My take" className="vn-take">
        <div className="hd"><span className="l">MY TAKE</span>{showHint && <span className="r">WRITE YOUR OWN HERE</span>}</div>
        <T k="take" className="tx" q="Your read on what the diagram shows: two or three sentences" />
      </Blk>
      <Foot />
    </div>
  )
}

export const VENN_CSS = `
.vn { position: relative; width: ${W}px; height: ${H}px; background: var(--bg); color: var(--ink); overflow: hidden; }
.vn-head { position: absolute; left: 62px; width: 1080px; top: 74px; }
.vn-head .h { font: 500 72px/1.1 ${INTER}; letter-spacing: -2px; color: var(--ink); }
.vn-head .s { font: 400 22px/1.4 ${INTER}; color: var(--mut); margin-top: 10px; max-width: 900px; text-wrap: balance; }
.vn-box { position: absolute; left: 0; top: ${BOX_TOP}px; width: ${W}px; }
.vn-box .bx { position: relative; width: ${W}px; }
.vn .ct { position: absolute; display: flex; flex-direction: column; gap: 4px; }
.vn .ct .n { font: 700 40px/1.05 ${INTER}; letter-spacing: -0.5px; }
.vn .ct .s { font: 400 16px/1.3 ${INTER}; color: var(--mut); }
.vn .ct.c1 { left: 90px; top: 62px; } .vn .ct.c1 .n { color: var(--t1); }
.vn .ct.c2 { right: 90px; top: 62px; text-align: right; } .vn .ct.c2 .n { color: var(--t2); }
.vn .ct.c3 { left: 0; right: 0; top: 846px; flex-direction: row; justify-content: center; align-items: baseline; gap: 14px; } .vn .ct.c3 .n { color: var(--t3); }
.vn .only { position: absolute; text-align: center; font: italic 400 17.5px/1.35 ${SERIF}; color: var(--mut); text-wrap: balance; }
.vn .rg { position: absolute; text-align: center; font: 700 13px ${MONO}; letter-spacing: 2.2px; color: var(--ink); text-transform: uppercase; }
.vn-pill .pl { display: inline-flex; align-items: baseline; gap: 8px; border: 2px solid var(--pb); border-radius: 99px; padding: 6px 17px 7px; color: #14161a; white-space: nowrap; }
.vn-pill .pl .nm { font: 700 19px/1.2 ${INTER}; }
.vn-pill .pl .nt { font: 500 13px/1 ${INTER}; color: #6b675f; }
.vn-pill .pl .rd-t.is-empty:before { color: #8a867c; }
.vn-add { left: 24px; bottom: 24px; }
.vn-take { position: absolute; left: 60px; top: 1160px; width: 1080px; box-sizing: border-box; background: var(--card); border: 2px solid var(--pb); border-radius: 18px; padding: 24px 30px 18px; }
.vn-take .hd { display: flex; justify-content: space-between; font: 700 13px ${MONO}; letter-spacing: 2.2px; margin-bottom: 4px; }
.vn-take .hd .l { color: var(--acc); }
.vn-take .hd .r { font-weight: 400; font-size: 11px; color: var(--mut); }
.vn-take .tx { min-height: 135px; font: 400 23px/45px ${INTER}; color: var(--ink); background: repeating-linear-gradient(transparent 0 44px, color-mix(in srgb, var(--ink) 16%, transparent) 44px 45px); text-wrap: pretty; }
`

const P1 = (id: string, x: number, y: number, c: number, dim = 0) => pillRow(id, x, y, 0, c, dim)

function example(): Doc {
  const d = blankDoc("venn")
  Object.assign(d.f, {
    series: "FRAMEWORKS Nº 03", tagline: "GROUPING · MIDFIELDERS",
    head: "The complete midfielder", sub: "Three jobs. Most midfielders do one or two. The best do all three.",
    c1: "Control", c1s: "tempo · press resistance", c2: "Progression", c2s: "line-breaking pass · the carry", c3: "Defence", c3s: "counter-press · screening · duels",
    v1: "Keeps it, but can't break lines.", v2: "Breaks lines, but gives it away.", v3: "Wins it back, then gives it away.",
    r12: "THE CONDUCTOR", r123: "COMPLETE", r13: "THE SCREEN", r23: "THE ENGINE",
    take: "<b>Barça’s bet:</b> Rodri in the middle frees a Conductor beside him. With Pedri injured, Olmo, a 10, took the job against City and set up the winner.",
    src: "My read. Who else lives in the middle? Olmo and Fermín started v City (SI, 8 Dec).",
    pl_a: "Vitinha", pl_b: "Olmo", pn_b: "v City", pl_c: "Pedri", pn_c: "injured", pl_d: "Rodri", pl_e: "Zubimendi", pl_f: "Bernal", pl_g: "Gavi", pl_h: "Fermín", pn_h: "v City",
  })
  d.rows.pills = [P1("a", 50, 24, 0), P1("b", 50, 29.4, 1), P1("c", 50, 34.6, 2, 1), P1("d", 50, 49.2, 3), P1("e", 37.7, 61.4, 4), P1("f", 42.5, 67.4, 5), P1("g", 62.3, 61.4, 6), P1("h", 57.5, 67.4, 7)]
  d.meta.example = true
  return d
}

export const venn: TplDef = {
  id: "venn", door: "idea", name: "Venn", mins: "~5 min",
  palettes: () => PALETTES.venn,
  width: () => W,
  View,
  example: () => example(),
  exampleOf: "The complete midfielder",
  fit: ["head"],
  source: "src",
  guide: {
    head: { title: "Headline", q: "The name of your diagram. It stays on one line.", ex: "head" },
    venn: { title: "The three circles", q: "Name each job. Say what goes wrong with only that one. Name each overlap, then drag a player to where he belongs.", ex: "r123" },
    pills: { title: "Players", q: "Click a name to select it, drag it to where it belongs, click again to type. Colour and Fade are in the bar above it.", ex: "pl_d" },
    take: { title: "My take", q: "The one line that is yours: what the diagram says about the players you named.", ex: "take" },
    foot: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
  },
}
