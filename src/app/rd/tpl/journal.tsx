import { usePage } from "../ctx"
import { Blk, Face, PicSpot, Sign, Stamp } from "../blocks"
import { blankDoc, newId, type Arrow, type Doc, type Dot, type Pt } from "../model"
import { Pitch } from "../pitch"
import { T } from "../text"
import { COND, HAND, INTER, MONO, PALETTES } from "../tokens"
import { formation, pickXI } from "../team"
import type { TplDef } from "./types"

/* Matchday Journal (image 16): one cream notebook page in handwriting, made in about 10 minutes. The lineup in your
   own hand, the notes by minute, a sticky note for the point of difference, a small trap diagram and a NEXT TIME note.
   Every part is yours to change: the club badge, how each player is written, every note. */

const W = 800, H = 1000
const ROWX: Record<number, number[]> = { 1: [210], 2: [160, 262], 3: [100, 210, 320], 4: [90, 170, 250, 330], 5: [80, 145, 210, 275, 340] }

/** Where each lineup name sits, top row (the attack) first, from the formation's lines */
function lineupSpots(form: string): Pt[] {
  const lines = form.split("-").map(Number).filter(n => n > 0 && n <= 5).reverse()
  const rows = [...lines, 1]
  const top = 244, bottom = 438, step = (bottom - top) / Math.max(1, rows.length - 1)
  return rows.flatMap((n, r) => (ROWX[n] ?? ROWX[3]).map(x => [x, top + r * step] as Pt))
}

const mark = (d: Dot, p: Pt) => {
  if (d.t === "x") return <g stroke="#1b1b1f" strokeWidth={2} strokeLinecap="round"><line x1={p[0] - 5} y1={p[1] - 5} x2={p[0] + 5} y2={p[1] + 5} /><line x1={p[0] + 5} y1={p[1] - 5} x2={p[0] - 5} y2={p[1] + 5} />{d.name && <text x={p[0] + 10} y={p[1] + 18} fontFamily={HAND} fontSize={18} fill="#1b1b1f" stroke="none">{d.name}</text>}</g>
  if (d.t === "hole") return <circle cx={p[0]} cy={p[1]} r={16} fill="none" stroke="var(--acc2)" strokeWidth={1.6} strokeDasharray="3 3" />
  const above = d.lab === "above"
  return <g><circle cx={p[0]} cy={p[1]} r={6} fill="none" stroke="var(--acc)" strokeWidth={2.2} />{d.name && <text x={p[0] + (above ? 0 : 0)} y={above ? p[1] - 12 : p[1] + 26} textAnchor="middle" fontFamily={HAND} fontSize={18} fill="var(--acc)">{d.name}</text>}</g>
}
const handArrow = (a: Arrow) => ({ color: a.col === "ink" ? "#1b1b1f" : "var(--acc)", width: 2, dash: a.kind === "ball" ? undefined : "5 4", head: true })

function Diagram({ k, w, h }: { k: string; w: number; h: number }) {
  return <Pitch k={k} w={w} h={h} look={{ turf: "transparent", stripes: 0, marks: false, radius: 0 }} dot={mark} arrow={handArrow} addType="o" maxDots={24} hint={false}
    tag={(t, p) => <text x={p[0]} y={p[1]} fontFamily={HAND} fontWeight={700} fontSize={20} fill={t.kind === "ink" ? "#1b1b1f" : "var(--acc)"}>{t.text}</text>} />
}

function View() {
  const P = usePage()
  const d = P.doc
  const spots = lineupSpots(d.f.form || "4-2-3-1")
  const hl = (d.rows.hl ?? []).map(r => Number(r.i))
  return (
    <div className="mj" style={{ height: H }}>
      <svg className="mj-frame" width={W} height={H}><rect x={60} y={160} width={725} height={808} fill="none" /><circle cx={350} cy={560} r={92} fill="none" /></svg>
      <Blk id="ticket" label="Ticket" className="mj-ticket">
        <div className="main">
          <T k="comp" className="comp" single q="COMPETITION · ROUND" />
          <T k="score" className="score" fit={36} q="HOME 0-0 AWAY" />
          <T k="date" className="date" single q="DAY DATE · GROUND" />
        </div>
        <div className="stub"><span>JOURNAL</span><T k="jno" className="no" single q="Nº 1" /></div>
        <i className="tape" />
      </Blk>
      <Stamp size={100} className="mj-stamp" />
      <Blk id="lineup" label="Lineup" className="mj-lineup">
        <div className="lab">LINEUP · <T k="form" as="span" single q="4-3-3" /></div>
        <PicSpot k="crest" w={44} h={44} round label="Badge" className="mj-crest" />
        {spots.map((p, i) => { const crowded = spots.filter(q => Math.abs(q[1] - p[1]) < 2).length >= 4; const len = (d.f[`l${i}`] ?? "").length; const fs = crowded && len > 9 ? (len > 12 ? 15 : 17) : 21; return (
          <div key={i} className={`nm${hl.includes(i) ? " hl" : ""}`} style={{ left: p[0] - 110, top: p[1] - 215 }}
            onDragOver={e => { if (P.edit && e.dataTransfer.types.includes("text/rd-man")) e.preventDefault() }}
            onDrop={e => { const raw = e.dataTransfer.getData("text/rd-man"); if (!raw) return; e.preventDefault(); const m = JSON.parse(raw); P.set(x => { x.f[`l${i}`] = m.name; x.f[`ln${i}`] = m.num ?? "" }) }}
            onDoubleClick={() => P.edit && P.set(x => { const list = (x.rows.hl ?? []).map(r => Number(r.i)); x.rows.hl = (list.includes(i) ? list.filter(v => v !== i) : [...list, i]).map(v => ({ i: v })) })}>
            <T k={`ln${i}`} className="n" single q="#" glue={false} />
            <T k={`l${i}`} className="w" single q="Name" glue={false} style={{ fontSize: fs }} />
          </div>
        ) })}
      </Blk>
      <Blk id="trap" label="The trap" className="mj-trap">
        <T k="trapL" className="lab" single q="THE TRAP · o US · x THEM" />
        <Diagram k="trap" w={350} h={210} />
      </Blk>
      <Blk id="notes" label="Notes" className="mj-notes">
        {[1, 2, 3].map(i => <div key={i} className={`row r${i}`}><T k={`m${i}`} className="min" single q="0'" glue={false} /><T k={`n${i}`} className="tx" q={["What happened, and why it mattered?", "What changed?", "What came next?"][i - 1]} /></div>)}
      </Blk>
      <Blk id="pod" label="Point of difference" className="mj-sticky">
        <i className="tape2" />
        <div className="lab">POINT OF DIFFERENCE</div>
        <T k="podN" className="nm" single q="Who?" />
        <T k="podT" className="tx" q="What he did that nobody else did" />
      </Blk>
      <Blk id="photo" label="Photo" className="mj-photo"><Face k="face" name={(d.f.podN || "").replace(/\.$/, "")} w={128} h={186} /></Blk>
      <Blk id="moment" label="The moment" className="mj-moment">
        <div className="row"><T k="m4" className="min" single q="0'" glue={false} /><T k="n4L" className="lab" single q="THE MOMENT IN THREE WORDS" /></div>
        <div className="dg"><Diagram k="moment" w={320} h={205} /></div>
        <T k="n4" className="tx" q="Draw it on the left, say it here" />
      </Blk>
      <Blk id="next" label="Next time" className="mj-next"><div className="lab">NEXT TIME</div><T k="next" className="tx" q="What to keep, and what to add" /></Blk>
      <Sign style={{ position: "absolute", right: 30, bottom: 26 }} />
    </div>
  )
}

export const JOURNAL_CSS = `
.mj { position: relative; width: ${W}px; background-color: var(--bg); background-image: linear-gradient(rgba(130,140,160,0.13) 1px, transparent 1px), linear-gradient(90deg, rgba(130,140,160,0.13) 1px, transparent 1px); background-size: 20px 20px; color: var(--ink); font-family: ${HAND}; --hand: var(--acc); }
.mj .rd-blk { position: absolute; }
.mj-frame { position: absolute; left: 0; top: 0; pointer-events: none; }
.mj-frame rect, .mj-frame circle { stroke: rgba(200,140,160,0.45); stroke-width: 1.2; }
.mj .rd-t em { color: inherit; background: linear-gradient(transparent 12%, rgba(245,205,95,0.75) 12%, rgba(245,205,95,0.75) 88%, transparent 88%); padding: 0 2px; }
.mj .rd-t b { font-weight: inherit; background: linear-gradient(transparent 10%, rgba(140,140,140,0.35) 10%, rgba(140,140,140,0.35) 90%, transparent 90%); padding: 0 2px; }
.mj-ticket { left: 36px; top: 30px; width: 520px; height: 132px; display: flex; transform: rotate(-1.6deg); filter: drop-shadow(0 4px 8px rgba(0,0,0,0.16)); }
.mj-ticket .main { flex: 1; background: var(--acc); border-radius: 10px 0 0 10px; padding: 16px 20px 0; color: #fff; min-width: 0; }
.mj-ticket .comp { font: 500 11px ${MONO}; letter-spacing: 2px; color: #f5cf74; }
.mj-ticket .score { margin-top: 8px; font-family: ${COND}; font-weight: 800; line-height: 1.05; color: #fff; text-transform: uppercase; --q: rgba(255,255,255,0.55); }
.mj-ticket .date { margin-top: 7px; font: 500 11px ${MONO}; letter-spacing: 2px; color: #f0a3bf; --q: rgba(255,255,255,0.5); }
.mj-ticket .stub { width: 96px; background: #f5cf74; border-radius: 0 10px 10px 0; border-left: 2px dashed rgba(165,0,68,0.35); padding: 34px 0 0 18px; box-sizing: border-box; }
.mj-ticket .stub span { font: 500 9px ${MONO}; letter-spacing: 1.6px; color: #5a4a24; }
.mj-ticket .stub .no { font: 800 38px/1 ${COND}; color: var(--acc); margin-top: 2px; }
.mj-ticket .tape { position: absolute; right: -14px; top: -20px; width: 86px; height: 26px; background: repeating-linear-gradient(90deg, rgba(220,235,120,0.75) 0 6px, rgba(235,245,150,0.75) 6px 12px); transform: rotate(28deg); }
.mj-stamp { position: absolute; left: 668px; top: 38px; }
.mj-lineup { left: 70px; top: 188px; width: 340px; height: 270px; }
.mj .lab { font: 500 13px ${MONO}; letter-spacing: 2.4px; color: var(--acc2); white-space: nowrap; }
.mj-crest { position: absolute; left: 298px; top: 34px; }
.mj-export .mj-crest, .rd-export .mj-crest { display: none; }
.mj-lineup .nm { position: absolute; width: 80px; text-align: center; }
.mj-lineup .n { font: 400 13px/14px ${HAND}; color: #2b2b2f; }
.mj-lineup .w { font: 400 21px/26px ${HAND}; color: var(--acc); white-space: nowrap; }
.mj-lineup .nm.hl .w { display: inline-block; background: rgba(245,205,95,0.75); padding: 0 4px; }
.mj-trap { left: 420px; top: 188px; width: 350px; }
.mj-trap .rd-pitch { margin-top: 26px; }
.mj-notes { left: 18px; top: 452px; width: 400px; }
.mj-notes .row { display: flex; gap: 10px; align-items: flex-start; position: absolute; left: 0; width: 400px; }
.mj-notes .r1 { top: 0; } .mj-notes .r2 { top: 94px; } .mj-notes .r3 { top: 180px; width: 680px; }
.mj .min { flex: none; width: 44px; height: 28px; border: 1.6px solid var(--acc); border-radius: 6px; background: var(--bg); font: 700 14px/26px ${HAND}; color: var(--acc); text-align: center; box-sizing: border-box; margin-top: 3px; }
.mj-notes .tx { font: 400 20px/27px ${HAND}; color: var(--acc); }
.mj-sticky { left: 428px; top: 448px; width: 182px; min-height: 162px; background: #eef39a; transform: rotate(-2.2deg); padding: 18px 14px 14px 16px; box-sizing: border-box; box-shadow: 0 6px 12px rgba(0,0,0,0.12); }
.mj-sticky .tape2 { position: absolute; left: 36px; top: -12px; width: 86px; height: 24px; background: repeating-linear-gradient(90deg, rgba(230,140,160,0.7) 0 5px, rgba(240,170,185,0.7) 5px 10px); transform: rotate(-3deg); }
.mj-sticky .lab { font-size: 10px; letter-spacing: 1.6px; color: var(--acc); }
.mj-sticky .nm { font: 700 27px/1.1 ${HAND}; color: #1b1b1f; margin-top: 6px; }
.mj-sticky .tx { font: 400 16px/22px ${HAND}; color: #2b2b2f; margin-top: 6px; }
.mj-photo { left: 612px; top: 420px; transform: rotate(3deg); }
.mj-photo .rd-pic { filter: drop-shadow(0 4px 6px rgba(0,0,0,0.18)); }
.mj-moment { left: 18px; top: 712px; width: 760px; }
.mj-moment .row { display: flex; gap: 10px; align-items: center; }
.mj-moment .row .lab { margin-top: 2px; }
.mj-moment .dg { position: absolute; left: 52px; top: 30px; }
.mj-moment .tx { position: absolute; left: 432px; top: 0; width: 320px; font: 400 20px/27px ${HAND}; color: var(--acc); }
.mj-next { left: 450px; top: 798px; width: 330px; border: 2px solid var(--acc2); border-radius: 12px; padding: 14px 16px 14px; box-sizing: border-box; transform: rotate(-1deg); background: var(--bg); }
.mj-next .lab { font-size: 12px; }
.mj-next .tx { font: 400 19px/26px ${HAND}; color: var(--acc2); margin-top: 4px; }
`

/* ── the example: Journal Nº 4, Barcelona 3-0 Aston Villa ── */
const tr = (ox: number, oy: number, w: number, h: number) => (x: number, y: number): Pt => [((x - ox) / w) * 105, ((y - oy) / h) * 68]
export function journalExample(): Doc {
  const d = blankDoc("journal")
  d.meta.us = "Barcelona"; d.meta.them = "Aston Villa"; d.meta.match = { home: "Barcelona", away: "Aston Villa", hs: 3, as: 0 }
  const names: [string, string][] = [["9", "Raphinha"], ["11", "Gordon"], ["10", "Fermín"], ["7", "Yamal"], ["6", "Pedri"], ["8", "Rodri"], ["3", "Cancelo"], ["5", "Cubarsí"], ["4", "Araujo"], ["23", "Koundé"], ["1", "Joan García"]]
  d.f = {
    comp: "UEFA CHAMPIONS LEAGUE · MATCHDAY 4", score: "BARCELONA 3-0 ASTON VILLA", date: "TUE 3 NOV 2026 · SPOTIFY CAMP NOU", jno: "Nº 4", form: "4-2-3-1",
    trapL: "THE TRAP · o BARÇA · x VILLA",
    m1: "7'", n1: "Gomes plays it short across his own zone. <em>Yamal steals it and finishes.</em>",
    m2: "HT", n2: "Rodri off (calf), Bernal on. <b>Control had to survive without him.</b>",
    m3: "52'", n3: "Pedri and Fermín combine. Fermín finds Raphinha at the edge of the box, shot deflects in.",
    m4: "64'", n4L: "CANCELO BREAKS THE LINE", n4: "Skips past McGinn and crosses with the outside of his boot. Raphinha from six yards.",
    podN: "Yamal.", podT: "The steal, the finish, 7 dribbles.",
    next: "Keep the press and the compact back line. Add a plan for when Rodri is out.",
  }
  names.forEach(([n, w], i) => { d.f[`ln${i}`] = n; d.f[`l${i}`] = w })
  d.rows.hl = [{ i: 3 }]
  const t = tr(420, 230, 350, 210)
  const dot = (tp: string, x: number, y: number, more: Partial<Dot> = {}): Dot => { const p = t(x, y); return { id: newId(), t: tp, x: p[0], y: p[1], ...more } }
  const arr = (kind: Arrow["kind"], col: string, a: [number, number], b: [number, number], bend = 0): Arrow => ({ id: newId(), kind, col, a: t(...a), b: t(...b), bend })
  d.p.trap = {
    dots: [dot("o", 640, 274), dot("o", 550, 313), dot("o", 610, 323), dot("o", 670, 333), dot("o", 490, 323), dot("x", 540, 354), dot("x", 590, 345), dot("x", 460, 383), dot("x", 510, 400), dot("x", 570, 400), dot("x", 620, 383), dot("hole", 590, 345)],
    arrows: [arr("run", "ink", [544, 354], [584, 347]), arr("ball", "acc", [665, 336], [602, 346], 0.18), arr("ball", "acc", [598, 358], [668, 412], 0.2)],
    zones: [], tags: [{ id: newId(), x: t(536, 330)[0], y: t(536, 330)[1], text: "steal" }, { id: newId(), x: t(500, 376)[0], y: t(500, 376)[1], text: "Gomes", kind: "ink" }, { id: newId(), x: t(678, 360)[0], y: t(678, 360)[1], text: "Yamal" }],
  }
  const m = tr(70, 742, 320, 205)
  const md = (tp: string, x: number, y: number, more: Partial<Dot> = {}): Dot => { const p = m(x, y); return { id: newId(), t: tp, x: p[0], y: p[1], ...more } }
  const ma = (kind: Arrow["kind"], col: string, a: [number, number], b: [number, number], bend = 0): Arrow => ({ id: newId(), kind, col, a: m(...a), b: m(...b), bend })
  d.p.moment = {
    dots: [md("o", 110, 910, { name: "Cancelo" }), md("o", 188, 806), md("o", 328, 773, { name: "Raphinha", lab: "above" }), md("x", 220, 790), md("x", 300, 780), md("x", 260, 820), md("x", 150, 860, { name: "McGinn" })],
    arrows: [ma("ball", "acc", [112, 902], [184, 812], -0.25), ma("run", "acc", [196, 800], [320, 772], -0.25), ma("ball", "ink", [338, 776], [372, 786])],
    zones: [], tags: [],
  }
  d.meta.example = true
  return d
}

export const journal: TplDef = {
  id: "journal", door: "match", name: "Matchday Journal", mins: "~10 min",
  palettes: () => PALETTES.journal,
  width: () => W,
  View,
  example: () => journalExample(),
  exampleOf: "Barcelona 3-0 Aston Villa",
  pick: (p) => {
    const d = blankDoc("journal")
    const f = p.fixture!
    const day = new Date(f.date + "T12:00:00")
    d.f.comp = [f.comp, f.round?.replace(/^UCL /, "")].filter(Boolean).join(" · ").toUpperCase()
    d.f.score = (f.status === "played" ? `${f.home} ${f.hs}-${f.as} ${f.away}` : `${f.home} v ${f.away}`).toUpperCase()
    d.f.date = [day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", ""), f.venue].filter(Boolean).join(" · ").toUpperCase()
    d.f.jno = `Nº ${p.issue}`
    d.f.form = "4-2-3-1"
    const fm = formation("4-2-3-1"), xi = pickXI(p.us, fm)
    // display order: the attack first, the keeper last
    const order = [...xi.slice(10), ...xi.slice(7, 10).reverse(), ...xi.slice(5, 7).reverse(), ...xi.slice(1, 5).reverse(), xi[0]]
    order.forEach((m, i) => { d.f[`l${i}`] = m?.name ?? ""; d.f[`ln${i}`] = m?.num ?? "" })
    const short = (t?: string) => (t ?? "").toUpperCase()
    d.f.trapL = `THE TRAP · o ${short(p.us?.short)} · x ${short(p.them?.short)}`
    const goals = [...(f.goals ?? [])].sort((a, b) => a.m - b.m)
    d.f.m1 = goals[0] ? `${goals[0].m}'` : "1'"; d.f.m2 = "HT"; d.f.m3 = goals[1] ? `${goals[1].m}'` : "60'"; d.f.m4 = goals[2] ? `${goals[2].m}'` : "75'"
    d.p.trap = { dots: [], arrows: [], zones: [], tags: [] }; d.p.moment = { dots: [], arrows: [], zones: [], tags: [] }
    return d
  },
  fit: [],
  source: undefined,
  guide: {
    ticket: { title: "The ticket", q: "Competition, score, day and ground. It fills itself from the game you picked." },
    lineup: { title: "Lineup", q: "Write each player your way. Drag a name from the squad onto a spot to swap him; double-click a name to highlight it.", ex: "l3" },
    trap: { title: "The trap", q: "The one move that decided it, drawn small: o for your team, x for theirs. Drag from a mark to draw.", ex: "trapL" },
    notes: { title: "Notes", q: "By minute: what happened and why it mattered. ⌘I highlights in yellow, ⌘B in grey.", ex: "n1" },
    n1: { title: "First note", q: "What happened, and why it mattered.", ex: "n1" }, n2: { title: "Second note", q: "What changed?", ex: "n2" }, n3: { title: "Third note", q: "What came next?", ex: "n3" },
    pod: { title: "Point of difference", q: "The player who made the difference, and the one thing he did.", ex: "podT" },
    podT: { title: "Point of difference", q: "The one thing he did that nobody else did.", ex: "podT" },
    moment: { title: "The moment", q: "Draw the key moment on the left and say it in a line on the right.", ex: "n4" },
    next: { title: "Next time", q: "What to keep, and what to add next game.", ex: "next" },
    photo: { title: "Photo", q: "Double-click to add his photo. Drag the corners to crop." },
  },
}
