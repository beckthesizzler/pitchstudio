import type { ReactNode } from "react"
import { usePage } from "../ctx"
import { Blk } from "../blocks"
import { blankDoc, newId, plain, type Doc, type Dot, type Pt } from "../model"
import { Pitch } from "../pitch"
import { T } from "../text"
import { HAND, INTER, MONO, PALETTES } from "../tokens"
import { Foot, Kick } from "./idea"
import type { TplDef } from "./types"

/* Icon Grid (image 32): the four ways something can happen, on two axes. Each box has a small drawing of the move, its name,
   when to use it, and one thing to look for. The axes are read the way a map is: short to long, through the middle to round the side. */

const W = 1200, H = 1500
const CARDS = [{ n: 1, l: 130, t: 322 }, { n: 2, l: 630, t: 322 }, { n: 3, l: 130, t: 792 }, { n: 4, l: 630, t: 792 }]
const REGION: [number, number, number, number] = [0, 1, 105, 67]

const igDot = (d: Dot, p: Pt): ReactNode => d.t === "opp"
  ? <circle cx={p[0]} cy={p[1]} r={10} fill="#fff" stroke="var(--bd)" strokeWidth={2.4} />
  : <circle cx={p[0]} cy={p[1]} r={11.5} fill="var(--acc)" stroke="var(--bd)" strokeWidth={2.4} />

function Card({ n, l, t }: { n: number; l: number; t: number }) {
  const P = usePage()
  const lab = plain(P.doc.f[`c${n}l`])
  return (
    <Blk id={`c${n}`} label={plain(P.doc.f[`c${n}`]) || `Box ${n}`} className={`ig-card c${n}`} style={{ left: l, top: t }}>
      <div className="pit">
        <Pitch k={`ig${n}`} w={200} h={126} region={REGION} look={{ turf: "transparent", stripes: 0, marks: false, radius: 12, border: "var(--bd)", borderW: 4 }} dot={igDot} hint={false} maxDots={9}
          adders={[{ t: "us", label: "+ Ours" }, { t: "opp", label: "+ Theirs" }]}
          under={m => { const a = m([52.5, 1]), b = m([52.5, 67]); return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--bd)" strokeWidth={1.6} strokeDasharray="3 4" /> }}
          arrow={a => ({ color: "var(--bd)", width: 2.6, dash: a.kind === "ball" ? undefined : "7 6", head: true })} />
      </div>
      <T k={`c${n}`} className="ti" single fit={36} glue={false} q="NAME THE MOVE" />
      <p className="when"><b>Use it when</b> <T k={`c${n}u`} as="span" q="what the game looks like" /></p>
      <div className="rule" />
      <T k={`c${n}l`} className={`lb${/seen/i.test(lab) ? " seen" : ""}`} single glue={false} q="SEEN THIS SEASON" />
      <T k={`c${n}t`} className="ev" q="A real match or moment that shows it" />
    </Blk>
  )
}

function View() {
  return (
    <div className="ig">
      <Kick />
      <Blk id="head" label="Headline" className="ig-head">
        <T k="head" className="h" fit={76} q="THE NAME OF YOUR GRID" />
        <T k="sub" className="s" q="One line on how to read the two axes" />
      </Blk>
      <Blk id="axes" label="The two axes" className="ig-axes">
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
          <g stroke="var(--ink)" strokeWidth={2} fill="var(--ink)">
            <line x1={600} y1={322} x2={600} y2={1210} /><polygon points="600,308 594,324 606,324" stroke="none" /><polygon points="600,1224 594,1208 606,1208" stroke="none" />
            <line x1={126} y1={760} x2={1076} y2={760} /><polygon points="110,760 128,754 128,766" stroke="none" /><polygon points="1092,760 1074,754 1074,766" stroke="none" />
          </g>
        </svg>
        <T k="axT" className="a t" single glue={false} q="TOP AXIS" />
        <T k="axB" className="a b" single glue={false} q="BOTTOM AXIS" />
        <T k="axL" className="a l" single glue={false} q="LEFT" />
        <T k="axR" className="a r" single glue={false} q="RIGHT" />
      </Blk>
      {CARDS.map(c => <Card key={c.n} {...c} />)}
      <Blk id="take" label="Takeaway" className="ig-take"><T k="take" className="tk" q="The one rule that picks the box" /></Blk>
      <Foot />
    </div>
  )
}

export const ICON_CSS = `
.ig { position: relative; width: ${W}px; height: ${H}px; background: var(--bg); color: var(--ink); overflow: hidden; }
.ig-head { position: absolute; left: 60px; width: 1080px; top: 84px; text-align: center; }
.ig-head .h { font: 800 76px/1.05 ${INTER}; letter-spacing: -2px; color: var(--ink); }
.ig-head .s { font: 400 24px/1.35 ${INTER}; color: var(--mut); margin: 12px auto 0; max-width: 900px; text-wrap: balance; }
.ig-axes { position: absolute; left: 0; top: 0; width: ${W}px; height: 0; }
.ig-axes svg { overflow: visible; }
.ig-axes .a { position: absolute; font: 400 23px/1 ${HAND}; color: var(--ink); white-space: nowrap; }
.ig-axes .a.t { left: 400px; width: 400px; text-align: center; top: 262px; }
.ig-axes .a.b { left: 400px; width: 400px; text-align: center; top: 1236px; }
.ig-axes .a.l { left: 30px; top: 742px; }
.ig-axes .a.r { right: 30px; top: 742px; text-align: right; }
.ig-card { position: absolute; width: 440px; height: 418px; box-sizing: border-box; border: 4px solid var(--bd); border-radius: 24px; overflow: visible; background: repeating-linear-gradient(-45deg, var(--cs) 0 9px, transparent 9px 18px), var(--cc); }
.ig-card.c1 { --cc: var(--c1); } .ig-card.c2 { --cc: var(--c2); } .ig-card.c3 { --cc: var(--c3); } .ig-card.c4 { --cc: var(--c4); }
.ig-card .pit { position: absolute; left: 116px; top: 26px; width: 200px; height: 126px; }
.ig-card .ti { position: absolute; left: 20px; right: 20px; top: 168px; text-align: center; font: 700 36px/1.15 ${HAND}; color: var(--ink); }
.ig-card .when { position: absolute; left: 12px; right: 12px; top: 224px; margin: 0; text-align: center; font: 400 18px/1.45 ${INTER}; color: var(--ink); text-wrap: balance; }
.ig-card .when b { font-weight: 700; }
.ig-card .rule { position: absolute; left: 24px; right: 24px; top: 303px; border-top: 2px dashed color-mix(in srgb, var(--bd) 45%, transparent); }
.ig-card .lb { position: absolute; left: 20px; right: 20px; top: 332px; text-align: center; font: 500 11px ${MONO}; letter-spacing: 2px; color: var(--acc); text-transform: uppercase; }
.ig-card .lb.seen { color: var(--acc2); }
.ig-card .ev { position: absolute; left: 22px; right: 22px; top: 354px; text-align: center; font: 400 15px/1.5 ${INTER}; color: var(--ink); text-wrap: balance; }
.ig-take { position: absolute; left: 250px; width: 700px; top: 1306px; text-align: center; }
.ig-take .tk { font: 600 23px/1.45 ${INTER}; color: var(--ink); text-wrap: balance; }
.ig-take .tk em { font-weight: 700; }
`

/* the example: Four Ways to Beat a Press */
const cv = (ox: number, oy: number) => (x: number, y: number): Pt => [Math.round(((x - ox) / 200) * 105 * 10) / 10, Math.round((1 + ((y - oy) / 126) * 66) * 10) / 10]
const D = (c: (x: number, y: number) => Pt, t: string, x: number, y: number): Dot => { const p = c(x, y); return { id: newId(), t, x: p[0], y: p[1] } }
const A = (c: (x: number, y: number) => Pt, kind: "ball" | "run" | "carry", a: [number, number], b: [number, number], bend = 0) => ({ id: newId(), kind, a: c(a[0], a[1]), b: c(b[0], b[1]), bend })

function example(): Doc {
  const d = blankDoc("iconGrid")
  Object.assign(d.f, {
    series: "FRAMEWORKS Nº 02", tagline: "ACTION ANALYSIS · BUILD-UP",
    head: "Four Ways to Beat a Press", sub: "Every escape is short or long, through the middle or around the side.",
    axT: "Through the middle", axB: "Around the side", axL: "Short", axR: "Long",
    c1: "The Third Man", c1u: "the press goes man-to-man. The free player is always the third one.",
    c1l: "SEEN THIS SEASON", c1t: "Barça v City, 8 Dec: Olmo turns, Rodri releases Adeyemi, Fermín heads in.",
    c2: "Over the Top", c2u: "they press all-in with a high line. The space is behind them.",
    c2l: "SEEN THIS SEASON", c2t: "Madrid at Camp Nou, 25 Oct: both goals came from balls into the channels.",
    c3: "The Overload", c3u: "the press is zonal. Pull them to one side, then escape on that same side.",
    c3l: "WATCH FOR", c3t: "Four of your players within 15 metres of one touchline.",
    c4: "The Switch", c4u: "the press crowds the ball side. The far winger is left 1v1.",
    c4l: "WATCH FOR", c4t: "The far winger alone on the touchline, waiting.",
    take: "The press picks the escape for you. <em>Man-to-man? Find the third man. A high line? Go over the top.</em>",
    src: "Seen: SI (8 Dec), The Analyst (25 Oct).",
  })
  const c1 = cv(250, 352), c2 = cv(750, 352), c3 = cv(250, 822), c4 = cv(750, 822)
  d.p.ig1 = { dots: [D(c1, "us", 279, 431), D(c1, "us", 332, 390), D(c1, "us", 383, 433), D(c1, "opp", 313, 420), D(c1, "opp", 362, 409)], arrows: [A(c1, "ball", [286, 425], [324, 395]), A(c1, "ball", [340, 395], [376, 427])], zones: [], tags: [] }
  d.p.ig2 = { dots: [D(c2, "us", 776, 436), D(c2, "us", 921, 382), D(c2, "opp", 824, 417), D(c2, "opp", 843, 433), D(c2, "opp", 865, 404)], arrows: [A(c2, "run", [785, 428], [912, 384], -0.32)], zones: [], tags: [] }
  d.p.ig3 = { dots: [D(c3, "us", 275, 913), D(c3, "us", 318, 897), D(c3, "us", 308, 929), D(c3, "opp", 297, 889), D(c3, "opp", 337, 881), D(c3, "opp", 331, 919)], arrows: [A(c3, "ball", [284, 915], [300, 928]), A(c3, "ball", [318, 931], [398, 933])], zones: [], tags: [] }
  d.p.ig4 = { dots: [D(c4, "us", 781, 848), D(c4, "us", 921, 928), D(c4, "opp", 778, 874), D(c4, "opp", 810, 884), D(c4, "opp", 797, 902)], arrows: [A(c4, "run", [792, 850], [914, 918], -0.3)], zones: [], tags: [] }
  d.meta.example = true
  return d
}

export const iconGrid: TplDef = {
  id: "iconGrid", door: "idea", name: "Icon Grid", mins: "~10 min",
  palettes: () => PALETTES.iconGrid,
  width: () => W,
  View,
  example: () => example(),
  exampleOf: "Four Ways to Beat a Press",
  fit: ["head", "c1", "c2", "c3", "c4"],
  source: "src",
  guide: {
    head: { title: "Headline", q: "The name of your grid. It stays on one line.", ex: "head" },
    axes: { title: "The two axes", q: "Name the four ends: what is at the top, the bottom, the left and the right.", ex: "axT" },
    c1: { title: "Top left", q: "Draw the move, name it, say when to use it, then one thing to look for.", ex: "c1u" },
    c2: { title: "Top right", q: "Draw the move, name it, say when to use it, then one thing to look for.", ex: "c2u" },
    c3: { title: "Bottom left", q: "Draw the move, name it, say when to use it, then one thing to look for.", ex: "c3u" },
    c4: { title: "Bottom right", q: "Draw the move, name it, say when to use it, then one thing to look for.", ex: "c4u" },
    take: { title: "Takeaway", q: "The one rule that tells you which box to use.", ex: "take" },
    foot: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
  },
}
