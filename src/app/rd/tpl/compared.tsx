import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Badge, Blk, Face, Sign, Stamp, Stripe } from "../blocks"
import { blankDoc, newId, plain, type Doc, type Dot, type Pt } from "../model"
import { Label, Pitch, type Region } from "../pitch"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES, SERIF } from "../tokens"
import type { PickInput, TplDef } from "./types"

/* Compared with (image 26): two players side by side on the traits that decide the choice. Each row is your read on a
   three-step scale; whoever has more gets the tag, or LEVEL. Then how each one starts attacks, and your call. */

const W = 1180
const REGION: Region = [0, 10, 81, 58]

type Row = { i: number; a: number; b: number }
const rowsOf = (d: Doc): Row[] => (d.rows.cmp ?? []).map(r => ({ i: Number(r.i), a: Number(r.a) || 0, b: Number(r.b) || 0 }))

function Bars({ n, side, onSet }: { n: number; side: "a" | "b"; onSet?: (v: number) => void }) {
  // filled from the middle outwards: the left player's bars fill right to left
  return <span className={`cw-bars ${side}`}>{[0, 1, 2].map(j => {
    const step = side === "a" ? 3 - j : j + 1
    return <i key={j} className={step <= n ? "on" : ""} onClick={onSet ? () => onSet(step === n ? step - 1 : step) : undefined} />
  })}</span>
}

function Rows() {
  const P = usePage()
  const rows = rowsOf(P.doc)
  const A = plain(P.doc.f.a) || "Player one", B = plain(P.doc.f.b) || "Player two"
  const setV = (i: number, side: "a" | "b", v: number) => P.set(d => { const r = (d.rows.cmp ?? []).find(x => Number(x.i) === i); if (r) r[side] = v })
  return (
    <div className="cw-rows">
      {rows.map(r => {
        const tag = r.a > r.b ? "a" : r.b > r.a ? "b" : "lv"
        const asked = !r.a && !r.b
        return (
          <div key={r.i} className="cw-row">
            <div className="top">
              <Bars n={r.a} side="a" onSet={P.edit ? v => setV(r.i, "a", v) : undefined} />
              <T k={`r${r.i}`} className="tt" single q="A trait that decides it" />
              <Bars n={r.b} side="b" onSet={P.edit ? v => setV(r.i, "b", v) : undefined} />
              {P.edit && rows.length > 2 && <button className="cw-x" title="Remove this row" onClick={() => P.set(d => { d.rows.cmp = (d.rows.cmp ?? []).filter(x => Number(x.i) !== r.i) })}>×</button>}
            </div>
            <div className="why">
              <b className={`tag ${asked ? "q" : tag}`}>{asked ? "?" : tag === "a" ? A.toUpperCase() : tag === "b" ? B.toUpperCase() : "LEVEL"}</b>
              <T k={`r${r.i}t`} as="span" single q="Why, in one line" />
            </div>
          </div>
        )
      })}
      {P.edit && rows.length < 6 && <button className="cw-add" onClick={() => P.set(d => { const list = (d.rows.cmp ??= []); list.push({ i: Math.max(0, ...list.map(x => Number(x.i))) + 1, a: 0, b: 0 }) })}>+ Row</button>}
    </div>
  )
}

const cmpDot = (d: Dot, p: Pt): ReactNode => {
  if (d.t === "opp") return <circle cx={p[0]} cy={p[1]} r={12} fill="none" stroke="#857d70" strokeWidth={2.6} />
  const c = d.t === "a" ? "var(--acc)" : "var(--acc2)"
  return <g><circle cx={p[0]} cy={p[1]} r={12.5} fill={c} stroke="#fff" strokeWidth={3} />{d.name && <Label p={p} d={d} text={d.name} size={19} color={c} weight={700} shadow={false} gap={26} />}</g>
}
function Start({ n }: { n: 1 | 2 }) {
  const P = usePage()
  const side = n === 1 ? "a" : "b"
  return (
    <Blk id={`start${n}`} label={n === 1 ? "First player's start" : "Second player's start"} className={`cw-start ${side}`}>
      <div className="hd"><span className="nm">{plain(P.doc.f[side]) ? cap(plain(P.doc.f[side])) : "Player"}</span> · <T k={`how${n}`} as="span" single q="how he starts them" glue={false} /></div>
      <Pitch k={`cp${n}`} w={510} h={270} region={REGION} look={{ turf: "var(--pitch)", stripes: 0, lines: "#ffffff", lineW: 2.6, radius: 8, arcs: false }} dot={cmpDot} addType={side} hint={false} maxDots={10}
        arrow={a => ({ color: a.col === "b" || (n === 2 && a.col !== "a") ? "var(--acc2)" : "var(--acc)", width: 3, dash: a.kind === "carry" ? "8 6" : undefined, head: true })}
        tag={(t, p) => <text x={p[0]} y={p[1]} textAnchor="middle" fontFamily={INTER} fontWeight={700} fontSize={17} fill={n === 1 ? "var(--acc)" : "var(--acc2)"}>{t.text}</text>} />
    </Blk>
  )
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

function View() {
  const P = usePage()
  return (
    <div className="cw">
      <Stripe w={14} />
      <div className="cw-kick"><Badge size={26} /><span>@{P.handle.toUpperCase()} · <T k="series" as="span" single q="COMPARED WITH · Nº 01" glue={false} /></span></div>
      <Stamp size={128} className="cw-stamp" />
      <Blk id="head" label="Headline" className="cw-head">
        <T k="head" className="h" fit={76} q="THE QUESTION THIS ANSWERS" />
        <T k="vs" className="vs" single q="ONE V TWO" />
      </Blk>
      <Blk id="who" label="The two players" className="cw-who">
        <div className="pl a"><Face k="faceA" name={plain(P.doc.f.a)} w={132} h={162} /><div><T k="a" className="n" single q="PLAYER ONE" /><T k="aSub" className="s" single q="Club · position" /></div></div>
        <div className="pl b"><div><T k="b" className="n" single q="PLAYER TWO" /><T k="bSub" className="s" single q="Club · position" /></div><Face k="faceB" name={plain(P.doc.f.b)} w={132} h={162} /></div>
      </Blk>
      <Blk id="rows" label="Head to head" className="cw-h2h"><Rows /></Blk>
      <div className="cw-sec"><span>HOW THEY START ATTACKS</span><i /></div>
      <div className="cw-starts"><Start n={1} /><Start n={2} /></div>
      <Blk id="call" label="The call" className="cw-call"><span className="lab">THE CALL</span><T k="call" className="tx" q="Who, and when? Your call in two or three sentences." /></Blk>
      <div className="cw-leg">
        <span><i className="a" />{cap(plain(P.doc.f.a) || "Player one")} has the edge</span>
        <span><i className="b" />{cap(plain(P.doc.f.b) || "Player two")} has the edge</span>
        <span><i className="lv" />Level</span>
      </div>
      <Blk id="foot" label="Footer" className="cw-foot"><T k="src" className="src" q="Where your facts come from" /><Sign /></Blk>
    </div>
  )
}

export const COMPARED_CSS = `
.cw { position: relative; width: ${W}px; min-height: 1550px; box-sizing: border-box; padding: 0 66px 40px 66px; background: var(--bg); color: var(--ink); }
.cw .rd-stripe { position: absolute; left: 0; top: 0; bottom: 0; }
.cw-kick { display: flex; align-items: center; gap: 12px; padding-top: 27px; font: 500 15px ${MONO}; letter-spacing: 2.6px; color: var(--acc); }
.cw-stamp { position: absolute; right: 40px; top: 20px; }
.cw-head .h { font-family: ${COND}; font-weight: 800; line-height: 1; color: var(--acc); text-transform: uppercase; width: 900px; margin-top: 14px; }
.cw-head .vs { font: 500 18px ${MONO}; letter-spacing: 3px; color: var(--acc); margin-top: 16px; text-transform: uppercase; }
.cw-who { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 22px; padding: 0 0 18px 8px; border-bottom: 2px solid var(--ink); }
.cw-who .pl { display: flex; align-items: flex-end; gap: 20px; }
.cw-who .pl.b { text-align: right; padding-right: 8px; }
.cw-who .n { font: 800 58px/0.95 ${COND}; text-transform: uppercase; }
.cw-who .a .n { color: var(--acc); } .cw-who .b .n { color: var(--acc2); }
.cw-who .s { font: 500 17px ${INTER}; color: #57534c; margin-top: 2px; }
.cw-h2h { margin-top: 18px; }
.cw-row { position: relative; margin-bottom: 32px; }
.cw-row .top { display: grid; grid-template-columns: 1fr 290px 1fr; align-items: center; column-gap: 24px; padding: 0 197px; }
.cw-row .tt { font: 700 20px ${INTER}; text-align: center; white-space: nowrap; }
.cw-bars { display: inline-flex; gap: 6px; }
.cw-bars.a { justify-self: end; } .cw-bars.b { justify-self: start; }
.cw-bars i { width: 54px; height: 15px; border-radius: 2px; background: #e4ddcf; display: inline-block; }
.cw-bars.a i.on { background: var(--acc); } .cw-bars.b i.on { background: var(--acc2); }
.rd-edit .cw-bars i { cursor: pointer; }
.cw-row .why { display: flex; justify-content: center; align-items: center; gap: 8px; margin-top: 7px; font: 400 17px ${INTER}; color: #3a3833; }
.cw-row .tag { font: 700 13px ${MONO}; letter-spacing: 1.4px; color: #fff; padding: 3px 7px; border-radius: 3px; background: #8b8478; white-space: nowrap; }
.cw-row .tag.a { background: var(--acc); } .cw-row .tag.b { background: var(--acc2); } .cw-row .tag.q { background: #c9c2b4; }
.cw-x { position: absolute; right: 120px; top: 0; border: 0; background: none; color: #9a948a; font-size: 18px; cursor: pointer; }
.cw-add { display: block; margin: -6px auto 0; border: 1px dashed #b9b1a2; background: none; color: #6b665d; border-radius: 99px; padding: 5px 14px; font: 600 13px ${INTER}; cursor: pointer; }
.cw-sec { display: flex; align-items: center; gap: 16px; margin-top: 44px; }
.cw-sec span { font: 500 15px ${MONO}; letter-spacing: 3px; color: var(--acc); white-space: nowrap; }
.cw-sec i { flex: 1; height: 2px; background: var(--ink); }
.cw-starts { display: grid; grid-template-columns: 510px 510px; column-gap: 28px; margin-top: 22px; }
.cw-start .hd { font: 700 24px ${INTER}; margin-bottom: 12px; white-space: nowrap; }
.cw-start.a .nm { color: var(--acc); } .cw-start.b .nm { color: var(--acc2); }
.cw-start .hd .rd-t { display: inline; }
.cw-call { margin-top: 32px; }
.cw-call .lab { font: 500 15px ${MONO}; letter-spacing: 3px; color: var(--acc); }
.cw-call .tx { font: 400 30px/44px ${SERIF}; margin-top: 12px; color: var(--ink); }
.cw-leg { display: flex; gap: 28px; margin-top: 30px; font: 500 18px ${INTER}; }
.cw-leg span { display: inline-flex; align-items: center; gap: 6px; }
.cw-leg i { width: 24px; height: 24px; border-radius: 3px; display: inline-block; background: #8b8478; }
.cw-leg i.a { background: var(--acc); } .cw-leg i.b { background: var(--acc2); }
.cw-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 30px; margin-right: -26px; }
.cw-foot .src { font: 400 16px ${INTER}; color: #6b675f; }
`

/* ── the example: Bastoni v Cubarsí, Nº 02 ── */
const px = (ox: number, oy: number) => (x: number, y: number): Pt => [((x - ox) / 510) * 81, 10 + ((y - oy) / 270) * 48]
const D = (c: (x: number, y: number) => Pt, t: string, x: number, y: number, more: Partial<Dot> = {}): Dot => { const p = c(x, y); return { id: newId(), t, x: p[0], y: p[1], ...more } }

function example(): Doc {
  const d = blankDoc("compared")
  Object.assign(d.f, {
    series: "COMPARED WITH · Nº 02",
    head: "WHO PLAYS LEFT OF THE THREE?", vs: "BASTONI V CUBARSÍ",
    a: "BASTONI", aSub: "Inter · left centre-back", b: "CUBARSÍ", bSub: "Barcelona · centre-back",
    r1: "Carrying into midfield", r1t: "Steps out of the back three and beats the first presser.",
    r2: "Passing through the press", r2t: "Most passes per game in LaLiga 2025/26.",
    r3: "Defending his own box", r3t: "Both read the cross before it is hit.",
    r4: "Recovery pace", r4t: "Neither wins a long foot race.",
    r5: "Duels in the air", r5t: "Attacks the ball. Cubarsí reads it instead.",
    how1: "carries", how2: "passes",
    call: "Bastoni if the left centre-back has to start attacks by carrying. Cubarsí if he has to start them by passing. In a back three with the ball, Bastoni's carry is the thing nobody else gives you.",
    src: "Your read from watching both, on a three-step scale. Passing fact: StatMuse, LaLiga 2025/26.",
  })
  d.rows.cmp = [{ i: 1, a: 3, b: 1 }, { i: 2, a: 2, b: 3 }, { i: 3, a: 2, b: 2 }, { i: 4, a: 2, b: 2 }, { i: 5, a: 3, b: 2 }]
  const L = px(66, 935), R = px(603, 935)
  const back = (c: typeof L, ox: number) => [D(c, "b", ox + 84, 1075), D(c, "b", ox + 84, 1138)]
  const opps = (c: typeof L, ox: number) => [D(c, "opp", ox + 196, 989), D(c, "opp", ox + 196, 1056), D(c, "opp", ox + 300, 1027), D(c, "opp", ox + 300, 1104)]
  d.p.cp1 = {
    dots: [D(L, "a", 150, 1010, { name: "Bastoni", lab: "above" }), ...back(L, 66), ...opps(L, 66), D(L, "b", 425, 998)],
    arrows: [{ id: newId(), kind: "carry", a: L(166, 1002), b: L(302, 990), bend: -0.28, col: "a" }, { id: newId(), kind: "ball", a: L(313, 991), b: L(397, 1003), bend: 0, col: "a" }],
    zones: [], tags: [{ id: newId(), x: L(333, 965)[0], y: L(333, 965)[1], text: "Carries through the first line" }],
  }
  d.p.cp2 = {
    dots: [D(R, "b", 687, 1011, { name: "Cubarsí", lab: "above" }), ...back(R, 603), ...opps(R, 603), D(R, "b", 979, 1058)],
    arrows: [{ id: newId(), kind: "ball", a: R(701, 1016), b: R(964, 1055), bend: 0, col: "b" }],
    zones: [], tags: [{ id: newId(), x: R(858, 1167)[0], y: R(858, 1167)[1], text: "Passes between the lines" }],
  }
  d.meta.example = true
  return d
}

export const compared: TplDef = {
  id: "compared", door: "player", name: "Compared with", mins: "~10 min",
  palettes: () => PALETTES.micro,
  width: () => W,
  View,
  example: () => example(),
  exampleOf: "Bastoni v Cubarsí",
  pick: (p: PickInput) => {
    const d = blankDoc("compared")
    const pl = p.player!
    d.meta.subject = pl.name
    d.f.series = `COMPARED WITH · Nº ${String(p.issue).padStart(2, "0")}`
    d.f.a = pl.name.toUpperCase(); d.f.aSub = `${pl.club} · ${pl.pos.toLowerCase()}`
    d.rows.cmp = [1, 2, 3, 4, 5].map(i => ({ i, a: 0, b: 0 }))
    d.p.cp1 = { dots: [{ id: newId(), t: "a", x: 13, y: 24, name: pl.name, lab: "above" }], arrows: [], zones: [], tags: [] }
    d.p.cp2 = { dots: [], arrows: [], zones: [], tags: [] }
    return d
  },
  fit: ["head"],
  source: "src",
  guide: {
    head: { title: "Headline", q: "The question this comparison answers. It stays on one line.", ex: "head" },
    who: { title: "The two players", q: "Their names, club and position. Double-click a face to add a photo." },
    rows: { title: "Head to head", q: "Five traits that decide it. Click the bars to score each player on a three-step scale; the tag fills itself in.", ex: "r1t" },
    start1: { title: "How he starts attacks", q: "Draw how the first player starts an attack: drag from his dot to draw.", ex: "how1" },
    start2: { title: "How he starts attacks", q: "Draw how the second player starts an attack.", ex: "how2" },
    call: { title: "The call", q: "Who, and when? Two or three sentences.", ex: "call" },
    foot: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
  },
}
