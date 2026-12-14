import { usePage } from "../ctx"
import { Badge, Blk, Sign } from "../blocks"
import { blankDoc, plain, type Doc } from "../model"
import { T } from "../text"
import { INTER, MONO, PALETTES, SERIF } from "../tokens"
import { PHASES, RATING_NAME, Wheel, bias, dotPos, setRating, useRatings, type Rating } from "../phase"
import type { PickInput, TplDef } from "./types"

/* Phase Wheel (image 29): one player across the six phases. The right half is with the ball, the left half without it;
   the longer the wedge, the stronger the phase. Each phase has a note beside it, joined to its wedge by a thin line. */

const W = 1200, H = 1340
const CX = 600, CY = 610, R = 262, RIN = 100
const COL: Record<Rating, string> = { strong: "var(--st)", neutral: "var(--ne)", weak: "var(--we)", low: "var(--lo)" }
// where each phase's note sits: right column for the ball phases, left column (right-aligned) without it
const SPOT: Record<string, { right: boolean; top: number }> = {
  sp: { right: true, top: 358 }, at: { right: true, top: 563 }, asp: { right: true, top: 788 },
  dt: { right: false, top: 358 }, sd: { right: false, top: 563 }, dsp: { right: false, top: 788 },
}

function Note({ id, i }: { id: string; i: number }) {
  const P = usePage()
  const rt = useRatings()
  const r = rt[id]
  const s = SPOT[id]
  const ph = PHASES[i]
  const space = plain(P.doc.f[`${id}Sp`])
  return (
    <Blk id={`n-${id}`} label={ph.name} className={`pw-note ${s.right ? "r" : "l"}`} style={{ top: s.top, ...(s.right ? { left: 880 } : { right: W - 320 }) }}>
      <div className="nm">{ph.name}</div>
      <div className="rt">
        <b style={{ color: r ? COL[r] : "var(--mut)", cursor: P.edit ? "pointer" : undefined }} onClick={P.edit ? () => { setRating(P.set, id); P.guide(`n-${id}`) } : undefined}>{r ? RATING_NAME[r] : "RATE IT"}</b>
        {(space || P.edit) && <><span className="dot"> · </span><T k={`${id}Sp`} as="span" className="sp" single q="big or small space?" glue={false} optional /></>}
      </div>
      <T k={`${id}T`} className="tx" q="What he does in this phase" />
      <T k={`${id}P`} className="pf" style={{ color: r ? COL[r] : undefined }} q="A FACT THAT PROVES IT (optional)" optional />
    </Blk>
  )
}

function Leaders() {
  const rt = useRatings()
  return (
    <svg className="pw-leaders" width={W} height={H} stroke="rgba(255,255,255,0.42)" strokeWidth={1}>
      {PHASES.map((ph, i) => {
        const s = SPOT[ph.id], [dx, dy] = dotPos(i, rt[ph.id], R, RIN)
        const x0 = s.right ? 866 : 334, y0 = s.top + 17
        return rt[ph.id] ? <line key={ph.id} x1={x0} y1={y0} x2={CX + dx} y2={CY + dy} /> : null
      })}
    </svg>
  )
}

function View() {
  const P = usePage()
  const rt = useRatings()
  return (
    <div className="pw">
      <div className="pw-kick"><span><Badge size={24} />@{P.handle.toUpperCase()} · <T k="series" as="span" single q="PHASE WHEEL · Nº 01" glue={false} /></span><T k="tagline" as="span" single q="PLAYER ANALYSIS · PHASES" glue={false} /></div>
      <Blk id="who" label="The player" className="pw-who">
        <div className="lab">PHASE BIAS</div>
        <T k="name" className="nm" fit={74} q="Player's name" />
        <T k="sub" className="sub" single q="Position · Club" />
      </Blk>
      <Blk id="status" label="Availability" className="pw-status">
        <T k="out" className="ob" single q="AVAILABILITY" glue={false} />
        <T k="outWhy" className="why" single q="Why, and since when" glue={false} />
      </Blk>
      <div className="pw-sides"><span>← WITHOUT THE BALL</span><span className="w">WITH THE BALL →</span></div>
      <Blk id="wheel" label="The wheel" className="pw-wheel">
        <Wheel r={R} rIn={RIN} colours={COL} track="var(--acc2)" hub="var(--bg)" dots gap={1.4} dashOut={40} dash="rgba(255,255,255,0.4)"
          center={<div className="pw-hub"><T k="hub" className="hn" single q="Name" glue={false} /><span className="hb">{bias(rt)}</span></div>} />
      </Blk>
      <Leaders />
      {PHASES.map((ph, i) => <Note key={ph.id} id={ph.id} i={i} />)}
      <div className="pw-leg">
        {(["strong", "neutral", "weak", "low"] as Rating[]).map(r => <span key={r}><i style={{ background: COL[r] }} />{RATING_NAME[r]}</span>)}
        <span className="tl">· THE LONGER THE WEDGE, THE STRONGER THE PHASE</span>
      </div>
      <Blk id="sum" label="Summary" className="pw-sum"><T k="sum" q="What the wheel says, in two lines" /></Blk>
      <Blk id="take" label="Takeaway" className="pw-take">
        <T k="take" className="tx" q="What it means for the team" />
        <ul>{[1, 2, 3].map(i => <li key={i}><span>✓</span><T k={`tk${i}`} as="span" single q="What the team does about it" glue={false} /></li>)}</ul>
      </Blk>
      <Blk id="foot" label="Footer" className="pw-foot"><T k="src" className="src" q="Where your facts come from" /><Sign handle={false} /></Blk>
    </div>
  )
}

export const PW_CSS = `
.pw { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--bg); color: var(--ink); }
.pw-kick { position: absolute; left: 60px; right: 60px; top: 30px; display: flex; justify-content: space-between; align-items: center; font: 500 14px ${MONO}; letter-spacing: 2.6px; color: var(--gold); }
.pw-kick > span:first-child { display: inline-flex; align-items: center; gap: 10px; }
.pw-who { position: absolute; left: 60px; top: 86px; width: 760px; }
.pw-who .lab { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: var(--mut); }
.pw-who .nm { font-family: ${SERIF}; font-weight: 700; line-height: 1.12; color: var(--ink); width: 760px; margin-top: 4px; }
.pw-who .sub { font: italic 400 22px ${SERIF}; color: var(--mut); margin-top: 2px; }
.pw-status { position: absolute; right: 60px; top: 100px; display: flex; flex-direction: column; align-items: flex-end; }
.pw-status .ob { border: 1.5px solid var(--we); color: var(--we); font: 500 13px ${MONO}; letter-spacing: 2.6px; padding: 7px 12px; border-radius: 2px; text-transform: uppercase; }
.pw-status .why { font: 400 16px ${INTER}; color: var(--mut); margin-top: 14px; }
.pw-leaders { position: absolute; left: 0; top: 0; pointer-events: none; }
.pw-leaders line { stroke: rgba(255,255,255,0.42); stroke-width: 1; }
.pw-sides { position: absolute; top: 297px; left: 0; right: 0; display: flex; justify-content: center; gap: 40px; font: 500 12px ${MONO}; letter-spacing: 2.6px; color: var(--mut); }
.pw-sides span:first-child { width: 280px; text-align: right; } .pw-sides span.w { width: 280px; color: var(--gold); font-weight: 700; }
.pw-wheel { position: absolute; left: ${CX - R - 2}px; top: ${CY - R - 2}px; }
.pw-hub { width: 180px; height: 180px; border-radius: 50%; background: var(--acc); display: flex; flex-direction: column; align-items: center; justify-content: center; }
.pw-hub .hn { font: 700 28px ${SERIF}; color: #fff; text-align: center; white-space: nowrap; --q: rgba(255,255,255,0.5); }
.pw-hub .hb { font: 500 10px ${MONO}; letter-spacing: 2px; color: #f3c6d6; margin-top: 6px; }
.pw-note { position: absolute; width: 270px; }
.pw-note.l { text-align: right; }
.pw-note .nm { font: 700 24px ${SERIF}; color: var(--ink); white-space: nowrap; }
.pw-note .rt { margin-top: 6px; font: 400 14px ${SERIF}; color: var(--mut); white-space: nowrap; }
.pw-note .rt b { font: 700 12px ${MONO}; letter-spacing: 2px; }
.pw-note .rt .sp { font: italic 400 14px ${SERIF}; color: var(--mut); }
.pw-note .tx { font: 400 15px/21px ${INTER}; color: var(--ink); opacity: 0.92; margin-top: 8px; text-wrap: balance; }
.pw-note .pf { font: 500 11px/16px ${MONO}; letter-spacing: 1.2px; text-transform: uppercase; margin-top: 10px; }
.pw-note.l .pf { margin-left: -60px; }
.pw-note .pf.is-empty { margin-top: 0; }
.pw-leg { position: absolute; top: 916px; left: 0; right: 0; display: flex; justify-content: center; gap: 26px; font: 500 12px ${MONO}; letter-spacing: 2.2px; color: var(--mut); }
.pw-leg span { display: inline-flex; align-items: center; gap: 8px; }
.pw-leg i { width: 14px; height: 14px; border-radius: 2px; display: inline-block; }
.pw-leg .tl { margin-left: -8px; }
.pw-sum { position: absolute; left: 240px; width: 720px; top: 980px; }
.pw-sum .rd-t { font: 400 19px/29px ${INTER}; color: var(--ink); opacity: 0.92; text-align: center; text-wrap: balance; }
.pw-take { position: absolute; left: 60px; width: 1080px; top: 1100px; min-height: 116px; box-sizing: border-box; background: var(--box); border-radius: 14px; padding: 20px 28px; display: flex; align-items: center; justify-content: space-between; gap: 40px; }
.pw-take .tx { font: 400 19px/31px ${INTER}; color: var(--ink); width: 660px; text-wrap: pretty; }
.pw-take ul { list-style: none; margin: 0; padding: 0; }
.pw-take li { display: flex; gap: 6px; font: 600 16px/28px ${INTER}; color: var(--tick); white-space: nowrap; --q: rgba(246,197,68,0.5); }
.pw-foot { position: absolute; left: 60px; right: 60px; bottom: 22px; display: flex; justify-content: space-between; align-items: center; }
.pw-foot .src { font: 400 13px ${INTER}; color: var(--mut); }
`

function example(): Doc {
  const d = blankDoc("phaseWheel")
  Object.assign(d.f, {
    series: "FRAMEWORKS Nº 08", tagline: "PLAYER ANALYSIS · PHASES",
    name: "Lamine Yamal", sub: "Right wing · Barcelona", hub: "Yamal",
    out: "OUT UNTIL JANUARY", outWhy: "Hamstring, 2 Dec",
    spSp: "small space", spT: "Beats a set block 1v1 from the right, and passes as well as he dribbles.", spP: "30 GOAL CONTRIBUTIONS IN 19 GAMES",
    atSp: "big space", atT: "Carries the counter himself. The first pass after a turnover goes to him.",
    aspT: "Delivers. Not a target in the box.",
    dtSp: "big space", dtT: "Often stays high after a loss, so the right side needs cover.", dtP: "CLÁSICO: 45.4% OF MADRID'S ATTACKING TOUCHES CAME DOWN HIS SIDE",
    sdSp: "small and big space", sdT: "Presses the full-back's first touch. Rarely tracks the overlap.",
    dspT: "Little defensive job at set pieces.",
    sum: "Two strong phases, both with the ball, and 30 goal contributions in 19 games before his injury. His weak phase is the moment right after Barça lose it.",
    take: "A bias isn't a flaw. It tells you what the system has to cover. Skip the cover, and teams go down his side.",
    tk1: "Koundé stays home", tk2: "Rodri screens", tk3: "Yamal stays high to start the counter",
    src: "Clásico data: The Analyst (25 Oct). Ratings are my read.",
  })
  d.rows.ph = [{ p: "sp", r: "strong" }, { p: "at", r: "strong" }, { p: "asp", r: "neutral" }, { p: "dsp", r: "low" }, { p: "sd", r: "neutral" }, { p: "dt", r: "weak" }]
  d.meta.example = true
  return d
}

export const phaseWheel: TplDef = {
  id: "phaseWheel", door: "player", name: "Phase Wheel", mins: "~5 min",
  palettes: () => PALETTES.phaseWheel,
  width: () => W,
  View,
  example: () => example(),
  exampleOf: "Lamine Yamal",
  pick: (p: PickInput) => {
    const d = blankDoc("phaseWheel")
    const pl = p.player!
    d.meta.subject = pl.name
    d.f.series = `PHASE WHEEL · Nº ${String(p.issue).padStart(2, "0")}`
    d.f.tagline = "PLAYER ANALYSIS · PHASES"
    d.f.name = pl.full || pl.name; d.f.hub = pl.name.split(" ").slice(-1)[0]; d.f.sub = `${pl.pos} · ${pl.club}`
    return d
  },
  fit: ["name"],
  source: "src",
  guide: {
    who: { title: "The player", q: "His name, position and club." },
    status: { title: "Availability", q: "Injured or suspended? Say until when, and why. Delete this block if he's fit." },
    wheel: { title: "The wheel", q: "Click a wedge to rate the phase: Strong, Neutral, Weak or Low role. The longer the wedge, the stronger the phase." },
    "n-sp": { title: "Settled possession", q: "Click the rating to change it. Then: big or small space, what he does, and a fact if you have one.", ex: "spT" },
    "n-at": { title: "Attacking transition", q: "What he does in the first seconds after you win it.", ex: "atT" },
    "n-asp": { title: "Attacking set plays", q: "His job at your set pieces.", ex: "aspT" },
    "n-dt": { title: "Defensive transition", q: "What he does in the first seconds after you lose it.", ex: "dtT" },
    "n-sd": { title: "Settled defence", q: "His job when the other team has the ball settled.", ex: "sdT" },
    "n-dsp": { title: "Defensive set plays", q: "His job at their set pieces.", ex: "dspT" },
    sum: { title: "Summary", q: "What the wheel says, in two lines.", ex: "sum" },
    take: { title: "Takeaway", q: "What the team has to do about his bias, and three moves.", ex: "take" },
    foot: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
  },
}
