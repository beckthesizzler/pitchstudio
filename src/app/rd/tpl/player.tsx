import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Badge, Blk, Face, Sign, Stamp, Stripe } from "../blocks"
import { blankDoc, newId, plain, type Doc, type Dot, type Pt } from "../model"
import { Label, Pitch } from "../pitch"
import { T } from "../text"
import { COND, HAND, INTER, MONO, PALETTES, type Pal } from "../tokens"
import type { PickInput, TplDef } from "./types"

/* A Player: the one-page Player Report (image 24) and the Player Card made from it in one click (image 25).
   Both read the same words, so the card is never filled in separately. Attribute bars are your own read, 0 to 10. */

export const ROLES = ["ATT", "MID", "DEF"] as const
export const ROLE_ATTRS: Record<string, string[]> = {
  ATT: ["Finishing", "Movement in behind", "Dribbling", "Link play", "Pressing from the front", "Aerial ability"],
  MID: ["Press resistance", "Passing range", "Vision", "Ball carrying", "Ball winning", "Aerial ability"],
  DEF: ["Defending his own box", "Recovery pace", "Duels in the air", "Passing through the press", "Carrying into midfield", "Reading the game"],
}

/** The attribute rows for the chosen role (ATT, MID or DEF), with ATT/MID/DEF to switch */
export function Attributes({ dark }: { dark?: boolean }) {
  const P = usePage()
  const role = P.doc.f._role || "MID"
  const rows = P.doc.rows[`attr${role}`] ?? ROLE_ATTRS[role].map((_, i) => ({ k: `at${role}${i}` }))
  return {
    toggle: <span className="pl-roles">{ROLES.map(r => <button key={r} className={r === role ? "on" : ""} onClick={P.edit ? () => P.set(d => { d.f._role = r; d.rows[`attr${r}`] ??= ROLE_ATTRS[r].map((lab, i) => { d.f[`at${r}${i}`] ??= lab; return { k: `at${r}${i}` } }) }) : undefined}>{r}</button>)}</span>,
    bars: <div className={`pl-attrs${dark ? " dark" : ""}`}>
      {rows.map((r, i) => {
        const n = typeof r.n === "number" ? r.n : undefined
        const tone = n === undefined ? "q" : n >= 8 ? "hi" : n >= 5 ? "mid" : "lo"
        return <div key={i} className="atr">
          <T k={String(r.k)} className="lab" single q={ROLE_ATTRS[role][i] ?? "Attribute"} glue={false} />
          <span className="bars">{Array.from({ length: 10 }, (_, j) => <i key={j} className={n !== undefined && j < n ? tone : ""}
            onClick={P.edit ? () => P.set(d => { const list = d.rows[`attr${role}`] ??= rows.map(x => ({ ...x })); list[i] = { ...list[i], n: list[i].n === j + 1 ? j : j + 1 } }) : undefined} />)}</span>
          <b className={tone}>{n ?? "?"}</b>
        </div>
      })}
    </div>,
  }
}

/** Trait chips: click to edit, + to add */
export function Chips({ className }: { className?: string }) {
  const P = usePage()
  const list = P.doc.rows.chips ?? []
  return <span className={`pl-chips ${className ?? ""}`}>
    {list.map((c, i) => <span key={i} className="chip"><T k={String(c.k)} as="span" single q="Trait" glue={false} />{P.edit && <button className="x" onClick={() => P.set(d => { d.rows.chips = (d.rows.chips ?? []).filter((_, j) => j !== i) })}>×</button>}</span>)}
    {P.edit && list.length < 4 && <button className="add" title="Add a trait" onClick={() => P.set(d => { (d.rows.chips ??= []).push({ k: "ch" + newId().slice(0, 5) }) })}>{list.length >= 3 ? "+" : "+ Trait"}</button>}
  </span>
}

/** The player's card on the report: his photo on his colours, his name and number down the side */
function PhotoCard() {
  const P = usePage()
  const name = plain(P.doc.f.name)
  return (
    <div className="pl-card">
      <div className="in">
        <Face k="face" name={name} w={104} h={150} className="fc" />
        <div className="spine"><span className="no">Nº {plain(P.doc.f.shirt).replace(/^Nº\s*/, "") || "?"}</span><span className="pr">PLAYER REPORT</span></div>
        <div className="band">{name || "NAME"}</div>
      </div>
    </div>
  )
}

const patDot = (d: Dot, p: Pt): ReactNode => {
  if (d.t === "key") return <g><circle cx={p[0]} cy={p[1]} r={9.5} fill="var(--acc)" stroke="#fff" strokeWidth={2.4} />{d.num && <text x={p[0]} y={p[1] + 3.6} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={9.5} fill="#fff">{d.num}</text>}</g>
  if (d.t === "step") return <g><circle cx={p[0]} cy={p[1]} r={7.5} fill="#d8f34a" stroke="#1b1b1f" strokeWidth={1} /><text x={p[0]} y={p[1] + 3.4} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={9.5} fill="#1b1b1f">{d.num}</text>{d.name && <Label p={p} d={{ ...d, lab: d.lab ?? "right" }} text={d.name} size={10.5} gap={13} />}</g>
  return <g><circle cx={p[0]} cy={p[1]} r={5} fill="rgba(255,255,255,0.75)" stroke="rgba(0,0,0,0.25)" />{d.name && <Label p={p} d={d} text={d.name} size={10} gap={10} />}</g>
}

export function PatternPitch({ k, w, h }: { k: string; w: number; h: number }) {
  return <Pitch k={k} w={w} h={h} look={{ turf: "#2c6a3d", stripes: 0, lines: "rgba(255,255,255,0.55)", lineW: 1.3, radius: 8, arcs: false }} dot={patDot} addType="us" maxDots={22} hint={false}
    arrow={a => a.kind === "run" ? { color: "#fff", width: 1.6, dash: "4 3", head: true } : { color: "#d8f34a", width: 2, head: true }}
    zone={(_, b) => <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w / 2} ry={b.h / 2} fill="rgba(140,175,60,0.55)" />}
    over={<div className="pl-patleg"><i className="p" />Pass<i className="r" />Run</div>} />
}

function SecHead({ n, label, children }: { n: string; label: string; children?: ReactNode }) {
  return <div className="pl-sec"><b>{n}</b><span className="sl">{label}</span><i />{children}</div>
}

function ReportView() {
  const P = usePage()
  const A = Attributes({})
  return (
    <div className="pr">
      <Stripe w={8} split={0.5} />
      <div className="pr-top"><span className="h"><Badge size={24} />@{P.handle.toUpperCase()}</span><T k="rep" className="r" single q="PLAYER REPORT · Nº 01" /></div>
      <Blk id="head" label="The player" className="pr-head">
        <PhotoCard />
        <Stamp size={78} className="pr-stamp" />
        <div className="who">
          <T k="name" className="pr-name" fit={90} q="NAME" />
          <T k="full" className="pr-full" single q="FULL NAME · NATIONALITY" />
          <div className="facts">
            {[["club", "CLUB", "Club"], ["pos", "POSITION", "Position"], ["age", "AGE", "Age"], ["foot", "FOOT", "Foot"], ["height", "HEIGHT", "Height"], ["shirt", "SHIRT", "Nº"]].map(([k, l, q]) => <div key={k}><span>{l}</span><T k={k} single q={q} glue={false} /></div>)}
          </div>
          <div className="pr-one"><span>IN ONE LINE</span><T k="one" single q="Him, in one line" /></div>
        </div>
      </Blk>
      <Blk id="obs" label="Key observations and traits" className="pr-obs">
        <SecHead n="01" label="KEY OBSERVATIONS AND TRAITS"><Chips /></SecHead>
        {[1, 2, 3].map(i => <div key={i} className="ob"><b>{i}</b><T k={`obs${i}`} q={["What does the team run through him?", "How is he used, and what does he still do?", "What does he do without the ball?"][i - 1]} /></div>)}
      </Blk>
      <Blk id="sw" label="Strengths and weaknesses" className="pr-sw">
        <SecHead n="02" label="STRENGTHS AND WEAKNESSES" />
        <div className="cols">
          {(["s", "w"] as const).map(side => <div key={side} className={`col ${side}`}>
            <h4><i>{side === "s" ? "+" : "−"}</i>{side === "s" ? "STRENGTHS" : "WEAKNESSES"}</h4>
            {[1, 2, 3].map(i => <div key={i} className="it">
              <div className="t"><T k={`${side}${i}T`} single q={side === "s" ? "A strength" : "A weakness"} glue={false} /><T k={`${side}${i}tag`} className="tag" single q="Tag" glue={false} /></div>
              <T k={`${side}${i}`} className="tx" q="What it looks like, with one fact as proof" />
            </div>)}
          </div>)}
        </div>
      </Blk>
      <div className="pr-bottom">
        <Blk id="pattern" label="Common patterns" className="pr-pat"><SecHead n="03" label="COMMON PATTERNS" /><PatternPitch k="pat" w={346} h={190} /></Blk>
        <div className="right">
          <Blk id="attrs" label="Attributes" className="pr-att"><SecHead n="04" label="ATTRIBUTES">{A.toggle}</SecHead>{A.bars}<p className="read">My own read, 0 to 10.</p></Blk>
          <Blk id="pred" label="Prediction" className="pr-pred">
            <SecHead n="05" label="PREDICTION"><span className="verdict"><small>VERDICT</small><T k="verdict" as="span" single q="YOUR CALL" glue={false} /></span></SecHead>
            <T k="pred" className="tx" q="Where is his game going, and why?" />
          </Blk>
        </div>
      </div>
      <Blk id="foot" label="Footer" className="pr-foot"><T k="src" className="src" q="Sources: where your facts come from" /><Sign handle={false} /></Blk>
    </div>
  )
}

function CardView() {
  const P = usePage()
  const A = Attributes({ dark: true })
  const sub = [plain(P.doc.f.club), plain(P.doc.f.pos), plain(P.doc.f.age)].filter(Boolean).join(" · ").toUpperCase()
  return (
    <div className="pc">
      <div className="pc-kick"><Badge size={24} />@{P.handle.toUpperCase()} · <T k="cardNo" as="span" single q="PLAYER CARD · Nº 01" /></div>
      <T k="name" className="pc-name" fit={162} q="NAME" />
      <div className="pc-sub">{sub || (P.edit ? "CLUB · POSITION · AGE (FROM THE REPORT)" : "")}</div>
      <Stamp size={112} className="pc-stamp" />
      <Blk id="photo" label="Photo" className="pc-fig"><Face k="face" name={plain(P.doc.f.name)} w={290} h={420} /></Blk>
      <div className="pc-right">
        <Blk id="one" label="In one line" className="pc-one"><span>IN ONE LINE</span><T k="one" single q="Him, in one line" /></Blk>
        <Blk id="chips" label="Traits"><Chips className="light" /></Blk>
        <Blk id="attrs" label="Attributes" className="pc-att"><div className="ah"><span>ATTRIBUTES</span><i />{A.toggle}</div>{A.bars}<p className="read">My own read, 0 to 10.</p></Blk>
        <Blk id="sw" label="Strength and weakness" className="pc-sw">
          <div className="s"><span>+ STRENGTH</span><T k="s1T" single q="A strength" /></div>
          <div className="w"><span>− WEAKNESS</span><T k="w1T" single q="A weakness" /></div>
        </Blk>
        <Blk id="verdict" label="Verdict" className="pc-verdict"><small>VERDICT</small><T k="verdict" as="span" single q="YOUR CALL" glue={false} /></Blk>
      </div>
      <Sign handle={false} color="#fff" style={{ position: "absolute", right: 40, bottom: 18 }} />
    </div>
  )
}

export const PLAYER_CSS = `
.pr { width: 800px; box-sizing: border-box; padding: 30px 40px 12px; position: static; }
.pr-top { display: flex; justify-content: space-between; align-items: center; }
.pr-top .h { display: inline-flex; align-items: center; gap: 10px; font: 500 14px ${MONO}; letter-spacing: 1.4px; color: var(--ink); }
.pr-top .r { font: 500 14px ${MONO}; letter-spacing: 2.2px; color: var(--acc); }
.pr-head { position: relative; display: flex; margin-top: 6px; min-height: 222px; }
.pl-card { width: 185px; height: 222px; flex: none; border-radius: 34px 10px 10px 10px; padding: 3px; box-sizing: border-box; background: linear-gradient(140deg, #f4a33a 0%, #e0245e 30%, #7b4be0 58%, #3b6cf0 80%, #f4c430 100%); }
.pl-card .in { position: relative; width: 100%; height: 100%; border-radius: 31px 8px 8px 8px; background: var(--acc); overflow: hidden; }
.pl-card .fc { position: absolute; left: 28px; top: 28px; }
.pl-card .spine { position: absolute; right: 0; top: 78px; bottom: 0; width: 22px; background: #14161a; display: flex; flex-direction: column; align-items: center; padding-top: 10px; }
.pl-card .no { writing-mode: vertical-rl; font: 800 17px ${COND}; color: #d8f34a; letter-spacing: 1px; white-space: nowrap; flex: none; margin-top: 24px; }
.pl-card .pr { writing-mode: vertical-rl; white-space: nowrap; flex: none; margin-top: auto; margin-bottom: 8px; font: 500 6px ${MONO}; color: rgba(255,255,255,0.6); letter-spacing: 1px; }
.pl-card .band { position: absolute; left: 0; right: 22px; bottom: 0; height: 40px; background: #14161a; color: #fff; font: 800 26px/40px ${COND}; padding-left: 12px; text-transform: uppercase; white-space: nowrap; overflow: hidden; }
.pr-stamp { position: absolute; left: 106px; top: -4px; }
.pr-head .who { margin-left: 3px; flex: 1; min-width: 0; }
.pr-name { font-family: ${COND}; font-weight: 800; line-height: 0.82; color: var(--acc); text-transform: uppercase; width: 520px; margin-top: 2px; }
.pr-full { margin-top: 10px; font: 500 12px ${MONO}; letter-spacing: 2.2px; color: var(--mut); text-transform: uppercase; }
.pr .facts { display: grid; grid-template-columns: 186px 186px 1fr; column-gap: 15px; margin-top: 6px; }
.pr .facts > div { border-top: 2px solid var(--ink); padding: 4px 0 3px; }
.pr .facts span { display: block; font: 500 10px/12px ${MONO}; letter-spacing: 1.5px; color: var(--mut); }
.pr .facts .rd-t { font: 600 15px/19px ${INTER}; color: var(--ink); }
.pr-one { display: flex; align-items: baseline; gap: 12px; margin-top: 6px; border: 2px dashed var(--acc); border-radius: 9px; padding: 2px 14px 3px; }
.pr-one span, .pc-one span { font: 500 10px ${MONO}; letter-spacing: 1.6px; color: var(--acc); white-space: nowrap; }
.pr-one .rd-t { font: 700 21px/26px ${HAND}; color: var(--ink); }
.pl-sec { display: flex; align-items: center; gap: 10px; }
.pl-sec > b { background: var(--acc); color: #fff; font: 500 11px ${MONO}; padding: 3px 6px; border-radius: 3px; }
.pl-sec > .sl { font: 500 13px ${MONO}; letter-spacing: 2.4px; color: var(--acc); white-space: nowrap; }
.pl-sec > i { flex: 1; height: 2px; background: var(--ink); min-width: 12px; }
.pl-chips { display: inline-flex; gap: 5px; flex-wrap: nowrap; }
.pl-chips .chip { position: relative; background: #1b1c20; color: #fff; font: 600 12px ${INTER}; padding: 5px 10px; border-radius: 99px; white-space: nowrap; --q: rgba(255,255,255,0.55); }
.pl-chips.light .chip { background: #fff; color: var(--acc); --q: rgba(165,0,68,0.5); }
.pl-chips .x { display: none; position: absolute; right: -6px; top: -6px; width: 16px; height: 16px; border-radius: 50%; border: 0; background: #ff8a80; color: #fff; font: 700 11px/16px ${INTER}; padding: 0; cursor: pointer; }
.pl-chips .chip:hover .x { display: block; }
.pl-chips .add { border: 1.5px dashed currentColor; background: none; color: var(--mut); border-radius: 99px; font: 600 12px ${INTER}; padding: 4px 10px; cursor: pointer; white-space: nowrap; flex: none; }
.pl-chips .chip .rd-t { white-space: nowrap; }
.pr-obs { margin-top: 14px; }
.pr-obs .pl-sec { margin-bottom: 6px; }
.pr-obs .ob { display: flex; gap: 14px; margin-top: 4px; }
.pr-obs .ob b { font: 800 26px/1 ${COND}; color: var(--acc); width: 16px; flex: none; margin-top: 1px; }
.pr-obs .ob .rd-t { font: 400 14px/19px ${INTER}; color: var(--ink); }
.pr-sw { margin-top: 12px; }
.pr-sw .cols { display: grid; grid-template-columns: 346px 346px; column-gap: 28px; margin-top: 8px; }
.pr-sw h4 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font: 700 14px ${INTER}; letter-spacing: 0.8px; }
.pr-sw h4 i { width: 18px; height: 18px; border-radius: 3px; background: var(--acc); color: #fff; font: 700 14px/18px ${INTER}; text-align: center; font-style: normal; }
.pr-sw .w h4 i { background: #8b8a86; }
.pr-sw .it { padding: 6px 0 6px; border-bottom: 1px solid rgba(0,0,0,0.1); }
.pr-sw .it:last-child { border-bottom: 0; }
.pr-sw .t { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.pr-sw .t > .rd-t:first-child { font: 700 14px/18px ${INTER}; color: var(--ink); }
.pr-sw .tag { font: 500 11px/15px ${MONO}; color: var(--acc); background: #f0d3de; padding: 1px 7px 2px; border-radius: 3px; white-space: nowrap; }
.pr-sw .w .tag { color: #5c5b57; background: #e5e1d8; }
.pr-sw .tx { margin-top: 2px; font: 400 13px/18px ${INTER}; color: var(--ink); width: 300px; text-wrap: balance; }
.pr-bottom { display: grid; grid-template-columns: 346px 346px; column-gap: 28px; margin-top: 8px; }
.pr-pat .rd-pitch { margin-top: 10px; }
.pl-patleg { position: absolute; left: 12px; bottom: 7px; font: 600 10px ${INTER}; color: #fff; display: flex; align-items: center; gap: 5px; pointer-events: none; }
.pl-patleg i { display: inline-block; width: 16px; height: 0; } .pl-patleg .p { border-top: 2px solid #d8f34a; } .pl-patleg .r { border-top: 2px dashed #fff; margin-left: 6px; }
.pl-roles { display: inline-flex; gap: 3px; }
.pl-roles button { font: 600 10px ${MONO}; border: 1px solid #cfcbc2; background: none; color: #8b8a86; padding: 2px 4px; border-radius: 3px; cursor: pointer; }
.pl-roles button.on { background: var(--acc); border-color: var(--acc); color: #fff; }
.pl-attrs { margin-top: 10px; }
.pl-attrs .atr { display: flex; align-items: center; height: 19px; }
.pl-attrs .lab { width: 122px; font: 500 13px ${INTER}; color: var(--ink); white-space: nowrap; overflow: hidden; }
.pl-attrs .bars { display: flex; gap: 4px; }
.pl-attrs .bars i { width: 16px; height: 9px; border-radius: 2px; background: #dfdbd2; cursor: default; }
.rd-edit .pl-attrs .bars i { cursor: pointer; }
.pl-attrs .bars i.hi { background: var(--acc); } .pl-attrs .bars i.mid { background: #1b1c20; } .pl-attrs .bars i.lo { background: #8b8a86; }
.pl-attrs b { margin-left: auto; font: 800 17px ${COND}; width: 20px; text-align: right; }
.pl-attrs b.hi { color: var(--acc); } .pl-attrs b.mid { color: var(--ink); } .pl-attrs b.lo { color: #a7a59f; } .pl-attrs b.q { color: var(--q); }
.pr-att .read { margin: 1px 0 0; font: 400 10px ${INTER}; color: var(--mut); }
.pr-pred { margin-top: 6px; }
.pr-pred .verdict { flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 7px; background: var(--acc); color: #fff; border-radius: 5px; padding: 2px 8px; }
.pr-pred .verdict small, .pc-verdict small { font: 500 9px ${MONO}; letter-spacing: 1.4px; }
.pr-pred .verdict .rd-t { font: 800 15px ${COND}; text-transform: uppercase; --q: rgba(255,255,255,0.6); }
.pr-pred .tx { margin-top: 8px; font: 400 13px/18px ${INTER}; }
.pr-foot { margin-top: 8px; display: flex; justify-content: space-between; align-items: center; }
.pr-foot .src { font: 400 11px ${INTER}; color: var(--mut); }
/* the card */
.pc { position: relative; width: 800px; height: 800px; box-sizing: border-box; padding: 30px 40px; background: var(--acc); color: #fff; overflow: hidden; --q: rgba(255,255,255,0.5); }
.pc-kick { display: flex; align-items: center; gap: 10px; font: 500 14px ${MONO}; letter-spacing: 2.4px; color: #f6d27a; }
.pc-name { margin-top: 16px; font-family: ${COND}; font-weight: 800; line-height: 0.86; color: #fff; text-transform: uppercase; width: 560px; }
.pc-sub { margin-top: 10px; font: 500 14px ${MONO}; letter-spacing: 2.6px; color: #f6d27a; }
.pc-stamp { position: absolute; right: 44px; top: 22px; }
.pc-fig { position: absolute; left: 62px; top: 348px; }
.pc-right { position: absolute; left: 392px; top: 262px; width: 368px; }
.pc-one { border: 2px dashed #f6d27a; border-radius: 9px; padding: 7px 14px 8px; }
.pc-one span { color: #f6d27a; }
.pc-one .rd-t { font: 700 20px/26px ${HAND}; color: #fff; margin-top: 1px; }
.pc-right .pl-chips { margin-top: 12px; }
.pc-att { margin-top: 14px; }
.pc-att .ah { display: flex; align-items: center; gap: 10px; } .pc-att .ah > span { font: 500 12px ${MONO}; letter-spacing: 2.4px; color: #f6d27a; } .pc-att .ah > i { flex: 1; height: 1px; background: rgba(255,255,255,0.4); }
.pc .pl-roles button { border-color: rgba(255,255,255,0.35); color: rgba(255,255,255,0.7); } .pc .pl-roles button.on { background: #f6d27a; border-color: #f6d27a; color: var(--acc); }
.pl-attrs.dark .atr { height: 27px; } .pl-attrs.dark .lab { color: #fff; width: 128px; }
.pl-attrs.dark .bars { gap: 3px; } .pl-attrs.dark .bars i { background: rgba(0,0,0,0.18); width: 16px; }
.pl-attrs.dark .bars i.hi { background: #f6d27a; } .pl-attrs.dark .bars i.mid { background: #fff; } .pl-attrs.dark .bars i.lo { background: #d892af; }
.pl-attrs.dark b { font-size: 18px; } .pl-attrs.dark b.hi { color: #f6d27a; } .pl-attrs.dark b.mid { color: #fff; } .pl-attrs.dark b.lo { color: #d892af; }
.pc-att .read { margin: 2px 0 0; font: 400 10px ${INTER}; color: rgba(255,255,255,0.6); }
.pc-sw { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
.pc-sw > div { border-radius: 6px; padding: 8px 12px 10px; }
.pc-sw .s { background: #fff; color: #14161a; } .pc-sw .w { background: rgba(255,255,255,0.18); }
.pc-sw span { display: block; font: 500 9px ${MONO}; letter-spacing: 1.4px; color: var(--acc); } .pc-sw .w span { color: #f6b3cb; }
.pc-sw .rd-t { font: 600 14px/18px ${INTER}; margin-top: 3px; } .pc-sw .s .rd-t { --q: rgba(0,0,0,0.4); }
.pc-verdict { display: inline-flex; align-items: center; gap: 10px; margin-top: 14px; background: #f6d27a; color: #14161a; border-radius: 6px; padding: 5px 12px; }
.pc-verdict small { color: var(--acc); }
.pc-verdict .rd-t { font: 800 21px ${COND}; text-transform: uppercase; --q: rgba(0,0,0,0.4); }
`

/* ── the example: Pedri ── */
export function pedriWords(d: Doc) {
  d.meta.subject = "Pedri"
  d.f = {
    ...d.f,
    rep: "PLAYER REPORT · Nº 01 · DEC 2026", cardNo: "PLAYER CARD · Nº 01",
    name: "PEDRI", full: "PEDRO GONZÁLEZ LÓPEZ · SPAIN", club: "Barcelona", pos: "Central midfield", age: "24", foot: "Right", height: "1.74 m", shirt: "Nº 8",
    one: "Plays where the press can't reach.",
    ch1: "Tempo setter", ch2: "Press-resistant", ch3: "Line-breaker",
    obs1: "Barça's possession runs through him. His touches rank in the 99th percentile of midfielders, and he still completes 91% of his passes.",
    obs2: "Flick moved him deeper to organise from the double pivot, yet he still creates like a 10: 55 chances and 8 assists in LaLiga 2025/26.",
    obs3: "Out of possession he screens passing lanes rather than winning the ball back, so the midfielder beside him has to do the tackling.",
    s1T: "Press resistance", s1tag: "Back-foot first touch", s1: "Scans before he receives and turns on his back foot, so the first presser rarely gets a touch.",
    s2T: "Breaking lines", s2tag: "Third-man pass", s2: "128 line-breaking passes in 12 LaLiga games this season, more than ten a game.",
    s3T: "Creating from deep", s3tag: "Creates from deep", s3: "His xA of 0.49 per 90 in 2025/26 was higher than 99% of LaLiga players.",
    w1T: "In the air", w1tag: "Played over", w1: "Wins few aerial duels, so direct teams can simply play over him.",
    w2T: "Winning it back", w2tag: "Needs a partner", w2: "Low defensive output. He needs a ball winner playing beside him.",
    w3T: "Minutes", w3tag: "Load managed", w3: "Finished only 23 of his 59 games in 2024/25, so his load is managed late on.",
    verdict: "BUILD AROUND HIM",
    pred: "Built on timing, not pace, so his game will age well. Barça's midfield reference for years if his minutes are managed.",
    src: "Sources: FotMob and ESPN, LaLiga 2025/26 and 2026/27 to date.",
    _role: "MID",
  }
  d.rows.chips = [{ k: "ch1" }, { k: "ch2" }, { k: "ch3" }]
  ROLE_ATTRS.MID.forEach((l, i) => { d.f[`atMID${i}`] = l })
  d.rows.attrMID = [10, 9, 9, 8, 5, 3].map((n, i) => ({ k: `atMID${i}`, n }))
  const c = (x: number, y: number): Pt => [((x - 40) / 346) * 105, ((y - 768) / 190) * 68]
  const dot = (t: string, x: number, y: number, more: Partial<Dot> = {}): Dot => { const p = c(x, y); return { id: newId(), t, x: p[0], y: p[1], ...more } }
  const arr = (kind: "ball" | "run", a: [number, number], b: [number, number], bend = 0) => ({ id: newId(), kind, a: c(...a), b: c(...b), bend })
  const z1 = c(113, 823), z2 = c(177, 867)
  d.p.pat = {
    zones: [{ id: newId(), x: z1[0], y: z1[1], w: z2[0] - z1[0], h: z2[1] - z1[1], shape: "oval" }],
    dots: [dot("us", 97, 829), dot("us", 245, 829), dot("us", 287, 879), dot("us", 97, 902), dot("us", 147, 906), dot("us", 268, 938),
      dot("key", 147, 843, { num: "8" }), dot("step", 181, 806, { num: "1", name: "Drops to receive" }), dot("step", 209, 858, { num: "2", name: "Breaks the line" }), dot("step", 176, 886, { num: "3", name: "Switch to Yamal", lab: "left" })],
    arrows: [arr("run", [174, 814], [156, 832]), arr("ball", [158, 838], [236, 829]), arr("ball", [154, 850], [200, 858], 0.1), arr("ball", [180, 894], [262, 935], 0.12)],
    tags: [],
  }
  return d
}

function playerPick(tpl: "playerReport" | "playerCard", p: PickInput): Doc {
  const d = blankDoc(tpl)
  const pl = p.player!
  d.meta.subject = pl.name
  d.f.name = pl.name.toUpperCase(); d.f.club = pl.club; d.f.pos = pl.pos; d.f.shirt = pl.num ? `Nº ${pl.num}` : ""; d.f.age = pl.age ?? ""
  d.f.full = (pl.full ?? "").toUpperCase()
  const mon = new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" }).toUpperCase()
  d.f.rep = `PLAYER REPORT · Nº ${String(p.issue).padStart(2, "0")} · ${mon}`; d.f.cardNo = `PLAYER CARD · Nº ${String(p.issue).padStart(2, "0")}`
  d.f._role = pl.pos === "Forward" ? "ATT" : pl.pos === "Defender" || pl.pos === "Goalkeeper" ? "DEF" : "MID"
  ROLE_ATTRS[d.f._role].forEach((l, i) => { d.f[`at${d.f._role}${i}`] = l })
  d.rows[`attr${d.f._role}`] = ROLE_ATTRS[d.f._role].map((_, i) => ({ k: `at${d.f._role}${i}` }))
  d.rows.chips = [{ k: "ch1" }, { k: "ch2" }, { k: "ch3" }]
  d.p.pat = { dots: [{ id: newId(), t: "key", num: pl.num, x: 46, y: 34 }], arrows: [], zones: [], tags: [] }
  return d
}

/** The Player Card, made from a Player Report in one click: the same words, the card's look */
export function cardFrom(report: Doc): Doc {
  const d = JSON.parse(JSON.stringify(report)) as Doc
  d.tpl = "playerCard"; d.mode = ""; d.pal = 0; d.hide = []; d.off = {}; d.binnedAt = null
  if (!d.f.cardNo) d.f.cardNo = (d.f.rep ?? "PLAYER CARD · Nº 01").replace(/PLAYER REPORT/, "PLAYER CARD").replace(/ · [A-Z]{3} \d{4}$/, "")
  return d
}

const guide = {
  name: { title: "Name", q: "His name, big. It stays on one line.", ex: "name" },
  head: { title: "The player", q: "Club, position, age, foot, height and shirt. Double-click the card to add his photo; it stays small.", ex: "full" },
  one: { title: "In one line", q: "Him, in one line a fan would repeat.", ex: "one" },
  obs: { title: "Key observations and traits", q: "Three numbered observations, each with a fact as proof, and up to four trait chips.", ex: "obs1" },
  obs1: { title: "Observation 1", q: "What does the team run through him?", ex: "obs1" }, obs2: { title: "Observation 2", q: "How is he used, and what does he still do?", ex: "obs2" }, obs3: { title: "Observation 3", q: "What does he do without the ball?", ex: "obs3" },
  sw: { title: "Strengths and weaknesses", q: "Three of each: a title, a tag, and what it looks like with one fact as proof.", ex: "s2" },
  pattern: { title: "Common patterns", q: "His most common move, drawn small and numbered 1, 2, 3.", },
  pat: { title: "Common patterns", q: "Drag players into place and draw the move. Tap a player to rename him." },
  attrs: { title: "Attributes", q: "Your own read, 0 to 10: click a bar to score it. ATT, MID or DEF switches the set." },
  pred: { title: "Prediction", q: "Where is his game going, and why? Then your verdict in three words.", ex: "pred" },
  verdict: { title: "Verdict", q: "Your call in a few words.", ex: "verdict" },
  src: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
}

export const playerReport: TplDef = {
  id: "playerReport", door: "player", name: "Player Report", mins: "~15 min",
  palettes: () => PALETTES.playerReport,
  width: () => 800,
  View: ReportView,
  example: () => { const d = pedriWords(blankDoc("playerReport")); d.meta.example = true; return d },
  exampleOf: "Pedri",
  pick: p => playerPick("playerReport", p),
  fit: ["name"], source: "src", guide,
  makes: { tpl: "playerCard", label: "Make the card", from: cardFrom },
}
export const playerCard: TplDef = {
  id: "playerCard", door: "player", name: "Player Card", mins: "one click",
  palettes: () => PALETTES.playerCard,
  width: () => 800,
  View: CardView,
  example: () => { const d = pedriWords(blankDoc("playerCard")); d.meta.example = true; return d },
  exampleOf: "Pedri",
  pick: p => playerPick("playerCard", p),
  fit: ["name"], guide,
}
export type { Pal }
