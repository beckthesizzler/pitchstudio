import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Badge, Blk, Face, Sign, Stamp, Stripe } from "../blocks"
import { blankDoc, newId, plain, type Arrow, type Doc, type Dot, type PitchData, type Pt, type Zone } from "../model"
import { Label, Pitch, type Region } from "../pitch"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES, SERIF } from "../tokens"
import { pickXI, formation } from "../team"
import type { TplDef } from "./types"

/* Micro Breakdown (images 11 to 15): one or two actions, made in about 5 minutes. The pitch and the analysis are the main
   character; the player's face and shirt number sit small on the right. Modes keep every word: one pitch, before and
   after (two pitches), and Micro Breakdown 3's three layouts A, B and C. */

const W = 1180
type Mode = "one" | "two" | "A" | "B" | "C"
const R1: Region = [23.8, 11.35, 84.78, 56.65]
const R2: Region = [22.1, 0.2, 63.9, 45.7]
const R3: Region = [47.9, 12.3, 100.52, 55.68]

/* ── drawing the micro pitch ── */
const DOTC: Record<string, string> = { key: "var(--acc)", us: "var(--acc2)", opp: "var(--opp)", ghost: "var(--acc2)" }
function dot(d: Dot, p: Pt): ReactNode {
  if (d.t === "ball") return <circle cx={p[0]} cy={p[1]} r={5} fill="#fff" stroke="#14161a" strokeWidth={2} />
  if (d.t === "ghost") return <circle cx={p[0]} cy={p[1]} r={12} fill="none" stroke="var(--acc2)" strokeWidth={2} strokeDasharray="3.5 3" />
  const c = DOTC[d.t] ?? "var(--acc2)"
  const r = d.t === "key" ? 15 : 12
  return <g>
    {d.t === "opp" ? <circle cx={p[0]} cy={p[1]} r={r} fill="var(--oppfill)" stroke="var(--opp)" strokeWidth={2.6} />
      : <circle cx={p[0]} cy={p[1]} r={r} fill={c} stroke="#fff" strokeWidth={2.6} />}
    {d.num && d.t !== "opp" && <text x={p[0]} y={p[1] + 4.6} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={d.t === "key" ? 14 : 12.5} fill={d.t === "us" ? "var(--numink)" : "#fff"}>{d.num}</text>}
    {d.name && <Label p={p} d={d} text={d.name} size={19} weight={700} color={c} shadow={false} gap={d.t === "key" ? 28 : 25} />}
  </g>
}
const COL: Record<string, string> = { acc: "var(--acc)", acc2: "var(--acc2)", mut: "var(--opp)", gold: "var(--gold)", white: "#fff" }
const arrow = (a: Arrow) => {
  const color = COL[a.col ?? "acc"] ?? "var(--acc)"
  return a.kind === "carry" ? { color, width: 3.4, head: true } : a.kind === "run" ? { color, width: 2.6, dash: "3 5", head: true } : { color, width: 3.4, dash: "10 6", head: true }
}
const ZC: Record<string, string> = { a: "var(--zA)", b: "var(--zB)", c: "var(--zC)", d: "var(--zD)" }
function zone(z: Zone, b: { x: number; y: number; w: number; h: number }, size: { w: number; h: number }) {
  const fill = ZC[z.col ?? "a"]
  const ly = z.lab === "below" ? b.y + b.h + 24 : b.y - 12
  const tw = (z.label?.length ?? 0) * 13.6
  const lx = Math.max(tw / 2 + 8, Math.min(size.w - tw / 2 - 8, b.x + b.w / 2))
  return <g>
    {z.shape === "rect" ? <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={fill} /> : <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w / 2} ry={b.h / 2} fill={fill} />}
    {z.label && <text x={lx} y={ly} textAnchor="middle" fontFamily={MONO} fontWeight={500} fontSize={17} letterSpacing={3.4} fill={`var(--zl${z.col ?? "a"})`}>{z.label}</text>}
  </g>
}
function MicroPitch({ k, w, h, region, marks = true }: { k: string; w: number; h: number; region: Region; marks?: boolean }) {
  const P = usePage()
  return <Pitch k={k} w={w} h={h} region={region} look={{ stripes: 0, lines: "var(--plines)", lineW: 2.4, radius: 8, marks, arcs: false }} dot={dot} arrow={arrow} zone={zone} addType="us" maxDots={22}
    onPhoto={d => { if (d.t === "key") P.pickPic("face") }}
    badge={(n, p) => <g><circle cx={p[0]} cy={p[1]} r={14} fill="var(--badge)" /><text x={p[0]} y={p[1] + 5} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={14} fill="var(--badgeink)">{n}</text></g>} />
}

/* ── the legend: what each colour on the pitch means ── */
function Legend({ className }: { className?: string }) {
  const P = usePage()
  const items = (P.doc.rows.legend ?? []) as { t: string; c?: string; k: string }[]
  const sw = (t: string, c?: string) => {
    if (t === "zone") return <i className="sq" style={{ background: ZC[c ?? "a"] }} />
    if (t === "order") return <i className="ord">1</i>
    if (t === "key") return <i className="dt" style={{ background: "var(--acc)" }} />
    if (t === "team") return <i className="dt" style={{ background: "var(--acc2)" }} />
    if (t === "opp") return <i className="dt ring" />
    if (t === "pass") return <i className="ln dash" />
    if (t === "carry") return <i className="ln" />
    if (t === "counter") return <i className="ln dash mut" />
    return null
  }
  const add = () => P.set(d => { const list = (d.rows.legend ??= []); const used = list.filter(x => x.t === "zone").map(x => x.c); const c = ["a", "b", "c", "d"].find(x => !used.includes(x)) ?? "a"; const k = "lg" + Math.random().toString(36).slice(2, 7); list.push({ t: "zone", c, k }) })
  return <Blk id="legend" label="Legend" className={`mb-legend ${className ?? ""}`}>
    {items.map((it, i) => <span key={i} className="it">{sw(it.t, it.c)}<T k={it.k} as="span" single q="What it is" glue={false} />
      {P.edit && <button className="rm" title="Remove" onClick={() => P.set(d => { d.rows.legend = (d.rows.legend ?? []).filter((_, j) => j !== i) })}>×</button>}</span>)}
    {P.edit && <button className="add" onClick={add}>+ Zone key</button>}
  </Blk>
}

/* ── the numbered analysis ── */
function Analysis({ numbered = true, label = "THE ANALYSIS" }: { numbered?: boolean; label?: string }) {
  const P = usePage()
  const ks = ["a1", "a2", "a3"].filter((k, i) => i === 0 || plain(P.doc.f[k]) || (P.edit && numbered))
  return <Blk id="analysis" label="The analysis" className={`mb-ana${numbered ? "" : " para"}`}>
    <div className="lab">{label}</div>
    {numbered ? ks.map((k, i) => <div key={k} className="ln"><i>{i + 1}</i><T k={k} q={["What happens first?", "What does that open up?", "What happens next?"][i]} /></div>)
      : <p>{ks.map((k, i) => <T key={k} k={k} as="span" q={i ? "And then?" : "What happens, and why does it matter?"} />)}</p>}
  </Blk>
}

function View() {
  const P = usePage()
  const m = (P.doc.mode || "one") as Mode
  const name = plain(P.doc.f.pname) || plain(P.doc.f.head)
  const kick = (badge: boolean) => <div className="mb-kick">{badge && <Badge size={28} />}<span>@{P.handle.toUpperCase()} · <T k="series" as="span" single q="MICRO BREAKDOWN · Nº 01" /></span></div>
  const foot = <Blk id="foot" label="Footer" className="mb-foot"><T k="src" className="src" q="Where it comes from" /><Sign /></Blk>

  if (m === "one") return (
    <div className="mb one">
      <Stripe w={14} split={0.5} />
      <Blk id="head" label="Header" className="mb-head">
        {kick(true)}
        <T k="head" className="mb-title" fit={88} q="WHAT HAPPENS, IN ONE LINE" />
        <T k="sub" className="mb-sub" single q="PLAYER V OPPONENT · COMPETITION" />
        <Stamp size={124} className="mb-stamp" />
      </Blk>
      <div className="mb-row">
        <Blk id="pitch" label="Pitch" className="mb-p1"><MicroPitch k="p1" w={700} h={520} region={R1} /></Blk>
        <Blk id="player" label="Player" className="mb-who">
          <div className="top"><T k="num" className={`num${plain(P.doc.f.num).length > 1 ? " two" : ""}`} single q="8" /><div><T k="pname" className="nm" single q="NAME" /><T k="club" className="cl" single q="Club" /><T k="pos" className="cl" single q="Position" /></div></div>
          <Face k="face" name={name} w={232} h={372} className="fc" />
        </Blk>
      </div>
      <Legend />
      <Analysis />
      <Blk id="take" label="The takeaway" className="mb-take"><div className="lab">THE TAKEAWAY</div><T k="take" q="The one sentence they should remember" /></Blk>
      {foot}
    </div>
  )

  if (m === "two") return (
    <div className="mb two">
      <Stripe w={14} split={0.5} />
      <Blk id="head" label="Header" className="mb-head">
        {kick(true)}
        <T k="head" className="mb-title" fit={88} q="WHAT HAPPENS, IN ONE LINE" />
        <T k="sub" className="mb-sub" single q="PLAYER · THE TOPIC" />
        <Face k="face" name={name} w={176} h={176} round crop="head" className="mb-circle" />
      </Blk>
      <Blk id="pitches" label="Before and after" className="mb-two">
        {[1, 2].map(i => <div key={i} className="col">
          <div className="st"><b>{i}</b><T k={`t${i}`} as="span" single q={i === 1 ? "Before" : "After"} /></div>
          <T k={`d${i}`} className="sd" q="What is different here?" />
          <MicroPitch k={`p${i}`} w={510} h={555} region={R2} />
        </div>)}
      </Blk>
      <div className="mb-legrow"><Legend className="wrap" /><Stamp size={106} className="mb-stamp2" /></div>
      <Analysis numbered={false} />
      <Blk id="take" label="The takeaway" className="mb-take"><div className="lab">THE TAKEAWAY</div><T k="take" q="The one sentence they should remember" /></Blk>
      {foot}
    </div>
  )

  const why = <Blk id="why" label="Why" className="mb-why"><T k="whyL" className="lab" single q="WHY IT HAPPENS" /><T k="why" className="tx" q="The reason behind the move, in two sentences" /></Blk>
  const list = <Blk id="analysis" label="The analysis" className="mb-list">
    {m === "C" && <div className="lab">THE ANALYSIS</div>}
    {["a1", "a2", "a3"].map((k, i) => <div key={k} className="ln"><i>{i + 1}</i><T k={k} q={["What happens first?", "What does that open up?", "What happens next?"][i]} /></div>)}
  </Blk>
  if (m === "A") return (
    <div className="mb A">
      <Blk id="head" label="Header" className="mb-head">
        {kick(false)}
        <T k="head" className="mb-title" fit={126} q="THE PLAYER" />
        <T k="sub" className="mb-subA" single q="What he does, in one line" />
        <Stamp size={124} className="mb-stamp" />
      </Blk>
      <div className="mb-row">
        <Blk id="pitch" label="Pitch" className="mb-p3"><MicroPitch k="p1" w={684} h={564} region={R3} /></Blk>
        <Blk id="player" label="Player" className="mb-whoA"><T k="num" className="bignum" single q="10" /><Face k="face" name={name} w={270} h={396} className="fc" /></Blk>
      </div>
      <Legend />
      {why}
      <Blk id="analysis" label="The analysis" className="mb-cards">
        {["a1", "a2", "a3"].map((k, i) => <div key={k} className="cd"><b>{i + 1}</b><T k={k} q={["What happens first?", "What does that open up?", "What happens next?"][i]} /></div>)}
      </Blk>
      {foot}
    </div>
  )
  if (m === "B") return (
    <div className="mb B">
      <div className="mb-col">
        <T k="num" className="bignum" single q="10" />
        <div className="vname"><T k="head" fit={112} single q="THE PLAYER" /></div>
        <Face k="face" name={name} w={232} h={340} className="fc" />
      </div>
      <div className="mb-main">
        <Blk id="head" label="Header" className="mb-head">
          {kick(false)}
          <T k="bhead" className="mb-title" fit={72} q="WHAT HE DOES, IN ONE LINE" />
          <T k="chip" className="mb-chip" single q="WHERE ON THE PITCH" />
          <Stamp size={116} className="mb-stamp" />
        </Blk>
        <Blk id="pitch" label="Pitch" className="mb-p3"><MicroPitch k="p1" w={684} h={564} region={R3} /></Blk>
        <Legend />
        {why}
        {list}
        {foot}
      </div>
    </div>
  )
  return (
    <div className="mb C">
      <Blk id="head" label="Header" className="mb-head">
        {kick(false)}
        <T k="head" className="mb-title" fit={126} q="THE PLAYER" />
        <T k="sub" className="mb-chipC" single q="What he does, in one line" />
        <Stamp size={124} className="mb-stamp" />
      </Blk>
      <div className="mb-rowC">
        <Blk id="player" label="Player" className="mb-whoC"><T k="num" className="bignum" single q="10" /><Face k="face" name={name} w={312} h={460} className="fc" /></Blk>
        <div className="right">
          <div className="move">THE MOVE</div>
          <Blk id="pitch" label="Pitch" className="mb-p3"><MicroPitch k="p1" w={684} h={564} region={R3} /></Blk>
          <Legend />
          {why}
          {list}
        </div>
      </div>
      {foot}
    </div>
  )
}

export const MICRO_CSS = `
.mb { position: static; width: ${W}px; box-sizing: border-box; padding: 26px 66px 26px; color: var(--ink); --opp: #8a8478; --oppfill: transparent; --plines: #ffffff; --badge: #14161a; --badgeink: #d8f34a; --numink: #fff;
  --zA: #e1ea7d; --zB: #c9c3b6; --zC: #ecc893; --zD: #dfbcbf; --zla: var(--acc); --zlb: var(--acc2); --zlc: var(--acc); --zld: var(--acc); }
.mb-head { position: relative; }
.mb-kick { display: flex; align-items: center; gap: 12px; height: 28px; font: 500 15px ${MONO}; letter-spacing: 2.6px; color: var(--acc); white-space: nowrap; }
.mb-title { margin-top: 16px; font-family: ${COND}; font-weight: 800; line-height: 1; color: var(--acc); text-transform: uppercase; width: 900px; letter-spacing: 0.2px; }
.mb-sub { margin-top: 10px; font: 500 18px ${MONO}; letter-spacing: 3.6px; color: var(--acc); text-transform: uppercase; }
.mb-stamp { position: absolute; right: -40px; top: -4px; }
.mb-row { display: flex; gap: 40px; margin-top: 26px; align-items: flex-start; }
.mb-who { width: 348px; position: relative; height: 528px; }
.mb-who .top { display: flex; gap: 30px; align-items: flex-start; }
.mb-who .num { font: 800 252px/0.78 ${COND}; color: var(--acc); margin-top: 24px; min-width: 60px; white-space: nowrap; }
.mb-who .num.two { font-size: 170px; margin-top: 30px; letter-spacing: -4px; }
.mb-who .top > div { min-width: 0; }
.mb-who .nm { font: 800 60px/1 ${COND}; color: var(--ink); text-transform: uppercase; margin-top: 8px; }
.mb-who .cl { font: 400 17px/23px ${INTER}; color: var(--mut); }
.mb-who .fc { position: absolute; left: 40px; top: 156px; }
.mb-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 30px; margin-top: 34px; font: 400 19px ${INTER}; color: var(--ink); }
.mb-legend .it { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; position: relative; }
.mb-legend .rm { display: none; position: absolute; right: -14px; top: -8px; width: 18px; height: 18px; border-radius: 50%; border: 0; background: #14161a; color: #fff; font: 700 12px/18px ${INTER}; cursor: pointer; padding: 0; }
.mb-legend .it:hover .rm { display: block; }
.mb-legend .add { border: 1.5px dashed var(--mut); background: none; color: var(--mut); border-radius: 99px; font: 600 14px ${INTER}; padding: 4px 12px; cursor: pointer; }
.mb-legend i { display: inline-block; flex: none; }
.mb-legend .sq { width: 22px; height: 22px; border-radius: 3px; }
.mb-legend .dt { width: 22px; height: 22px; border-radius: 50%; }
.mb-legend .dt.ring { border: 2.5px solid var(--opp); box-sizing: border-box; }
.mb-legend .ord { width: 22px; height: 22px; border-radius: 50%; background: var(--badge); color: var(--badgeink); font: 800 12px/22px ${INTER}; text-align: center; font-style: normal; margin-top: 8px; }
.mb-legend .ln { width: 34px; height: 0; border-top: 3.4px solid var(--gold); }
.mb-legend .ln.dash { border-top-style: dashed; } .mb-legend .ln.mut { border-color: var(--opp); }
.mb-ana { margin-top: 62px; background: var(--card); border-radius: 14px; border-left: 8px solid var(--acc); padding: 24px 24px 26px 28px; }
.mb .lab { font: 500 15px ${MONO}; letter-spacing: 3.2px; color: var(--acc); }
.mb-ana .ln { display: flex; gap: 16px; margin-top: 14px; align-items: flex-start; }
.mb-ana .ln i { width: 32px; height: 32px; border-radius: 50%; background: var(--badge); color: var(--badgeink); font: 800 15px/32px ${INTER}; text-align: center; font-style: normal; flex: none; margin-top: 4px; }
.mb-ana .rd-t { font: 400 29px/40px ${SERIF}; color: var(--ink); letter-spacing: -0.1px; }
.mb-ana.para p { margin: 12px 0 0; font: 400 30px/42px ${SERIF}; }
.mb-ana.para p .rd-t { display: inline; } .mb-ana.para p .rd-t + .rd-t:before { content: " "; }
.mb-take { margin-top: 8px; background: var(--acc); color: #fff; border-radius: 12px; padding: 22px 26px 22px; }
.mb-take .lab { color: #f0d36b; font-size: 14px; }
.mb-take .rd-t { font: 700 26px/34px ${INTER}; margin-top: 8px; color: #fff; --q: rgba(255,255,255,0.6); }
.mb-foot { margin-top: 36px; display: flex; justify-content: space-between; align-items: center; }
.mb-foot .src { font: 400 17px ${INTER}; color: var(--mut); }
/* two pitches */
.mb.two .mb-circle { position: absolute; right: -14px; top: -6px; border: 6px solid #e8e0cf; background: #1f3a6e; box-shadow: 0 6px 14px rgba(0,0,0,0.12); }
.mb-two { display: grid; grid-template-columns: 510px 510px; gap: 27px; margin-top: 54px; }
.mb-two .st { display: flex; gap: 12px; font: 700 29px ${INTER}; color: var(--ink); align-items: baseline; }
.mb-two .st b { color: var(--acc); }
.mb-two .sd { font: 400 19px/26px ${INTER}; color: var(--mut); margin: 10px 0 14px; min-height: 26px; }
.mb-legrow { display: flex; justify-content: space-between; align-items: flex-start; margin-top: 16px; }
.mb-legrow .mb-legend { margin-top: 18px; max-width: 760px; gap: 10px 24px; }
.mb-stamp2 { margin-right: 12px; }
.mb.two .mb-ana { margin-top: -6px; }
/* Micro Breakdown 3 */
.mb.A, .mb.C { padding-top: 26px; --opp: #e9e6dd; --oppfill: transparent; --plines: rgba(255,255,255,0.32); --badge: #0b0d12; --badgeink: #ffffff; --numink: #0b0d12; --zA: rgba(165,0,68,0.5); --zB: rgba(143,180,255,0.3); --zla: var(--gold); --zlb: var(--acc2); }
.mb.A .mb-kick, .mb.C .mb-kick { color: var(--gold); }
.mb.C .mb-kick { color: #d8f34a; }
.mb.A .mb-title, .mb.C .mb-title { color: var(--ink); margin-top: 14px; width: 900px; }
.mb-subA { margin-top: 6px; font: 700 28px ${INTER}; color: var(--gold); }
.mb-p3 { flex: none; }
.mb-whoA { position: relative; width: 352px; height: 564px; }
.mb-whoA .bignum, .mb-whoC .bignum, .mb-col .bignum { font: 800 340px/0.8 ${COND}; letter-spacing: -6px; white-space: nowrap; }
.mb-whoA .bignum { color: transparent; -webkit-text-stroke: 5px var(--acc); position: absolute; left: 22px; top: 6px; }
.mb-whoA .fc { position: absolute; left: 76px; top: 216px; }
.mb.A .mb-legend { margin-top: 18px; max-width: 690px; gap: 10px 28px; }
.mb-why { display: flex; gap: 20px; align-items: baseline; margin-top: 18px; border: 1.5px solid var(--gold); border-radius: 10px; padding: 16px 20px; }
.mb-why .lab { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: var(--gold); white-space: nowrap; flex: none; }
.mb-why .tx { font: 400 19px/27px ${INTER}; color: var(--ink); }
.mb-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 0; }
.mb-cards .cd { background: #151820; border-top: 6px solid var(--gold); border-radius: 14px; padding: 18px 22px 24px; min-height: 210px; }
.mb-cards .cd b { display: block; font: 800 62px/1 ${COND}; color: var(--gold); }
.mb-cards .rd-t { font: 400 23px/32px ${SERIF}; color: var(--ink); margin-top: 14px; }
.mb.A .mb-foot { margin-top: 70px; }
/* layout B: the touchline column */
.mb.B { display: flex; padding: 0; min-height: 1380px; --opp: #8a8478; --plines: #ffffff; --badge: #14161a; --badgeink: #d8f34a; --zA: #f0d77a; --zB: #c9d3f0; --zla: var(--acc); --zlb: var(--acc2); }
.mb-col { width: 400px; flex: none; background: var(--col); position: relative; overflow: hidden; }
.mb-col .bignum { position: absolute; left: 28px; top: 66px; color: var(--num); -webkit-text-stroke: 5px var(--gold); font-size: 300px; }
.mb-col .vname { position: absolute; left: 262px; top: 980px; width: 640px; transform: rotate(-90deg); transform-origin: top left; }
.mb-col .vname .rd-t { font-family: ${COND}; font-weight: 800; line-height: 1; color: var(--colink); text-transform: uppercase; width: 640px; }
.mb-col .fc { position: absolute; left: 22px; top: 1040px; }
.mb-main { flex: 1; padding: 30px 48px 26px; min-width: 0; }
.mb.B .mb-kick { color: var(--acc); font-size: 14px; }
.mb.B .mb-title { color: var(--acc); width: 560px; margin-top: 20px; }
.mb-chip { display: inline-block; margin-top: 16px; background: var(--gold); color: #14161a; font: 700 19px ${INTER}; padding: 6px 14px; border-radius: 5px; text-transform: uppercase; }
.mb.B .mb-stamp { right: -36px; top: -6px; }
.mb.B .mb-p3 { margin-top: 28px; }
.mb.B .mb-legend { margin-top: 18px; gap: 10px 26px; }
.mb.B .mb-why { background: var(--gold); border: 0; flex-direction: column; gap: 4px; padding: 16px 18px; }
.mb.B .mb-why .lab { color: #14161a; font-size: 12px; } .mb.B .mb-why .tx { font: 700 18px/25px ${INTER}; color: #14161a; }
.mb-list { margin-top: 14px; border-top: 2px solid var(--acc); }
.mb-list .ln { display: flex; gap: 22px; padding: 16px 0; border-bottom: 1px solid rgba(0,0,0,0.12); align-items: baseline; }
.mb-list .ln:last-child { border-bottom: 0; }
.mb-list .ln i { font: 800 36px/1 ${COND}; color: var(--acc); font-style: normal; width: 28px; flex: none; }
.mb-list .rd-t { font: 400 21px/30px ${SERIF}; color: var(--ink); }
.mb.B .mb-foot { margin-top: 30px; }
/* layout C */
.mb-chipC { display: inline-block; margin-top: 8px; background: #a50044; color: #fff; font: 700 24px ${INTER}; padding: 10px 18px; border-radius: 8px; }
.mb-rowC { display: flex; gap: 0; margin-top: 14px; }
.mb.C { --zB: rgba(120,150,40,0.55); }
.mb-whoC { position: relative; width: 392px; flex: none; height: 960px; }
.mb-whoC .bignum { position: absolute; left: -34px; top: 66px; color: var(--num); font-size: 330px; }
.mb-whoC .fc { position: absolute; left: 4px; top: 466px; }
.mb.C .right { flex: 1; min-width: 0; }
.mb.C .move { font: 500 14px ${MONO}; letter-spacing: 3px; color: #d8f34a; margin: 18px 0 8px; }
.mb.C .mb-legend { margin-top: 18px; gap: 10px 26px; }
.mb.C .mb-why { background: #2a1520; border: 0; border-left: 4px solid var(--acc); flex-direction: column; gap: 4px; padding: 14px 20px; }
.mb.C .mb-why .lab { color: var(--acc); font-size: 12px; }
.mb.C .mb-list { border-top: 0; margin-top: 18px; }
.mb.C .mb-list .lab { color: #d8f34a; font-size: 14px; padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.14); }
.mb.C .mb-list .ln { border-bottom: 1px solid rgba(255,255,255,0.14); padding: 13px 0; align-items: flex-start; }
.mb.C .mb-list .ln i { width: 30px; height: 30px; border-radius: 50%; background: #d8f34a; color: #0e0f12; font: 800 15px/30px ${INTER}; text-align: center; margin-top: 2px; }
.mb.C .mb-list .rd-t { font: 400 19px/27px ${INTER}; }
.mb.C .mb-foot { margin-top: 26px; }
`

/* ── the examples ── */
const conv = (R: Region, ox: number, oy: number, w: number) => { const s = w / (R[2] - R[0]); return (x: number, y: number): Pt => [R[0] + (x - ox) / s, R[1] + (y - oy) / s] }
const D = (c: (x: number, y: number) => Pt, t: string, x: number, y: number, more: Partial<Dot> = {}): Dot => { const p = c(x, y); return { id: newId(), t, x: p[0], y: p[1], ...more } }
const A = (c: (x: number, y: number) => Pt, kind: Arrow["kind"], col: string, a: [number, number], b: [number, number], more: Partial<Arrow> = {}): Arrow => ({ id: newId(), kind, col, a: c(...a), b: c(...b), bend: 0, ...more })
const Zo = (c: (x: number, y: number) => Pt, col: string, cx: number, cy: number, rx: number, ry: number, label?: string, more: Partial<Zone> = {}): Zone => { const a = c(cx - rx, cy - ry), b = c(cx + rx, cy + ry); return { id: newId(), x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1], shape: "oval", col, label, ...more } }

function examplePedri(): Doc {
  const d = blankDoc("micro", "one")
  const c = conv(R1, 66, 212, 700)
  d.f = {
    series: "MICRO BREAKDOWN · Nº 07", head: "FREE BETWEEN THE LINES", sub: "PEDRI V ATHLETIC · LALIGA", num: "8", pname: "PEDRI", club: "Barcelona", pos: "Central midfield",
    a1: "De Jong drops beside the centre-backs, and Athletic's 8 follows him out.",
    a2: "That one step leaves the pocket behind him empty, and Pedri is already standing in it.",
    a3: "He takes the pass on the half-turn and carries into the space. Barça are through the midfield.",
    take: "When their 8 follows De Jong out, the pocket belongs to Pedri.", src: "Illustrative, not a match moment.",
    lg1: "The pocket", lg2: "Space behind", lg3: "Order", lg4: "Pedri", lg5: "Barcelona", lg6: "Athletic",
  }
  d.rows.legend = [{ t: "zone", c: "a", k: "lg1" }, { t: "zone", c: "b", k: "lg2" }, { t: "order", k: "lg3" }, { t: "key", k: "lg4" }, { t: "team", k: "lg5" }, { t: "opp", k: "lg6" }]
  d.p.p1 = {
    zones: [Zo(c, "a", 511, 447, 92, 77, "THE POCKET"), Zo(c, "b", 684, 352, 52, 62, "SPACE", { lab: "above" })],
    dots: [
      D(c, "us", 286, 271), D(c, "us", 146, 341), D(c, "ball", 163, 353), D(c, "us", 146, 601), D(c, "us", 286, 681), D(c, "us", 733, 461), D(c, "us", 726, 681),
      D(c, "ghost", 301, 423), D(c, "us", 216, 474, { name: "De Jong", num: "21" }),
      D(c, "opp", 436, 311), D(c, "opp", 566, 281), D(c, "opp", 626, 541), D(c, "opp", 456, 641), D(c, "opp", 646, 651), D(c, "opp", 340, 497, { name: "Their 8" }),
      D(c, "key", 517, 443, { name: "Pedri", num: "8" }),
    ],
    arrows: [
      A(c, "ball", "acc2", [292, 430], [232, 466], { n: 1, nt: 0.45 }),
      A(c, "ball", "acc", [233, 470], [496, 451], { n: 2, nt: 0.5 }),
      A(c, "ball", "mut", [484, 459], [354, 493]),
      A(c, "carry", "acc", [531, 434], [658, 360], { n: 3, nt: 0.55 }),
    ],
    tags: [],
  }
  return d
}

function exampleBastoni(): Doc {
  const d = blankDoc("micro", "two")
  const c1 = conv(R2, 66, 328, 510), c2 = conv(R2, 603, 328, 510)
  d.f = {
    series: "MICRO BREAKDOWN · Nº 03", head: "WHO COVERS HIS POST?", sub: "BASTONI · THE COUNTER-PRESS", pname: "Bastoni",
    t1: "Compact", d1: "Three reach the first man. His post is covered.", t2: "Spread out", d2: "He's alone, and his post is open.",
    a1: "Bastoni jumps into midfield and the ball is lost. Compact, and three of his team reach the first man to receive while his post is already covered. Spread out, and he's alone, his post is open and the counter is on.",
    take: "Bastoni can only jump when two teammates are within reach of the first man. Distance decides it, not bravery.", src: "Illustrative, not a match moment.",
    lg1: "His post", lg2: "Within reach of the first man", lg3: "Bastoni", lg4: "Inter", lg5: "Opponent", lg6: "Their counter",
  }
  d.rows.legend = [{ t: "zone", c: "c", k: "lg1" }, { t: "zone", c: "d", k: "lg2" }, { t: "key", k: "lg3" }, { t: "team", k: "lg4" }, { t: "opp", k: "lg5" }, { t: "counter", k: "lg6" }]
  const side = (c: (x: number, y: number) => Pt, ox: number, covered: boolean): PitchData => ({
    zones: [Zo(c, "c", ox + 47, 520, 40, 40, covered ? "HIS POST · COVERED" : "HIS POST · OPEN", { lab: "above" }), Zo(c, "d", ox + 400, 582, 128, 128, "WITHIN REACH")],
    dots: covered ? [
      D(c, "ghost", ox + 47, 520), D(c, "key", ox + 302, 510, { name: "Bastoni", lab: "above" }), D(c, "opp", ox + 400, 582, { name: "First man", lab: "below" }), D(c, "ball", ox + 419, 598),
      D(c, "us", ox + 460, 485), D(c, "us", ox + 364, 685), D(c, "us", ox + 59, 643), D(c, "us", ox + 24, 789), D(c, "us", ox + 476, 728),
      D(c, "opp", ox + 219, 411), D(c, "opp", ox + 168, 704), D(c, "opp", ox + 472, 801),
    ] : [
      D(c, "ghost", ox + 47, 520), D(c, "key", ox + 302, 510, { name: "Bastoni", lab: "above" }), D(c, "opp", ox + 400, 582, { name: "First man", lab: "below" }), D(c, "ball", ox + 418, 598),
      D(c, "us", ox + 476, 381), D(c, "us", ox + 72, 715), D(c, "us", ox + 243, 789), D(c, "us", ox + 24, 838), D(c, "us", ox + 476, 843),
      D(c, "opp", ox + 217, 411), D(c, "opp", ox + 182, 655), D(c, "opp", ox + 473, 801),
    ],
    arrows: covered ? [
      A(c, "ball", "acc", [ox + 61, 516], [ox + 288, 511]), A(c, "carry", "acc", [ox + 314, 520], [ox + 384, 570]),
      A(c, "carry", "acc2", [ox + 451, 500], [ox + 412, 563]), A(c, "carry", "acc2", [ox + 371, 672], [ox + 392, 600]), A(c, "carry", "acc2", [ox + 55, 628], [ox + 52, 573]),
    ] : [
      A(c, "ball", "acc", [ox + 61, 516], [ox + 288, 511]), A(c, "ball", "mut", [ox + 386, 580], [ox + 92, 560], { bend: -0.08 }), A(c, "run", "mut", [ox + 167, 640], [ox + 94, 563]),
    ],
    tags: [],
  })
  d.p.p1 = side(c1, 66, true); d.p.p2 = side(c2, 603, false)
  // the second pitch's own offsets were already applied by c2 (its origin is 603)
  d.p.p2 = side(c2, 603, false)
  return d
}

function exampleYamal(mode: "A" | "B" | "C"): Doc {
  const d = blankDoc("micro", mode)
  const c = conv(R3, 66, 268, 684)
  d.f = {
    series: "MICRO BREAKDOWN · Nº 08", head: "LAMINE YAMAL", sub: "How he beats the double team on the right", bhead: "HOW HE BEATS THE DOUBLE TEAM", chip: "THE RIGHT WING", num: "10",
    whyL: "WHY TWO GO TO HIM", why: "One against one, he beats his full-back, so teams send a midfielder to help. That second man leaves a Barça runner free.",
    a1: "Two go to him, so one Barça runner is always free. He knows which before the ball arrives.",
    a2: "His first touch goes inside, away from the full-back's strong side.",
    a3: "If the overlap and the cut inside are both blocked, Pedri is the free man for the switch.",
    src: mode === "C" ? "" : "Illustrative, not a match moment.",
    lg1: "The double team", lg2: "The free runner", lg3: "Yamal", lg4: "Barcelona", lg5: "Opponent", lg6: "Pass", lg7: "Carry",
  }
  d.rows.legend = [{ t: "zone", c: "a", k: "lg1" }, { t: "zone", c: "b", k: "lg2" }, { t: "key", k: "lg3" }, { t: "team", k: "lg4" }, { t: "opp", k: "lg5" }, ...(mode === "A" ? [{ t: "pass", k: "lg6" }, { t: "carry", k: "lg7" }] : [])]
  d.p.p1 = {
    zones: [Zo(c, "a", 458, 708, 82, 55, "TWO ON HIM", { lab: "below" }), Zo(c, "b", 316, 518, 62, 55, "FREE")],
    dots: [
      D(c, "us", 536, 378, { num: "7" }), D(c, "us", 316, 518, { num: "8", name: "Pedri", lab: "above" }), D(c, "us", 626, 518, { num: "9", name: "Raphinha", lab: "above" }), D(c, "us", 626, 754, { num: "23", name: "Right-back", lab: "right" }),
      D(c, "opp", 366, 428), D(c, "opp", 536, 518), D(c, "opp", 712, 428), D(c, "opp", 666, 598), D(c, "opp", 422, 670, { name: "Winger", lab: "left" }), D(c, "opp", 502, 708, { name: "Full-back", lab: "right" }),
      D(c, "ghost", 316, 766),
      D(c, "key", 458, 713, { num: "10", name: "Yamal", lab: "below" }), D(c, "ball", 476, 708),
    ],
    arrows: [
      A(c, "carry", "gold", [470, 700], [558, 638], { n: 1, nt: 0.55 }),
      A(c, "ball", "gold", [468, 724], [608, 760], { n: 2, nt: 0.6, bend: 0.12 }),
      A(c, "ball", "gold", [426, 684], [326, 528], { n: 3, nt: 0.5 }),
      A(c, "run", "acc2", [330, 768], [610, 760], { bend: 0.03 }),
    ],
    tags: [],
  }
  if (mode === "B") { d.p.p1.arrows.forEach(a => { if (a.col === "gold") a.col = "acc" }) }
  if (mode === "C") { d.p.p1.arrows.forEach(a => { if (a.col === "gold") a.col = "acc" }) }
  return d
}

export const micro: TplDef = {
  id: "micro", door: "match", name: "Micro Breakdown", mins: "~5 min",
  modes: [{ id: "one", name: "One pitch" }, { id: "two", name: "Before and after" }, { id: "A", name: "Layout A" }, { id: "B", name: "Layout B" }, { id: "C", name: "Layout C" }],
  palettes: mode => mode === "A" ? PALETTES.microA : mode === "B" ? PALETTES.microB : mode === "C" ? PALETTES.microC : PALETTES.micro,
  width: () => W,
  View,
  example: mode => mode === "two" ? exampleBastoni() : mode === "A" || mode === "B" || mode === "C" ? exampleYamal(mode) : examplePedri(),
  exampleOf: "Pedri v Athletic",
  pick: (p, mode) => {
    const d = blankDoc("micro", mode || "one")
    const f = p.fixture!
    const usS = p.us, xi = pickXI(usS, formation("4-3-3"))
    const key = xi[6] ?? xi[5]
    d.meta.us = usS?.team; d.meta.them = p.them?.team
    d.f.series = `MICRO BREAKDOWN · Nº ${String(p.issue).padStart(2, "0")}`
    d.f.sub = `${(key?.name ?? "PLAYER").toUpperCase()} V ${(p.them?.short ?? (f.home === usS?.team ? f.away : f.home)).toUpperCase()} · ${f.comp.toUpperCase()}`
    d.f.num = key?.num ?? ""; d.f.pname = (key?.name ?? "").toUpperCase(); d.f.club = usS?.team ?? ""; d.f.pos = ""
    d.f.lg1 = "Main zone"; d.f.lg2 = "Space"; d.f.lg3 = "Order"; d.f.lg4 = key?.name ?? "Your player"; d.f.lg5 = usS?.team ?? "Us"; d.f.lg6 = p.them?.team ?? "Opponent"
    d.rows.legend = [{ t: "order", k: "lg3" }, { t: "key", k: "lg4" }, { t: "team", k: "lg5" }, { t: "opp", k: "lg6" }]
    const base = (): PitchData => ({ dots: [
      { id: newId(), t: "key", name: key?.name ?? "", num: key?.num, x: 55, y: 34 },
      ...[[40, 20], [36, 46], [62, 16], [64, 50]].map(([x, y], i) => ({ id: newId(), t: "us", x, y, name: i === 0 ? xi[5]?.name : undefined, num: i === 0 ? xi[5]?.num : undefined }) as Dot),
      ...[[48, 26], [50, 42], [60, 30], [70, 22], [70, 46]].map(([x, y]) => ({ id: newId(), t: "opp", x, y }) as Dot),
    ], arrows: [], zones: [], tags: [] })
    d.p.p1 = base(); d.p.p2 = base()
    d.f.src = ""
    return d
  },
  fit: ["head", "bhead"],
  source: "src",
  guide: {
    head: { title: "Headline", q: "Name the action in one line. It always stays on one line.", ex: "head" },
    sub: { title: "Sub line", q: "Player v opponent, then the competition.", ex: "sub" },
    pitch: { title: "The pitch", q: "Place the players, then draw the move: drag from a player, tap an arrow to number it 1, 2, 3 so it matches your analysis.", },
    p1: { title: "The pitch", q: "Place the players, then draw the move: drag from a player, tap an arrow to number it 1, 2, 3 so it matches your analysis." },
    p2: { title: "The second pitch", q: "The same moment, done differently: before and after." },
    player: { title: "The player", q: "His shirt number and name. Double-click the face to add his photo; it stays small.", ex: "pname" },
    face: { title: "Photo", q: "Add his photo. Drag the corners to crop.", },
    legend: { title: "Legend", q: "Say what each colour and mark on the pitch means.", ex: "lg1" },
    analysis: { title: "The analysis", q: "Up to three lines, numbered like the steps on the pitch.", ex: "a1" },
    a1: { title: "Step 1", q: "What happens first?", ex: "a1" }, a2: { title: "Step 2", q: "What does that open up?", ex: "a2" }, a3: { title: "Step 3", q: "What happens next?", ex: "a3" },
    take: { title: "The takeaway", q: "One sentence they should remember.", ex: "take" },
    why: { title: "Why", q: "The reason behind the move, in two sentences.", ex: "why" },
    src: { title: "Source line", q: "Say where it comes from, or that it's illustrative.", ex: "src" },
  },
}
