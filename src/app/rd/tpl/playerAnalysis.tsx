import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Badge, Blk, Face, Sign, Stamp } from "../blocks"
import { blankDoc, newId, plain, type Arrow, type Doc, type Dot, type Pt } from "../model"
import { Label, Pitch, type Region } from "../pitch"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES, SERIF } from "../tokens"
import { Attributes, Chips, PatternPitch, ROLE_ATTRS, pedriWords } from "./player"
import { PHASES, RATING_NAME, Wheel, setRating, useRatings, type Rating } from "../phase"
import type { PickInput, TplDef } from "./types"

/* Player Analysis (images 20 to 23): the long-form scout report, four pages. Cover, Strengths and weaknesses,
   On the pitch, The verdict. The only template with pages; PDF puts all four in one file. */

const W = 800, H = 1000
const P3_ORDER = ["sp", "at", "asp", "sd", "dt", "dsp"]
const page = (d: Doc) => Math.max(0, Math.min(3, Number(d.f._page) || 0))

function Head({ n, title }: { n: number; title: string }) {
  const P = usePage()
  return <div className="pa-band">
    <div className="kick"><span><Badge size={24} />@{P.handle.toUpperCase()}</span><span className="r"><T k="series" as="span" single q="PLAYER ANALYSIS · Nº 01" /> · {n}/4</span></div>
    <h1>{title}</h1>
  </div>
}
function Sec({ n, label, children }: { n: string; label: ReactNode; children?: ReactNode }) {
  return <div className="pa-sec"><b>{n}</b><span className="sl">{label}</span><i />{children}</div>
}

/* ── page 1: the cover ── */
function Cover() {
  const P = usePage()
  const rt = useRatings()
  const pal = { strong: "var(--hot)", neutral: "#dcc3cd", weak: "#975a70", low: "#7a3650" }
  return (
    <div className="pa p1">
      <svg className="pa-lines" width={W} height={712} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={2}><rect x={30} y={30} width={740} height={682} /><rect x={230} y={30} width={340} height={150} /><line x1={30} x2={770} y1={500} y2={500} /><circle cx={400} cy={500} r={110} /></svg>
      <div className="kick"><span>@{P.handle.toUpperCase()}</span><span className="r"><T k="series" as="span" single q="PLAYER ANALYSIS · Nº 01" /> · 1/4</span></div>
      <Stamp size={112} className="pa-stamp" />
      <Blk id="who" label="The player" className="pa-who">
        <T k="posLine" className="pos" single q="POSITION · Nº" />
        <T k="name" className="nm" fit={172} q="NAME" />
        <T k="clubLine" className="ln" single q="Club · Nationality" />
        <T k="ageLine" className="ln" single q="Age · Foot" />
      </Blk>
      <Blk id="one" label="Summary" className="pa-one"><T k="one" q="Him, in one line" /></Blk>
      <Blk id="kt" label="Key thoughts" className="pa-kt">
        <div className="lab">KEY THOUGHTS</div>
        {[1, 2, 3].map(i => <div key={i} className="it"><b>{i}</b><T k={`kt${i}`} q={["What makes him different?", "How does the team use him?", "What does he produce?"][i - 1]} /></div>)}
      </Blk>
      <Blk id="photo" label="Photo" className="pa-fig"><Face k="face" name={plain(P.doc.f.name)} w={330} h={507} /></Blk>
      <div className="pa-band2">
        <Blk id="where" label="Where he plays" className="pa-where"><div className="lab">WHERE HE PLAYS</div><HeatPitch /></Blk>
        <Blk id="wheel" label="Phase by phase" className="pa-wheel">
          <div className="lab">PHASE BY PHASE</div>
          <div className="row">
            <Wheel r={82} rIn={30} colours={pal} track="rgba(255,255,255,0.07)" hub="var(--acc)" dash="rgba(255,255,255,0.35)" center={<span className="ph-hub-num">{plain(P.doc.f.posLine).match(/\d+/)?.[0] ?? ""}</span>} />
            <div className="leg">
              {(["with", "without"] as const).map(side => <div key={side}>
                <div className="sd">{side === "with" ? "RIGHT · WITH THE BALL" : "LEFT · WITHOUT IT"}</div>
                {PHASES.filter(p => p.side === side).sort((a, b) => side === "without" ? PHASES.indexOf(b) - PHASES.indexOf(a) : 0).map(p => {
                  const r = rt[p.id]
                  return <div key={p.id} className="it" onClick={P.edit ? () => setRating(P.set, p.id) : undefined}><i style={{ background: r ? pal[r] : "rgba(255,255,255,0.15)" }} />{p.name.replace("set plays", "set pieces")}</div>
                })}
              </div>)}
            </div>
          </div>
        </Blk>
        <Sign color="#fff" style={{ position: "absolute", right: 40, bottom: 28 }} />
      </div>
    </div>
  )
}

function HeatPitch() {
  return <Pitch k="where" w={270} h={176} look={{ turf: "transparent", stripes: 0, lines: "rgba(255,255,255,0.55)", lineW: 1.3, radius: 0, arcs: false }} hint={false} addType="key" maxDots={4}
    dot={(d, p) => <g><circle cx={p[0]} cy={p[1]} r={6} fill="var(--hot)" />{d.num && <text x={p[0]} y={p[1] + 3} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={7.5} fill="#3a0a1c">{d.num}</text>}</g>}
    zone={(z, b) => <g><ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w / 2} ry={b.h / 2} fill="rgba(200,110,40,0.62)" stroke="var(--hot)" strokeWidth={1.4} strokeDasharray="4 3" />{z.label && <text x={b.x + b.w / 2} y={b.y - 6} textAnchor="middle" fontFamily={INTER} fontWeight={700} fontSize={10} fill="#fff">{z.label}</text>}</g>}
    arrow={a => a.kind === "run" ? { color: "#fff", width: 1.5, dash: "4 3", head: true } : { color: "var(--hot)", width: 2, head: true }} />
}

/* ── page 2: strengths and weaknesses ── */
const TILE: Region = [17.7, 14, 87.3, 54]
function tileDot(d: Dot, p: Pt): ReactNode {
  if (d.t === "key") return <g><circle cx={p[0]} cy={p[1]} r={9} fill="var(--bg)" stroke="#fff" strokeWidth={2} /><text x={p[0]} y={p[1] + 3.5} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={9} fill="#fff">{d.num ?? ""}</text></g>
  if (d.t === "opp") return <circle cx={p[0]} cy={p[1]} r={8.5} fill="none" stroke="#7a7466" strokeWidth={2.2} />
  return <circle cx={p[0]} cy={p[1]} r={8.5} fill="#1f3a6e" stroke="#fff" strokeWidth={2} />
}
function Tile({ k, i }: { k: string; i: number }) {
  const P = usePage()
  const load = P.doc.n[`load${i}`]
  if (load !== undefined) return (
    <div className="pa-tile load" onClick={P.edit ? e => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); const t = Math.round(((e.clientX - r.left) / r.width) * 90); P.set(d => { d.n[`load${i}`] = Math.max(5, Math.min(90, t)) }) } : undefined}>
      <svg width={236} height={136}><line x1={118} x2={118} y1={0} y2={136} stroke="#fff" strokeWidth={2.4} /><circle cx={118} cy={68} r={31} fill="none" stroke="#fff" strokeWidth={2.4} /></svg>
      <div className="bar"><i style={{ width: `${(load / 90) * 100}%` }} /></div>
      <span className="a">0'</span><span className="m" style={{ left: `calc(${(load / 90) * 188}px + 24px - 6px)` }}>{load}'</span><span className="z">90'</span>
    </div>
  )
  return <Pitch k={k} w={236} h={136} region={TILE} look={{ turf: "#e8e0cf", stripes: 0, lines: "#ffffff", lineW: 2.4, radius: 6, arcs: false }} dot={tileDot} addType="us" hint={false} maxDots={8}
    arrow={a => ({ color: a.col === "mut" ? "#7a7466" : "var(--bg)", width: 2.2, dash: a.kind === "carry" ? undefined : "5 4", head: true })} />
}
function Strengths() {
  const P = usePage()
  const rows = P.doc.rows.items ?? [1, 2, 3, 4, 5].map(i => ({ i, w: i > 3 ? 1 : 0 }))
  return (
    <div className="pa body p2">
      <Head n={2} title="STRENGTHS AND WEAKNESSES" />
      <div className="pa-items">
        {rows.map(r => { const i = Number(r.i), weak = !!r.w; return (
          <Blk key={i} id={`item${i}`} label={weak ? "Weakness" : "Strength"} className={`pa-item${weak ? " weak" : ""}`}>
            <Tile k={`t${i}`} i={i} />
            <div className="tx">
              <div className="kd" onClick={P.edit ? () => P.set(d => { const list = (d.rows.items ??= rows.map(x => ({ ...x }))); const it = list.find(x => Number(x.i) === i); if (it) it.w = it.w ? 0 : 1 }) : undefined}>{weak ? "WEAKNESS" : "STRENGTH"}</div>
              <T k={`it${i}T`} className="tt" single q={weak ? "A weakness, in a few words" : "A strength, in a few words"} />
              <ul><li><T k={`it${i}a`} as="span" q="What he does" /></li><li><T k={`it${i}b`} as="span" q="Why it matters" /></li></ul>
              <div className="pf">PROOF · <T k={`it${i}p`} as="span" single q="ONE FACT THAT PROVES IT" glue={false} /></div>
            </div>
          </Blk>) })}
      </div>
      <Sign handle={false} color="#6b6458" style={{ position: "absolute", right: 40, bottom: 18 }} />
    </div>
  )
}

/* ── page 3: on the pitch ── */
function filmDot(d: Dot, p: Pt): ReactNode {
  if (d.t === "opp") return <circle cx={p[0]} cy={p[1]} r={8} fill="#e5202a" stroke="#fff" strokeWidth={1.8} />
  const key = d.t === "key"
  return <g><circle cx={p[0]} cy={p[1]} r={key ? 10 : 8} fill="var(--bg)" stroke="#fff" strokeWidth={2} />{d.num && <text x={p[0]} y={p[1] + 3.4} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={key ? 9.5 : 7.5} fill="#fff">{d.num}</text>}{d.name && <Label p={p} d={d} text={d.name} size={10} gap={14} />}</g>
}
function OnThePitch() {
  const P = usePage()
  const rt = useRatings()
  const A = Attributes({})
  const role = P.doc.f._role || "MID"
  const bars = A.bars
  return (
    <div className="pa body p3">
      <Head n={3} title="ON THE PITCH" />
      <div className="pa-in">
        <Blk id="film" label="Film notes" className="pa-film">
          <Sec n="01" label={<>FILM NOTES · <T k="filmV" as="span" single q="V OPPONENT" glue={false} /></>} />
          <div className="two">{[1, 2].map(i => <div key={i}>
            <div className="fp"><Pitch k={`f${i}`} w={352} h={200} look={{ turf: "#2d6a3d", stripes: 0, lines: "rgba(255,255,255,0.6)", lineW: 1.4, radius: 8, arcs: false }} dot={filmDot} addType="us" hint={false}
              arrow={a => a.kind === "run" ? { color: "#fff", width: 2, dash: "5 4", head: true } : { color: "#d8f34a", width: 2.6, head: true }} />
              <T k={`fm${i}`} className="min" single q="0'" glue={false} /></div>
            <T k={`ft${i}`} className="tt" single q="THE MOMENT, IN A FEW WORDS" />
            <T k={`fx${i}`} className="fx" q="What happened, and what it shows" />
          </div>)}</div>
        </Blk>
        <div className="pa-mid">
          <Blk id="pattern" label="Common patterns" className="pa-pat"><Sec n="02" label="COMMON PATTERNS" /><PatternPitch k="pat" w={346} h={220} /></Blk>
          <Blk id="phases" label="Phase by phase" className="pa-phases">
            <Sec n="03" label="PHASE BY PHASE" />
            {P3_ORDER.map(id => PHASES.find(x => x.id === id)!).map(p => { const r = rt[p.id] as Rating | undefined; const n = r === "strong" ? 3 : r === "neutral" ? 2 : r ? 1 : 0; return (
              <div key={p.id} className="ph" onClick={P.edit ? () => setRating(P.set, p.id) : undefined}><span>{p.name.replace("set plays", "set pieces")}</span>
                <i className="bx">{[0, 1, 2].map(j => <i key={j} className={j < n ? r : ""} />)}</i><b className={r}>{r ? RATING_NAME[r] : "?"}</b></div>) })}
          </Blk>
        </div>
        <Blk id="attrs" label="Attributes" className="pa-attrs"><Sec n="04" label="ATTRIBUTES">{A.toggle}</Sec><div className={`cols r-${role}`}>{bars}</div></Blk>
        <Blk id="traits" label="Traits" className="pa-traits"><Sec n="05" label="TRAITS"><Chips /></Sec><T k="traits" className="tx" q="His traits, in one sentence" /></Blk>
      </div>
      <Blk id="foot3" label="Footer" className="pa-foot"><T k="src3" className="src" q="Where your film notes come from" /><Sign handle={false} color="#6b6458" /></Blk>
    </div>
  )
}

/* ── page 4: the verdict ── */
function Seal() {
  return (
    <svg className="pa-seal" width={140} height={140} viewBox="0 0 100 100">
      <defs>
        <path id="sealp" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
        <pattern id="sealdots" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="0.6" fill="rgba(0,0,0,0.22)" /></pattern>
      </defs>
      <circle cx="50" cy="50" r="49" fill="#f3e9dc" />
      <circle cx="50" cy="50" r="45" fill="none" stroke="var(--bg)" strokeWidth="0.9" strokeDasharray="2.2 1.6" />
      <text fontFamily={MONO} fontSize="6.6" fontWeight={700} letterSpacing="1.1" fill="var(--bg)"><textPath href="#sealp">RECOMMENDED · RECOMMENDED · </textPath></text>
      <circle cx="50" cy="50" r="27" fill="none" stroke="var(--bg)" strokeWidth="0.7" strokeDasharray="1.4 1.2" />
      <circle cx="50" cy="50" r="23.5" fill="var(--bg)" /><circle cx="50" cy="50" r="23.5" fill="url(#sealdots)" />
      <path d="M38,50 L46,58 L63,41" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function Verdict() {
  const P = usePage()
  return (
    <div className="pa body p4">
      <Head n={4} title="THE VERDICT" />
      <div className="pa-in">
        <Blk id="rec" label="Recommendation" className="pa-rec">
          <div className="ban"><span>RECOMMENDATION</span><T k="verdict" className="v" fit={48} q="YOUR CALL" /><T k="verdictSub" className="s" single q="What it means, in one line" /></div>
          <Seal />
        </Blk>
        <Blk id="prof" label="Profiling" className="pa-prof">
          <Sec n="01" label="PROFILING" />
          {[["best", "BEST FIT", "Where he plays best, and how"], ["alt", "ALTERNATIVE", "Where else he works"], ["beside", "BESIDE HIM", "Who he needs next to him"], ["avoid", "AVOID", "What takes him out of the game"]].map(([k, l, q]) =>
            <div key={k} className={`row ${k}`}><span>{l}</span><T k={k} q={q} /></div>)}
        </Blk>
        <div className="pa-mid2">
          <Blk id="risks" label="Risks" className="pa-risks"><span>RISKS</span><ul><li><T k="r1" as="span" q="The first risk" /></li><li><T k="r2" as="span" q="The second risk" /></li></ul></Blk>
          <Blk id="like" label="Plays like" className="pa-like">
            <Sec n="02" label="PLAYS LIKE" />
            {[1, 2].map(i => <div key={i} className="pl"><Face k={`like${i}`} name={plain(P.doc.f[`pl${i}`])} w={46} h={56} crop="head" radius={3} className="fc" /><div><T k={`pl${i}`} className="n" single q="A player he's like" /><T k={`pl${i}t`} className="t" q="What's the same, and what's different" /></div></div>)}
          </Blk>
        </div>
        <Blk id="pred" label="Prediction" className="pa-pred"><Sec n="03" label="PREDICTION" /><T k="pred" className="tx" q="Where is his game going, and why?" /></Blk>
        <Blk id="facts" label="Report facts" className="pa-facts">
          <div><span>GAMES WATCHED</span><T k="watched" single q="0" glue={false} /></div>
          <div><span>LAST SEEN</span><T k="last" single q="v Opponent" glue={false} /></div>
          <div><span>REPORT BY</span><b>@{P.handle}</b></div>
        </Blk>
      </div>
      <Sign handle={false} color="#6b6458" style={{ position: "absolute", right: 40, bottom: 18 }} />
    </div>
  )
}

function View() {
  const P = usePage()
  const p = page(P.doc)
  return p === 0 ? <Cover /> : p === 1 ? <Strengths /> : p === 2 ? <OnThePitch /> : <Verdict />
}

export const PA_CSS = `
.pa { position: relative; width: ${W}px; height: ${H}px; box-sizing: border-box; overflow: hidden; color: #fff; background: var(--bg); }
.pa .kick { position: absolute; left: 40px; right: 40px; top: 34px; display: flex; justify-content: space-between; font: 500 14px ${MONO}; letter-spacing: 2.4px; color: var(--hot); }
.pa .kick > span { display: inline-flex; align-items: center; gap: 10px; }
.pa-lines { position: absolute; left: 0; top: 0; pointer-events: none; }
.pa-lines * { fill: none; stroke: rgba(255,255,255,0.1); stroke-width: 2; }
.pa-stamp { position: absolute; right: 32px; top: 52px; }
.pa-who { position: absolute; left: 40px; top: 90px; width: 440px; }
.pa-who .pos { font: 500 15px ${MONO}; letter-spacing: 3px; color: #f3dce5; }
.pa-who .nm { font-family: ${COND}; font-weight: 800; line-height: 0.84; color: #fff; text-transform: uppercase; width: 440px; margin-top: 22px; }
.pa-who .ln { font: 500 22px/33px ${INTER}; color: #fff; }
.pa-who .ln:first-of-type { margin-top: 20px; }
.pa-one { position: absolute; left: 40px; top: 358px; width: 380px; }
.pa-one .rd-t { font: 800 48px/50px ${COND}; color: #fff; text-wrap: balance; }
.pa-kt { position: absolute; left: 40px; top: 478px; width: 360px; }
.pa.p1 .lab { font: 500 12px ${MONO}; letter-spacing: 2.4px; color: var(--hot); }
.pa-kt .it { display: flex; gap: 20px; margin-top: 14px; }
.pa-kt .it b { font: 800 30px/1 ${COND}; color: var(--hot); width: 14px; flex: none; }
.pa-kt .rd-t { font: 600 16px/22px ${INTER}; color: #fff; --q: rgba(255,255,255,0.5); }
.pa-fig { position: absolute; left: 446px; top: 206px; }
.pa-band2 { position: absolute; left: 0; right: 0; top: 712px; height: 288px; background: var(--acc); }
.pa-where { position: absolute; left: 40px; top: 22px; }
.pa-where .rd-pitch { margin: 16px 0 0 30px; }
.pa-wheel { position: absolute; left: 412px; top: 22px; }
.pa-wheel .row { display: flex; gap: 18px; margin-top: 12px; }
.pa-wheel .leg { padding-top: 6px; }
.pa-wheel .sd { font: 500 10px ${MONO}; letter-spacing: 1.8px; color: #e4cbd5; margin: 0 0 5px; }
.pa-wheel .leg > div + div .sd { margin-top: 10px; }
.pa-wheel .it { display: flex; align-items: center; gap: 8px; font: 600 13px/21px ${INTER}; color: #fff; cursor: default; }
.rd-edit .pa-wheel .it { cursor: pointer; }
.pa-wheel .it i { width: 11px; height: 11px; border-radius: 2px; display: inline-block; }
.pa.body { background: #f3ede3; color: #1b1b1f; --q: rgba(40,36,30,0.42); }
.pa-band { height: 124px; background: var(--bg); padding: 0 40px; position: relative; }
.pa-band .kick { top: 34px; left: 40px; right: 40px; }
.pa-band .kick > span:first-child { color: #fff; letter-spacing: 1.4px; }
.pa-band h1 { position: absolute; left: 40px; top: 60px; margin: 0; font: 800 54px/1 ${COND}; color: #fff; text-transform: uppercase; letter-spacing: 0.2px; }
.pa-items { padding: 40px 32px 0; }
.pa-item { display: flex; gap: 20px; padding: 0 0 12px; margin-bottom: 4px; border-bottom: 1px solid #cfc8ba; height: 152px; box-sizing: border-box; }
.pa-item + .pa-item { padding-top: 12px; }
.pa-item .tx { flex: 1; min-width: 0; padding-top: 0; }
.pa-item .kd { font: 500 10px ${MONO}; letter-spacing: 1.6px; color: var(--bg); cursor: default; }
.pa-item.weak .kd { color: #c0392b; }
.pa-item .tt { font: 700 19px/24px ${INTER}; margin-top: 4px; }
.pa-item ul { margin: 4px 0 0; padding: 0 0 0 15px; }
.pa-item li { font: 400 14px/19.5px ${INTER}; color: #2b2b2f; margin-bottom: 1px; }
.pa-item li::marker { color: var(--bg); }
.pa-item.weak li::marker { color: #c0392b; }
.pa-item li .rd-t { display: inline; }
.pa-item .pf .rd-t { white-space: nowrap; }
.pa-item .pf { margin-top: 6px; font: 500 10px ${MONO}; letter-spacing: 1.3px; color: var(--bg); text-transform: uppercase; white-space: nowrap; overflow: hidden; }
.pa-item.weak .pf { color: #c0392b; }
.pa-tile.load { position: relative; width: 236px; height: 136px; background: #e8e0cf; border-radius: 6px; overflow: hidden; flex: none; }
.pa-tile.load svg { position: absolute; left: 0; top: 0; }
.pa-tile .bar { position: absolute; left: 24px; right: 24px; top: 58px; height: 18px; background: #e9bab5; border-radius: 3px; overflow: hidden; }
.pa-tile .bar i { display: block; height: 100%; background: var(--bg); border-radius: 3px; }
.pa-tile span { position: absolute; top: 86px; font: 700 13px ${INTER}; color: #6b6458; }
.pa-tile .a { left: 24px; } .pa-tile .z { right: 24px; } .pa-tile .m { color: #c0392b; }
.pa-in { padding: 16px 40px 0; }
.pa-sec { display: flex; align-items: center; gap: 10px; }
.pa-sec > b { background: var(--bg); color: #fff; font: 500 11px ${MONO}; padding: 3px 6px; border-radius: 3px; }
.pa-sec > .sl { font: 500 13px ${MONO}; letter-spacing: 2.4px; color: var(--bg); white-space: nowrap; text-transform: uppercase; }
.pa-sec > i { flex: 1; height: 2px; background: #1b1b1f; min-width: 12px; }
.pa-film .two { display: grid; grid-template-columns: 352px 352px; column-gap: 16px; margin-top: 10px; }
.pa-film .fp { position: relative; }
.pa-film .min { position: absolute; left: 10px; top: 10px; background: #14161a; color: #fff; font: 700 14px ${INTER}; padding: 4px 9px; border-radius: 5px; --q: rgba(255,255,255,0.5); }
.pa-film .tt { font: 800 15px ${INTER}; margin-top: 8px; text-transform: uppercase; }
.pa-film .fx { font: 400 13.5px/19px ${INTER}; color: #2b2b2f; margin-top: 3px; }
.pa-mid { display: grid; grid-template-columns: 346px 346px; column-gap: 28px; margin-top: 20px; }
.pa-pat .rd-pitch { margin-top: 10px; }
.pa-phases .ph { display: flex; align-items: center; height: 36px; border-bottom: 1px solid #d8d1c3; cursor: default; }
.rd-edit .pa-phases .ph { cursor: pointer; }
.pa-phases .ph:first-of-type { margin-top: 4px; }
.pa-phases .ph span { flex: 1; font: 600 14px ${INTER}; }
.pa-phases .bx { display: inline-flex; gap: 3px; margin-right: 12px; }
.pa-phases .bx i { width: 20px; height: 9px; border-radius: 2px; background: #ddd6c8; display: inline-block; }
.pa-phases .bx i.strong { background: var(--bg); } .pa-phases .bx i.neutral { background: #d5a6b8; } .pa-phases .bx i.weak, .pa-phases .bx i.low { background: #8b8a86; }
.pa-phases .ph b { width: 60px; font: 500 10px ${MONO}; letter-spacing: 1.4px; color: #6b6458; }
.pa-phases .ph b.strong { color: var(--bg); }
.pa-attrs { margin-top: 20px; }
.pa-attrs .pl-roles button.on { background: var(--bg); border-color: var(--bg); }
.pa-attrs .cols .pl-attrs { display: grid; grid-template-columns: 346px 346px; column-gap: 28px; margin-top: 12px; }
.pa-attrs .pl-attrs .atr { height: 26px; }
.pa-attrs .pl-attrs .lab { width: 122px; font: 500 13px ${INTER}; letter-spacing: 0; color: #1b1b1f; text-transform: none; }
.pa-attrs .pl-attrs .bars i { width: 16px; }
.pa-attrs .pl-attrs .bars i.hi, .pa-traits .x { background: var(--bg); } .pa-attrs .pl-attrs b { color: #1b1b1f; } .pa-attrs .pl-attrs b.hi { color: var(--bg); }
.pa-traits { margin-top: 8px; }
.pa-traits .tx { font: 400 14px/21px ${INTER}; margin-top: 12px; }
.pa-foot { position: absolute; left: 40px; right: 40px; bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
.pa-foot .src { font: 400 11px ${INTER}; color: #6b6458; }
.pa-rec { display: flex; align-items: flex-start; gap: 44px; }
.pa-rec .ban { width: 540px; box-sizing: border-box; background: var(--bg); border-radius: 12px; padding: 12px 20px 13px; color: #fff; }
.pa-rec .ban > span { font: 500 10px ${MONO}; letter-spacing: 1.6px; color: var(--hot); }
.pa-rec .v { font-family: ${COND}; font-weight: 800; line-height: 0.95; color: #fff; text-transform: uppercase; margin-top: 4px; width: 500px; --q: rgba(255,255,255,0.5); }
.pa-rec .s { font: 500 15px ${INTER}; color: #fff; margin-top: 2px; --q: rgba(255,255,255,0.5); }
.pa-seal { margin-top: -10px; transform: rotate(-10deg); filter: drop-shadow(0 4px 10px rgba(0,0,0,0.25)); flex: none; }
.pa-prof { margin-top: 40px; }
.pa-prof .row { display: flex; gap: 0; padding: 8px 0 8px; border-bottom: 1px solid #d8d1c3; align-items: baseline; }
.pa-prof .row:first-of-type { margin-top: 6px; }
.pa-prof .row > span { width: 134px; flex: none; font: 500 11px ${MONO}; letter-spacing: 1.5px; color: var(--bg); }
.pa-prof .row.avoid > span { color: #c0392b; }
.pa-prof .row .rd-t { font: 400 15px/21px ${INTER}; }
.pa-mid2 { display: grid; grid-template-columns: 330px 360px; column-gap: 30px; margin-top: 74px; align-items: start; }
.pa-risks { background: #f7dada; border-left: 4px solid #c0392b; border-radius: 4px 12px 12px 4px; padding: 10px 18px 10px 18px; }
.pa-risks > span { font: 500 10px ${MONO}; letter-spacing: 1.6px; color: #c0392b; }
.pa-risks ul { margin: 6px 0 0; padding-left: 16px; } .pa-risks li { font: 400 14px/21px ${INTER}; color: #2b2b2f; margin-bottom: 4px; } .pa-risks li::marker { color: #c0392b; } .pa-risks li .rd-t { display: inline; }
.pa-like .pl { display: flex; gap: 8px; margin-top: 8px; }
.pa-like .fc { background: #e6dfd0; }
.pa-like .n { font: 800 22px/1 ${COND}; }
.pa-like .t { font: 400 13px/18px ${INTER}; color: #2b2b2f; margin-top: 2px; }
.pa-pred { margin-top: 28px; }
.pa-pred .tx { font: 400 17px/25px ${SERIF}; margin-top: 10px; color: #2b2b2f; }
.pa-facts { display: flex; gap: 22px; margin-top: 40px; }
.pa-facts > div { border-top: 2px solid var(--bg); padding-top: 6px; min-width: 64px; }
.pa-facts span { display: block; font: 500 9px ${MONO}; letter-spacing: 1.4px; color: #6b6458; }
.pa-facts .rd-t, .pa-facts b { font: 700 14px/20px ${INTER}; display: block; margin-top: 4px; }
`

/* ── the example: Pedri, Nº 01 ── */
const pt = (R: Region, ox: number, oy: number, w: number, h: number) => (x: number, y: number): Pt => [R[0] + ((x - ox) / w) * (R[2] - R[0]), R[1] + ((y - oy) / h) * (R[3] - R[1])]
const D = (c: (x: number, y: number) => Pt, t: string, x: number, y: number, more: Partial<Dot> = {}): Dot => { const p = c(x, y); return { id: newId(), t, x: p[0], y: p[1], ...more } }
const A = (c: (x: number, y: number) => Pt, kind: Arrow["kind"], a: [number, number], b: [number, number], more: Partial<Arrow> = {}): Arrow => ({ id: newId(), kind, a: c(...a), b: c(...b), bend: 0, ...more })

function example(): Doc {
  const d = pedriWords(blankDoc("playerAnalysis"))
  Object.assign(d.f, {
    series: "PLAYER ANALYSIS · Nº 01", posLine: "CENTRAL MIDFIELD · Nº 8", clubLine: "Barcelona · Spain", ageLine: "24 · Right foot",
    kt1: "Takes it on the half-turn, so the first press never lands.", kt2: "Slows the game when Barça need control, then breaks lines.", kt3: "Creates like a 10 from deeper: 55 chances and 8 assists in 2025/26.",
    it1T: "The half-turn", it1a: "Scans over both shoulders before the ball arrives, so he already knows where the presser is.", it1b: "Takes the first touch on his back foot, side-on, so he is facing forward without an extra touch.", it1p: "99TH PERCENTILE FOR TOUCHES AMONG MIDFIELDERS, 91% PASSING",
    it2T: "Finds the third man", it2a: "Faces up and skips the obvious option, finding the runner beyond their midfield line.", it2b: "Hides the pass with his body shape until late, which freezes the midfielder screening the lane.", it2p: "128 LINE-BREAKING PASSES IN 12 LALIGA GAMES THIS SEASON",
    it3T: "Creating from deep", it3a: "Flick moved him deeper to organise from the double pivot.", it3b: "He still plays the final pass, so defences meet it earlier than they expect.", it3p: "XA 0.49 PER 90 IN 2025/26, TOP 1% IN LALIGA",
    it4T: "Long balls into his zone", it4a: "Direct teams skip the midfield, so his best work never starts.", it4b: "He is not the one to win the first header or the second ball.", it4p: "8TH PERCENTILE FOR AERIAL DUELS",
    it5T: "Managing his load", it5a: "The level drops late in long runs of games.", it5b: "His rotation has to be planned around the big matches.", it5p: "FINISHED 23 OF HIS 59 GAMES IN 2024/25",
    filmV: "V ATHLETIC",
    fm1: "27'", ft1: "HALF-TURN PAST TWO", fx1: "Athletic's 8 steps out to press. Pedri has already scanned, so he opens his hips side-on and goes past both on the first touch.",
    fm2: "51'", ft2: "THE THIRD-MAN PASS", fx2: "He faces up between the lines and shapes to go short. The midfielder screening the lane steps across, and the pass goes past him to Raphinha's run in behind.",
    traits: "Sets the tempo, keeps the ball under pressure and breaks lines with the pass after the turn.",
    src3: "Film notes v Athletic. Attributes are your own read, 0 to 10.",
    verdict: "BUILD AROUND HIM", verdictSub: "Shape the midfield so he gets the ball between their lines.",
    best: "Left of the double pivot in a 4-2-3-1, organising play from deep.", alt: "Left 8 in a 4-3-3, or the 10 when Barça need a creator higher up.",
    beside: "A ball winner who covers the ground he doesn't, so he can stay on the ball.", avoid: "A low block that asks him to defend his own box for 90 minutes.",
    r1: "His minutes. The level drops late in long runs, so rotation has to be planned.", r2: "Long balls skip him. Direct opponents take him out of the game.",
    pl1: "Xavi", pl1t: "Same scan before the ball and the same hold on the tempo. Pedri carries more.", pl2: "Iniesta", pl2t: "Same half-turn and carry through a line. Pedri releases it earlier.",
    pred: "His game doesn't rely on pace or size, so it should age well. As the level rises and the space between the lines shrinks, a midfielder who can receive there under pressure and still play forward only becomes more valuable. Managing his minutes is the one condition. Get that right, and he is the player a title side is built around.",
    watched: "6", last: "v Athletic",
  })
  d.rows.items = [{ i: 1, w: 0 }, { i: 2, w: 0 }, { i: 3, w: 0 }, { i: 4, w: 1 }, { i: 5, w: 1 }]
  d.n.load5 = 60
  d.rows.ph = [{ p: "sp", r: "strong" }, { p: "at", r: "neutral" }, { p: "asp", r: "weak" }, { p: "dsp", r: "weak" }, { p: "sd", r: "neutral" }, { p: "dt", r: "neutral" }]
  // page 1: where he plays (pitch 70..340 × 766..942)
  const w = pt([0, 0, 105, 68], 70, 766, 270, 176)
  const z1 = w(197, 795), z2 = w(293, 855)
  d.p.where = { zones: [{ id: newId(), x: z1[0], y: z1[1], w: z2[0] - z1[0], h: z2[1] - z1[1], shape: "oval", label: "Left pocket" }], dots: [D(w, "key", 171, 871, { num: "8" }), D(w, "key", 245, 827, { num: "8" })],
    arrows: [A(w, "run", [178, 866], [237, 832]), A(w, "ball", [252, 822], [305, 810], { bend: -0.3 })], tags: [] }
  // page 2 tiles (each 236 × 136 at 32,164 + 156 n)
  const tl = (n: number) => pt(TILE, 32, 164 + n * 156, 236, 136)
  let c = tl(0); d.p.t1 = { dots: [D(c, "us", 91, 264), D(c, "key", 151, 241, { num: "8" }), D(c, "opp", 181, 228)], arrows: [A(c, "ball", [101, 260], [142, 244], { col: "acc" }), A(c, "carry", [160, 236], [210, 212], { bend: -0.2 }), A(c, "ball", [178, 227], [163, 236], { col: "mut" })], zones: [], tags: [] }
  c = tl(1); d.p.t2 = { dots: [D(c, "us", 112, 409), D(c, "key", 151, 379, { num: "8" }), D(c, "opp", 191, 358), D(c, "opp", 181, 389), D(c, "us", 222, 359)], arrows: [A(c, "ball", [120, 402], [143, 385]), A(c, "ball", [160, 375], [212, 362], { bend: -0.1 })], zones: [], tags: [] }
  c = tl(2); d.p.t3 = { dots: [D(c, "key", 96, 583, { num: "8" }), D(c, "opp", 161, 555), D(c, "opp", 191, 534), D(c, "us", 236, 508)], arrows: [A(c, "ball", [104, 575], [226, 511], { bend: -0.25 })], zones: [], tags: [] }
  c = tl(3); d.p.t4 = { dots: [D(c, "key", 171, 721, { num: "8" }), D(c, "opp", 206, 698), D(c, "us", 232, 721)], arrows: [A(c, "ball", [62, 671], [206, 690], { bend: -0.34, col: "mut" })], zones: [], tags: [] }
  d.p.t5 = { dots: [], arrows: [], zones: [], tags: [] }
  // page 3 film notes (352 × 200 at 40,168 and 408,168), full pitch
  const f1 = pt([0, 0, 105, 68], 40, 168, 352, 200), f2 = pt([0, 0, 105, 68], 408, 168, 352, 200)
  d.p.f1 = { dots: [D(f1, "us", 127, 308, { num: "21" }), D(f1, "key", 186, 278, { num: "8" }), D(f1, "opp", 216, 261), D(f1, "opp", 211, 300)], arrows: [A(f1, "run", [136, 303], [176, 283]), A(f1, "ball", [194, 270], [278, 236], { bend: -0.22 })], zones: [], tags: [] }
  d.p.f2 = { dots: [D(f2, "key", 534, 288, { num: "8" }), D(f2, "opp", 574, 270), D(f2, "us", 594, 258, { num: "10" }), D(f2, "opp", 630, 238), D(f2, "us", 670, 224, { num: "9" })], arrows: [A(f2, "run", [543, 284], [583, 264]), A(f2, "ball", [601, 254], [660, 228])], zones: [], tags: [] }
  d.p.pat2 = d.p.pat
  ROLE_ATTRS.MID.forEach((l, i) => { d.f[`atMID${i}`] = l })
  d.meta.example = true
  return d
}

export const playerAnalysis: TplDef = {
  id: "playerAnalysis", door: "player", name: "Player Analysis", mins: "~30 min",
  palettes: () => PALETTES.playerAnalysis,
  width: () => W,
  View,
  example: () => example(),
  exampleOf: "Pedri",
  pages: () => 4,
  pageNames: ["Cover", "Strengths and weaknesses", "On the pitch", "The verdict"],
  pick: (p: PickInput) => {
    const d = blankDoc("playerAnalysis")
    const pl = p.player!
    d.meta.subject = pl.name
    d.f.series = `PLAYER ANALYSIS · Nº ${String(p.issue).padStart(2, "0")}`
    d.f.name = pl.name.toUpperCase(); d.f.posLine = `${pl.pos.toUpperCase()}${pl.num ? ` · Nº ${pl.num}` : ""}`; d.f.clubLine = pl.club; d.f.ageLine = pl.age ?? ""
    d.f._role = pl.pos === "Forward" ? "ATT" : pl.pos === "Defender" || pl.pos === "Goalkeeper" ? "DEF" : "MID"
    ROLE_ATTRS[d.f._role].forEach((l, i) => { d.f[`at${d.f._role}${i}`] = l })
    d.rows[`attr${d.f._role}`] = ROLE_ATTRS[d.f._role].map((_, i) => ({ k: `at${d.f._role}${i}` }))
    d.rows.chips = [{ k: "ch1" }, { k: "ch2" }, { k: "ch3" }]
    d.rows.items = [{ i: 1, w: 0 }, { i: 2, w: 0 }, { i: 3, w: 0 }, { i: 4, w: 1 }, { i: 5, w: 1 }]
    for (const k of ["where", "t1", "t2", "t3", "t4", "t5", "f1", "f2", "pat"]) d.p[k] = { dots: [], arrows: [], zones: [], tags: [] }
    return d
  },
  fit: ["name", "verdict"],
  source: "src3",
  guide: {
    who: { title: "The player", q: "Position and number, his name, club and nationality, age and foot." },
    one: { title: "Summary", q: "Him, in one line a fan would repeat. Big on the cover.", ex: "one" },
    kt: { title: "Key thoughts", q: "Three things that make him who he is, each with a fact.", ex: "kt1" },
    where: { title: "Where he plays", q: "Drag the zone to where he plays most; drag from his dot to show where he goes." },
    wheel: { title: "Phase by phase", q: "Click a phase to rate it: Strong, Neutral, Weak or Low role. The wheel and page 3 use the same ratings." },
    phases: { title: "Phase by phase", q: "Click a phase to rate it: Strong, Neutral, Weak or Low role." },
    item1: { title: "Strength or weakness", q: "A small diagram, a title, two bullets and a proof line. Click STRENGTH to switch it to a weakness.", ex: "it1a" },
    film: { title: "Film notes", q: "Two dated moments from one game: draw each, then a caption.", ex: "fx1" },
    attrs: { title: "Attributes", q: "Your own read, 0 to 10: click a bar to score it." },
    traits: { title: "Traits", q: "Up to four trait chips and one sentence.", ex: "traits" },
    rec: { title: "Recommendation", q: "Your call in a few words, and what it means.", ex: "verdict" },
    prof: { title: "Profiling", q: "Best fit, alternative, who he needs beside him, and what to avoid.", ex: "best" },
    risks: { title: "Risks", q: "Two risks, plainly.", ex: "r1" },
    like: { title: "Plays like", q: "Two players he's like, and what's the same and different.", ex: "pl1t" },
    pred: { title: "Prediction", q: "Where his game is going, and the one condition.", ex: "pred" },
    facts: { title: "Report facts", q: "Games watched and last seen. Report by is your handle." },
  },
}
