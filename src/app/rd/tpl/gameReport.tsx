import { usePage } from "../ctx"
import { Blk, Sign, Stamp, Stripe } from "../blocks"
import { blankDoc, newId, type Doc, type Dot, type Fixture } from "../model"
import { Dial, Timeline, useScore } from "../parts"
import { Label, Pitch } from "../pitch"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES } from "../tokens"
import { pairedXI } from "../team"
import { SHORT_TEAM } from "../examples"
import type { TplDef } from "./types"

/* Game Report (image 10): Beckham's matchday model, one page, about 800 × 1210, made in about 15 minutes. */

const W = 800, CW = 720

function View() {
  const P = usePage()
  const d = P.doc
  const pod = d.p.main?.dots.find(x => x.id === d.p.main?.pod)
  const att = useScore({ k: "att" }), mid = useScore({ k: "mid" }), def = useScore({ k: "def" })
  return (
    <div className="gr">
      <Stripe w={10} split={0.5} />
      <Blk id="head" label="Header" className="gr-head">
        <div className="gr-kick"><span className="a">@{P.handle.toUpperCase()} · <T k="series" as="span" single q="GAME MODEL · Nº 01" /></span><span className="b"> · <T k="details" as="span" single q="COMPETITION · GROUND · DATE" /></span></div>
        <T k="score" className="gr-score" single q="HOME 0–0 AWAY" />
        <T k="head" className="gr-title" fit={53} q="The match in one line" />
        <Stamp size={88} className="gr-stamp" />
      </Blk>
      <Blk id="timeline" label="Timeline" className="gr-tl"><Timeline w={CW} /></Blk>
      <Blk id="pitch" label="Tactical landscape" className="gr-pitchwrap">
        <div className="gr-label">TACTICAL LANDSCAPE</div>
        <Pitch k="main" w={CW} h={466} addType="on" look={{ stripes: 12, lines: "rgba(255,255,255,0.72)", lineW: 1.6, radius: 4, arcs: false }}
          under={map => (d.p.main?.dots ?? []).filter(x => x.pair).map(x => { const o = d.p.main!.dots.find(y => y.id === x.pair); if (!o) return null; const a = map([x.x, x.y]), b = map([o.x, o.y]); return <line key={x.id + "l"} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="rgba(255,255,255,0.42)" strokeWidth={1.2} strokeDasharray="3 4" /> })}
          zone={(z, b) => <g><rect x={b.x} y={b.y} width={b.w} height={b.h} rx={3} fill="rgba(232,200,110,0.2)" stroke="var(--gold)" strokeWidth={1.6} strokeDasharray="6 4" />{z.label && <text x={b.x + 11} y={b.y + 15} fontFamily={MONO} fontSize={11} letterSpacing={2} fill="var(--gold)">{z.label}</text>}</g>}
          dot={(x: Dot, p, c) => x.t === "off"
            ? <circle cx={p[0]} cy={p[1]} r={8.5} fill="none" stroke="#8fb4ff" strokeWidth={2} />
            : <g>{c.pod && <circle cx={p[0]} cy={p[1]} r={17} fill="none" stroke="var(--gold)" strokeWidth={3} />}<circle cx={p[0]} cy={p[1]} r={10.5} fill="var(--acc)" stroke="#fff" strokeWidth={2.2} /><Label p={p} d={x} text={x.name ?? ""} size={12} gap={15} /></g>}
          over={<>
            <div className="gr-legend"><i className="on" />With the ball<i className="off" />Without<i className="pod" />Point of difference<i className="ball" />Ball<i className="run" />Run</div>
            <T k="atk" className="gr-atk" single q="YOUR TEAM ATTACK →" />
          </>} />
      </Blk>
      <Blk id="idea" label="The Idea" className="gr-idea">
        <div><h4>ON-BALL STRUCTURE</h4><T k="on" className="bal" q="Your formation in possession, and how you built and controlled?" /></div>
        <div><h4>OFF-BALL STRUCTURE</h4><T k="off" className="bal" q="Your shape without the ball, and who started the press?" /></div>
        <div><h4>PATTERN RECOGNITION</h4><T k="pat" className="bal" q="What did we do most often, and did it work?" /></div>
        <div><h4>POINT OF DIFFERENCE</h4><div className="gr-pod"><span className={`pill${pod?.name ? "" : " none"}`}>{pod?.name ? pod.name.toUpperCase() : P.edit ? "TAP A PLAYER" : ""}</span><T k="podT" className="bal" q="Who changed the game, and how?" /></div></div>
      </Blk>
      <Blk id="units" label="Units" className="gr-units">
        {[["ATTACK", att, "attT", "One point: what did the attack do?"], ["MIDFIELD", mid, "midT", "One point: what did the midfield do?"], ["DEFENCE", def, "defT", "One point: what did the defence do?"]].map(([n, s, k, q]) => {
          const sc = s as ReturnType<typeof useScore>
          return <div key={n as string} className="u"><div className="top"><h4>{n as string}</h4>{sc.num}</div>{sc.bar}<T k={k as string} className="bal" q={q as string} /></div>
        })}
      </Blk>
      <div className="gr-bottom">
        <Blk id="balance" label="Balance rating" className="gr-bal">
          <h4>BALANCE RATING</h4>
          <div className="row"><span className="rd-score big">{d.n.bal ?? <i style={{ color: "var(--q)", fontStyle: "normal" }}>?</i>}<small>/10</small></span><Dial k="bal" w={288} /></div>
          <p className="q"><b>Could we maximise our influence on the game?</b></p>
          <T k="max" className="bal" q="Yes, no, partly. Why?" />
        </Blk>
        <Blk id="notes" label="Notes" className="gr-notes">
          <h4>NOTES</h4>
          <div className="qa"><b>What were we trying to achieve?</b> <T k="aim" as="span" q="What was the plan?" /></div>
          <div className="qa"><b>Did we?</b> <T k="did" as="span" q="Yes, no, partly. Why?" /></div>
        </Blk>
      </div>
      <Blk id="foot" label="Footer" className="gr-foot">
        <T k="src" className="src" q="Where your facts come from" />
        <Sign />
      </Blk>
    </div>
  )
}

export const GR_CSS = `
.gr { position: static; width: ${W}px; padding: 29px 40px 22px; box-sizing: border-box; }
.gr h4 { margin: 0; font: 700 12px ${INTER}; letter-spacing: 0.6px; color: var(--acc); }
.gr .bal { text-wrap: balance; }
.gr-head { position: relative; }
.gr-kick { font: 500 10px ${MONO}; letter-spacing: 1.45px; line-height: 14px; white-space: nowrap; }
.gr-kick .a { color: var(--acc); } .gr-kick .b { color: var(--mut); }
.gr-score { margin-top: 13px; font: 800 28px/1 ${COND}; color: var(--acc); letter-spacing: 0.2px; text-transform: uppercase; max-width: 600px; white-space: nowrap; }
.gr-title { margin-top: 10px; font-family: ${COND}; font-weight: 800; line-height: 1.02; color: var(--ink); text-transform: uppercase; width: 708px; letter-spacing: 0.1px; }
.gr-stamp { position: absolute; right: -11px; top: -16px; }
.gr-tl { margin-top: 13px; }
.gr-pitchwrap { margin-top: 12px; }
.gr-label { font: 700 11px ${INTER}; letter-spacing: 0.9px; color: var(--ink); margin-bottom: 11px; }
.gr-legend { position: absolute; left: 12px; bottom: 9px; display: flex; align-items: center; font: 500 11px ${INTER}; color: #fff; white-space: nowrap; pointer-events: none; }
.gr-legend i { display: inline-block; margin: 0 6px 0 12px; } .gr-legend i:first-child { margin-left: 0; }
.gr-legend .on { width: 12px; height: 12px; border-radius: 50%; background: var(--acc); border: 1.5px solid #fff; box-sizing: border-box; }
.gr-legend .off { width: 11px; height: 11px; border-radius: 50%; border: 2px solid #8fb4ff; box-sizing: border-box; }
.gr-legend .pod { width: 13px; height: 13px; border-radius: 50%; border: 2.5px solid var(--gold); box-sizing: border-box; }
.gr-legend .ball { width: 16px; height: 3px; background: var(--gold); margin-left: 14px; }
.gr-legend .run { width: 16px; height: 0; border-top: 2px dashed #fff; margin-left: 14px; }
.gr-atk { position: absolute; right: 13px; bottom: 9px; font: 500 10px ${MONO}; letter-spacing: 2px; color: rgba(255,255,255,0.72); text-transform: uppercase; }
.gr-idea { margin-top: 16px; border-top: 2px solid var(--ink); padding-top: 13px; display: grid; grid-template-columns: 346px 346px; column-gap: 28px; row-gap: 14px; }
.gr-idea h4 { margin-bottom: 5px; }
.gr-idea .rd-t { font: 400 14px/20px ${INTER}; color: var(--ink); }
.gr-pod { display: flex; gap: 12px; align-items: flex-start; }
.gr-pod .rd-t { flex: 1; min-width: 0; }
.gr-pod .pill { flex: none; margin-top: 3px; border: 2px solid var(--gold); border-radius: 99px; padding: 3px 13px 2px; font: 800 15px/18px ${COND}; letter-spacing: 1px; color: var(--ink); white-space: nowrap; }
.gr-pod .pill.none { color: var(--q); border-style: dashed; font-size: 12px; }
.gr-units { margin-top: 16px; border-top: 1.5px solid var(--ink); padding-top: 15px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.gr-units .u { padding: 0 18px; border-left: 1px solid rgba(120,112,98,0.35); }
.gr-units .u:first-child { padding-left: 0; border-left: 0; } .gr-units .u:last-child { padding-right: 0; }
.gr-units .top { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 5px; }
.gr-units .top h4 { color: var(--ink); font-size: 11px; letter-spacing: 0.9px; margin-bottom: 3px; }
.gr-units .rd-bar span { flex: 1; }
.gr-units .rd-t { margin-top: 6px; font: 400 13px/18px ${INTER}; color: var(--ink); }
.gr-bottom { margin-top: 16px; border-top: 1.5px solid var(--ink); padding-top: 13px; display: grid; grid-template-columns: 346px 346px; column-gap: 28px; }
.gr-bottom h4 { color: var(--ink); font-size: 11px; letter-spacing: 0.9px; }
.gr-bal .row { display: flex; align-items: flex-start; gap: 14px; margin-top: 4px; }
.gr-bal .row .rd-dial { margin-top: 12px; }
.gr-bal .big { font-size: 44px; } .gr-bal .big small { font-size: 13px; }
.gr-bal .q { margin: 4px 0 1px; font: 600 13px/18px ${INTER}; }
.gr-bal .rd-t { font: 400 13px/18px ${INTER}; }
.gr-notes h4 { margin-bottom: 8px; }
.gr-notes .qa { font: 400 13px/18px ${INTER}; margin-bottom: 9px; text-wrap: balance; }
.gr-notes .qa b { font-weight: 600; }
.gr-notes .qa .rd-t { display: inline; }
.gr-foot { margin-top: 12px; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; }
.gr-foot .src { font: 400 11px/15px ${INTER}; color: var(--mut); max-width: 470px; text-wrap: balance; }
`

/* ── the finished example: Game Model Nº 05, Barcelona 2–1 Manchester City ── */
const px = (x: number, y: number) => ({ x: ((x - 40) / 720) * 105, y: ((y - 251) / 466) * 68 })
function exampleDots(): Dot[] {
  const P: [string, number, number, number, number][] = [
    ["Joan García", 81, 484, 122, 484], ["E. García", 299, 414, 231, 425], ["Cubarsí", 293, 515, 231, 527], ["Koundé", 314, 607, 245, 631],
    ["Rodri", 371, 457, 334, 463], ["Olmo", 402, 542, 349, 566], ["Martín", 471, 347, 245, 326], ["Gordon", 540, 291, 327, 333],
    ["Fermín", 506, 435, 417, 419], ["Raphinha", 567, 505, 437, 494], ["Adeyemi", 527, 649, 334, 641],
  ]
  return P.flatMap(([name, ax, ay, bx, by]) => {
    const id = "p" + name.replace(/[^A-Za-z]/g, "")
    const a = px(ax, ay), b = px(bx, by)
    return [{ id, t: "on", name, x: a.x, y: a.y } as Dot, { id: id + "o", t: "off", x: b.x, y: b.y, pair: id } as Dot]
  })
}

export function grExample(): Doc {
  const d = blankDoc("gameReport")
  d.meta.us = "Barcelona"; d.meta.them = "Manchester City"; d.meta.example = true; d.meta.fixture = "ex-city"
  d.f = {
    series: "GAME MODEL · Nº 05", details: "UCL MATCHDAY 6 · CAMP NOU · 8 DEC 2026", score: "BARCELONA 2–1 MANCHESTER CITY",
    head: "WON IT ON THE LEFT, THEN HUNG ON", atk: "BARÇA ATTACK →",
    on: "4-2-3-1. Koundé held a back three so Martín could push on.",
    off: "High line. Rodri and the back three stayed behind the ball for Haaland and Doku.",
    pat: "Go left. Martín pushed on, Gordon held the touchline and Fermín arrived. 42% of our attacks went that way before the break, 46% after.",
    podT: "Played Pedri's role in midfield, then moved up and set up Raphinha's winner.",
    attT: "Ten shots before the break. Gordon's cross made the opener.",
    midT: "Rodri completed 64 of 69 passes. Olmo ran Pedri's role.",
    defT: "High line nearly caught at 8' and 13'. City won 8 of 10 headers.",
    max: "Not fully. 0.79 xG to 0.13 at the break, and one goal.",
    aim: "Control City without Pedri and Yamal, and attack down the left.",
    did: "Before the break, yes. After City's changes at 66', not fully.",
    src: "Mock input written from match facts, not from watching. Positions illustrative, from published lineups and reports.",
  }
  d.n = { att: 7, mid: 8, def: 6, bal: 6 }
  d.g = [{ id: "g1", m: 34, name: "Fermín", side: "us" }, { id: "g2", m: 73, name: "Haaland", side: "them" }, { id: "g3", m: 78, name: "Raphinha", side: "us" }]
  const z = px(443, 262), z2 = px(610, 505)
  const A = (kind: "ball" | "run", ax: number, ay: number, bx: number, by: number, bend = 0) => { const a = px(ax, ay), b = px(bx, by); return { id: newId(), kind, a: [a.x, a.y] as [number, number], b: [b.x, b.y] as [number, number], bend } }
  d.p.main = {
    dots: exampleDots(), pod: "pOlmo",
    zones: [{ id: "z1", x: z.x, y: z.y, w: z2.x - z.x, h: z2.y - z.y, label: "LEFT · 42% → 46%" }],
    arrows: [A("ball", 550, 301, 690, 430, -0.3), A("run", 484, 343, 547, 295, -0.12), A("run", 520, 437, 652, 463), A("run", 415, 536, 474, 511, -0.1)],
    tags: [],
  }
  return d
}

const DATE = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toUpperCase()
export const scoreLine = (f: Fixture) => f.status === "played" && f.hs != null ? `${f.home} ${f.hs}–${f.as} ${f.away}`.toUpperCase() : `${f.home} v ${f.away}`.toUpperCase()

export const gameReport: TplDef = {
  id: "gameReport", door: "match", name: "Game Report", mins: "~15 min",
  palettes: () => PALETTES.gameReport,
  width: () => W,
  View,
  example: () => grExample(),
  exampleOf: "Barcelona 2–1 Man City",
  pick: (p) => {
    const d = blankDoc("gameReport")
    const f = p.fixture!
    d.meta.us = p.us?.team; d.meta.them = p.them?.team; d.meta.fixture = f.id
    d.f.series = `GAME MODEL · Nº ${String(p.issue).padStart(2, "0")}`
    d.f.details = [f.round ?? f.comp, f.venue, DATE(f.date)].filter(Boolean).join(" · ").toUpperCase()
    d.f.score = scoreLine(f)
    d.f.atk = `${(p.us?.short ?? p.us?.team ?? "OUR").toUpperCase()} ATTACK →`
    d.g = (f.goals ?? []).map(g => ({ ...g }))
    d.p.main = { dots: pairedXI(p.us, "4-3-3"), arrows: [], zones: [], tags: [] }
    d.f.src = ""
    return d
  },
  fit: ["head"],
  source: "src",
  guide: {
    head: { title: "Headline", q: "Say the match in one line. It always stays on one line: long lines shrink to fit.", ex: "head" },
    score: { title: "Score line", q: "The score, home team first. It fills itself from the game you picked." },
    series: { title: "Kicker", q: "Your series and its number, then the competition, ground and date." },
    timeline: { title: "Timeline", q: "Click the line to add a goal at that minute. The line colours itself by the score: grey while level, your colour while you lead." },
    pitch: { title: "Tactical landscape", q: "Drag players into your shape with the ball (solid) and without it (rings). Draw the ball (yellow) and runs (white). Tap a player to make him the point of difference." },
    main: { title: "Tactical landscape", q: "Drag players into your shape with the ball (solid) and without it (rings). Draw the ball (yellow) and runs (white). Tap a player to make him the point of difference." },
    on: { title: "On-ball structure", q: "Start with your formation in possession, then how you built and controlled.", ex: "on" },
    off: { title: "Off-ball structure", q: "Write your shape without the ball, then who started the press.", ex: "off" },
    pat: { title: "Pattern recognition", q: "What you did most often, and whether it worked. Use the words on your pitch.", ex: "pat" },
    podT: { title: "Point of difference", q: "Tap the player on the pitch, then one sentence on how he changed the game.", ex: "podT" },
    idea: { title: "The Idea", q: "Four questions, the same every game: with the ball, without it, your pattern, and who made the difference." },
    units: { title: "Units", q: "Score attack, midfield and defence out of 10 (click a step), with one solid point each." },
    attT: { title: "Attack", q: "One solid point on the attack. Evidence, not a rating.", ex: "attT" },
    midT: { title: "Midfield", q: "One solid point on the midfield.", ex: "midT" },
    defT: { title: "Defence", q: "One solid point on the defence.", ex: "defT" },
    balance: { title: "Balance rating", q: "Drag the dial from chaos to control, then answer: could we maximise our influence on the game?", ex: "max" },
    bal: { title: "Balance rating", q: "Drag the dial from chaos to control.", ex: "max" },
    max: { title: "Could we maximise our influence?", q: "Yes, no or partly, and why.", ex: "max" },
    notes: { title: "Notes", q: "What were we trying to achieve, and did we?", ex: "aim" },
    aim: { title: "What were we trying to achieve?", q: "The plan, in one line.", ex: "aim" },
    did: { title: "Did we?", q: "Yes, no or partly, and when it changed.", ex: "did" },
    src: { title: "Source line", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
    foot: { title: "Footer", q: "Your source line, and your brand from your Creator Card.", ex: "src" },
    head_blk: { title: "Header", q: "Kicker, score line and headline. Your stamp comes from your Creator Card." },
  },
}
export { SHORT_TEAM }
