import { usePage } from "../ctx"
import { Blk, Face, Sign, Stamp } from "../blocks"
import { blankDoc, plain, type Doc } from "../model"
import { T } from "../text"
import { COND, INTER, MONO, PALETTES } from "../tokens"
import type { PickInput, TplDef } from "./types"

/* Top 5 and Top 10 (images 27, 28): one template, two modes. A staircase of ranked players, the first one lit up.
   Top 10 puts 6 to 10 in a smaller "chasing pack" column. The title is two lines on purpose: "MY TOP 5" and what you rank. */

const W = 800, H = 1000
const ORD = ["1ST", "2ND", "3RD", "4TH", "5TH"]

function Row({ i, ten }: { i: number; ten: boolean }) {
  const P = usePage()
  const name = plain(P.doc.f[`n${i}`])
  return (
    <div className={`tp-row${i === 1 ? " first" : ""}`} style={ten ? { left: 40 + 20 * (i - 1), top: 290 + 128 * (i - 1) } : { left: 40 + 38 * (i - 1), top: 290 + 134 * (i - 1) }}>
      <span className="rk">{ten ? i : ORD[i - 1]}</span>
      <T k={`n${i}`} className="nm" fit={ten ? 46 : 56} q="PLAYER" />
      <Face k={`face${i}`} name={name} w={ten ? 108 : 118} h={ten ? 108 : 118} crop="head" className="ph" />
    </div>
  )
}
function Pack({ i }: { i: number }) {
  const P = usePage()
  return (
    <div className="tp-pk" style={{ top: 318 + 118 * (i - 6) }}>
      <span className="rk">{i}</span>
      <T k={`n${i}`} className="nm" fit={26} q="PLAYER" />
      <Face k={`face${i}`} name={plain(P.doc.f[`n${i}`])} w={72} h={90} crop="head" className="ph" />
    </div>
  )
}

function View() {
  const P = usePage()
  const ten = P.doc.mode === "top10"
  return (
    <div className={`tp${ten ? " tp-ten" : ""}`}>
      <div className="tp-kick">@{P.handle.toUpperCase()} · <T k="series" as="span" single q={ten ? "TOP 10 · Nº 01" : "TOP 5 · Nº 01"} glue={false} /></div>
      <Stamp size={128} className="tp-stamp" />
      <Blk id="title" label="Title" className="tp-title">
        <T k="line1" className="l" fit={86} q={ten ? "MY TOP 10" : "MY TOP 5"} />
        <T k="cat" className="l" fit={86} q="WHAT YOU RANK" />
      </Blk>
      <Blk id="list" label={ten ? "Top 5" : "The five"} className="tp-list">{[1, 2, 3, 4, 5].map(i => <Row key={i} i={i} ten={ten} />)}</Blk>
      {ten && <Blk id="pack" label="The chasing pack" className="tp-pack"><span className="lab">THE CHASING PACK</span>{[6, 7, 8, 9, 10].map(i => <Pack key={i} i={i} />)}</Blk>}
      <Sign style={{ position: "absolute", right: 32, bottom: 30 }} />
    </div>
  )
}

export const TOP_CSS = `
.tp { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--bg); color: var(--ink); }
.tp-kick { position: absolute; left: 40px; top: 36px; font: 500 13px ${MONO}; letter-spacing: 2px; color: var(--kick); }
.tp-stamp { position: absolute; left: 642px; top: 22px; }
.tp-title { position: absolute; left: 40px; top: 78px; width: 560px; }
.tp-title .l { font-family: ${COND}; font-weight: 800; line-height: 1.02; color: var(--ink); text-transform: uppercase; width: 560px; }
.tp-list { position: absolute; inset: 0; pointer-events: none; }
.tp-list > * { pointer-events: auto; }
.tp-row { position: absolute; width: 568px; height: 118px; background: var(--acc2); border-radius: 8px; display: flex; align-items: center; overflow: hidden; box-shadow: 0 6px 14px rgba(0,0,0,0.35); }
.tp-row.first { background: var(--acc); width: 620px; height: 120px; box-shadow: 0 8px 0 var(--firstsh); }
.tp-row .rk { font: 800 64px/1 ${COND}; color: var(--gold); width: 132px; flex: none; padding-left: 22px; box-sizing: border-box; }
.tp-row.first .rk { color: var(--first); }
.tp-row .nm { flex: 1; min-width: 0; font-family: ${COND}; font-weight: 800; color: #fff; text-transform: uppercase; line-height: 1; margin-left: 20px; }
.tp-row .ph { flex: none; align-self: stretch; height: auto !important; background: var(--pitch); }
.tp-row.first .ph { background: var(--first); }
.tp-ten .tp-row { width: 404px; height: 108px; }
.tp-ten .tp-row.first { width: 430px; height: 116px; }
.tp-ten .tp-row .rk { font-size: 54px; width: 84px; padding-left: 16px; }
.tp-ten .tp-row .nm { margin-left: 0; }
.tp-pack .lab { position: absolute; left: 548px; top: 291px; font: 500 11px ${MONO}; letter-spacing: 2.4px; color: var(--packr); }
.tp-pk { position: absolute; left: 548px; width: 212px; height: 92px; border: 1px solid var(--pack); border-radius: 6px; box-sizing: border-box; display: flex; align-items: center; overflow: hidden; }
.tp-pk .rk { font: 700 30px ${COND}; color: var(--packr); width: 50px; flex: none; text-align: center; }
.tp-pk .nm { flex: 1; min-width: 0; font-family: ${COND}; font-weight: 800; color: var(--packn); text-transform: uppercase; line-height: 1; text-align: center; }
.tp-pk .ph { flex: none; align-self: flex-end; }
.tp-row .ph svg, .tp-pk .ph svg { transform: scale(0.9); transform-origin: 50% 100%; }
`

function example(mode: string): Doc {
  const d = blankDoc("top")
  d.mode = mode || "top5"
  const ten = d.mode === "top10"
  const names = ten ? ["PEDRI", "DE JONG", "VITINHA", "RICE", "WIRTZ", "FERMÍN", "MUSIALA", "GAVI", "KIMMICH", "BERNAL"] : ["PEDRI", "DE JONG", "FERMÍN", "GAVI", "BERNAL"]
  names.forEach((n, i) => { d.f[`n${i + 1}`] = n })
  Object.assign(d.f, { series: ten ? "TOP 10 · Nº 03" : "TOP 5 · Nº 02", line1: ten ? "MY TOP 10" : "MY TOP 5", cat: "MIDFIELDERS" })
  d.meta.example = true
  return d
}

export const top: TplDef = {
  id: "top", door: "player", name: "Top 5 and Top 10", mins: "~1 min",
  nameOf: d => { const cat = plain(d.f.cat).toLowerCase(); return `${d.mode === "top10" ? "Top 10" : "Top 5"}${cat ? " " + cat : ""}` },
  modes: [{ id: "top5", name: "Top 5" }, { id: "top10", name: "Top 10" }],
  palettes: () => PALETTES.top,
  width: () => W,
  View,
  example,
  exampleOf: "My top midfielders",
  pick: (p: PickInput, mode: string) => {
    const d = blankDoc("top")
    d.mode = mode || "top5"
    const ten = d.mode === "top10"
    d.f.series = `${ten ? "TOP 10" : "TOP 5"} · Nº ${String(p.issue).padStart(2, "0")}`
    d.f.line1 = ten ? "MY TOP 10" : "MY TOP 5"
    if (p.player) { d.f.n1 = p.player.name.toUpperCase(); d.meta.subject = p.player.name; d.f.cat = p.player.pos === "Forward" ? "FORWARDS" : p.player.pos === "Defender" ? "DEFENDERS" : p.player.pos === "Goalkeeper" ? "GOALKEEPERS" : "MIDFIELDERS" }
    return d
  },
  fit: ["line1", "cat"],
  guide: {
    title: { title: "Title", q: "Two lines: MY TOP 5 (or 10), then what you rank. Each stays on one line.", ex: "cat" },
    list: { title: "The ranking", q: "Type a name on each row. Double-click a face to add his photo.", ex: "n1" },
    pack: { title: "The chasing pack", q: "Six to ten, smaller.", ex: "n6" },
  },
}
