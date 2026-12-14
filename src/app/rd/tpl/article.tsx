import { usePage } from "../ctx"
import { Blk } from "../blocks"
import { blankDoc, newId, plain, type Doc, type Dot } from "../model"
import { GameShot } from "../shot"
import { T } from "../text"
import { INTER, PALETTES } from "../tokens"
import { Foot, Kick } from "./idea"
import type { TplDef } from "./types"

/* Article (images 34 and 35): a piece of writing with the picture it is about. Game Shots puts two of your screenshots
   under the headline, each with its own caption. Callout sets one screenshot beside a boxed paragraph inside the text.
   Both are the same words: a headline, a subtitle, up to three paragraphs, and the shots. */

const W = 1200

function Paras({ callout }: { callout: boolean }) {
  const P = usePage()
  const show = (k: string) => P.edit || !!plain(P.doc.f[k])
  return <>
    <Blk id="p1" label="First paragraph" className="ar-p"><T k="p1" className="tx" q="Start with the idea: a bold lead-in, then the point" /></Blk>
    {callout && (
      <Blk id="callout" label="Callout" className="ar-co">
        <div className="bx">
          <T k="co" className="tx" q="The part worth boxing: say it, then point at the shot" />
          <GameShot k="gs3" w={400} h={250} n={1} />
        </div>
        <T k="coCap" className="cap" single glue={false} q="A caption for the shot" optional />
      </Blk>
    )}
    {show("p2") && <Blk id="p2" label="Second paragraph" className="ar-p"><T k="p2" className="tx" q="The next point, with a bold lead-in" /></Blk>}
    {(callout || show("p3")) && <Blk id="p3" label="Third paragraph" className="ar-p"><T k="p3" className="tx" q="The last point, or what to try next" optional={!callout} /></Blk>}
  </>
}

function View() {
  const P = usePage()
  const callout = P.doc.mode === "callout"
  return (
    <div className={`ar ${callout ? "ar-c" : "ar-s"}${P.doc.hide.includes("head") && P.doc.hide.includes("dek") ? " nohead" : ""}`}>
      <Kick />
      <Blk id="head" label="Headline" className="ar-head"><T k="head" className="h" q="Your headline: the point, in one sentence" /></Blk>
      <Blk id="dek" label="Subtitle" className="ar-dek"><T k="dek" className="tx" q="What you have to know: the point in two sentences" /></Blk>
      {!callout && (
        <Blk id="shots" label="Game Shots" className="ar-shots">
          <div className="bx">
            {[1, 2].map(n => (
              <figure key={n}>
                <GameShot k={`gs${n}`} w={500} h={300} n={n} />
                <T k={`gs${n}c`} as="figcaption" q={`What shot ${n} shows`} />
              </figure>
            ))}
          </div>
        </Blk>
      )}
      <Paras callout={callout} />
      <Foot />
    </div>
  )
}

export const ARTICLE_CSS = `
.ar { position: relative; width: ${W}px; box-sizing: border-box; background: var(--bg); color: var(--ink); padding: 92px 80px 96px; overflow: hidden; }
.ar-s { min-height: 1330px; } .ar-c { min-height: 1200px; }
.ar-head .h { font: 700 52px/1.16 ${INTER}; letter-spacing: -1.2px; color: var(--ink); width: 800px; text-wrap: balance; }
.ar-dek { margin-top: 26px; }
.ar-dek .tx { font: italic 400 27px/1.5 ${INTER}; color: var(--body); width: 760px; text-wrap: pretty; }
.ar-dek .tx b { font-weight: 700; color: var(--ink); }
.ar-shots { margin: 42px -10px 0; }
.ar-shots .bx { background: var(--box); border-radius: 8px; padding: 24px; display: flex; gap: 12px; }
.ar-shots figure { margin: 0; width: 500px; }
.ar-shots figcaption { font: 400 18px/1.45 ${INTER}; color: var(--mut); margin-top: 12px; text-wrap: pretty; }
.ar-shots figcaption b { color: var(--ink); font-weight: 700; }
.ar-p { margin-top: 56px; }
.ar-p:first-of-type, .ar-head + .ar-dek + .ar-p { margin-top: 0; }
.ar-p .tx { font: 400 27px/1.6 ${INTER}; color: var(--body); text-wrap: pretty; }
.ar-p .tx b { font-weight: 700; color: var(--ink); }
.ar-co { margin: 52px 30px 0; }
.ar-co .bx { background: var(--box); display: flex; align-items: center; gap: 34px; padding: 38px 34px 38px 34px; }
.ar-co .tx { flex: 1; font: 400 21px/1.58 ${INTER}; color: var(--body); text-wrap: pretty; }
.ar-co .tx b { font-weight: 700; color: var(--ink); }
.ar-co .tx em { color: var(--acc); }
.ar-co .cap { text-align: center; font: 400 19px ${INTER}; color: var(--mut); margin-top: 12px; }
.ar-c.nohead { padding-top: 22px; }
.ar-c .ar-p .tx { font-size: 28px; }
.ar-c .ar-co .tx { font-size: 21.5px; }
`

/* the examples: tempo (Game Shots) and how to watch (Callout) */
const man = (x: number, y: number, t: string) => ({ x, y, t })
const tag = (name: string, x: number, y: number): Dot => ({ id: newId(), t: "tag", name, x, y })
const arrow = (kind: "ball" | "carry", a: [number, number], b: [number, number], bend: number) => ({ id: newId(), kind, a, b, bend })

function example(mode: string): Doc {
  const d = blankDoc("article")
  d.mode = mode === "callout" ? "callout" : "shots"
  if (d.mode === "shots") {
    Object.assign(d.f, {
      series: "FRAMEWORKS Nº 05", tagline: "ACTION ANALYSIS · TEMPO",
      head: "Tempo: the pass you have beats the pass you want",
      dek: "<b>What you have to know:</b> against a man-marking press,<br>the pass that’s on now beats the perfect one later.<br>Every second you wait, your marker gets a step closer.",
      gs1bug: "BAR v MCI", gs2bug: "BAR v MCI",
      gs1c: "<b>1.</b> Olmo takes it on the half-turn. One touch and he’s facing forward.",
      gs2c: "<b>2.</b> Rodri doesn’t wait. Adeyemi is away, and the move ends with Fermín’s header.",
      p1: "<b>Two-option rule:</b> in the first phase you have two options on the ball. Play forward now, or carry into the space in front of you. There is no third. Waiting for something better feels like a third option. All it does is give the press time.",
      p2: "<b>Your first touch decides it:</b> open your body before the ball arrives and both options stay alive. Receive it square, with your back to play, and you’ve already chosen to wait. That’s why City couldn’t press Barça’s midfield: Olmo turned, Rodri played <em>the pass that was there</em>.",
      src: "Barça 2–1 Man City, 8 Dec (SI). Game Shots: stand-ins for your own screenshots.",
    })
    d.rows.gs1men = [man(0.22, 0.37, "a"), man(0.38, 0.51, "a"), man(0.66, 0.32, "c"), man(0.8, 0.47, "a"), man(0.5, 0.59, "c"), man(0.14, 0.65, "c")]
    d.rows.gs2men = [man(0.12, 0.41, "a"), man(0.3, 0.55, "a"), man(0.35, 0.65, "c"), man(0.52, 0.24, "c"), man(0.66, 0.41, "c"), man(0.78, 0.3, "a")]
    d.p.gs1tags = { dots: [tag("Olmo", 39.9, 39)], arrows: [arrow("carry", [43.3, 34], [47.9, 17.9], -0.25)], zones: [], tags: [] }
    d.p.gs2tags = { dots: [tag("Rodri", 31.5, 42.4), tag("Adeyemi", 81.9, 26)], arrows: [arrow("ball", [35.5, 35.4], [78.5, 22], 0.22)], zones: [], tags: [] }
  } else {
    Object.assign(d.f, {
      series: "FRAMEWORKS Nº 06", tagline: "HOW TO WATCH · RULES",
      p1: "<b>No ball-watching:</b> what does this even mean? For the first ten minutes of every half, you are forbidden to follow the ball. Watch the space it’s about to go into instead: who gets there first, and who left it empty. The ball tells you what happened. <b><em>The space tells you why.</em></b>",
      co: "<b>Watch the 6, not the 10:</b> <b><em>the 10 gives you the highlight, the 6 gives you the plan.</em></b> When he drops between the centre-backs, his team wants control. When he steps up, they want to press. When he stays and screens, they fear the counter. Against City, the opener didn’t start with Fermín’s header. <b><em>It started with Rodri’s pass.</em></b>",
      coCap: "Our take on where to look.", gs3bug: "BAR 2–1 MCI",
      p2: "<b>Rewind the turnover:</b> every goal starts with a turnover or a set piece. Before you rewatch the finish, go back ten to twenty seconds to where the ball was won or lost. That’s where the analysis is, and it should never take longer than one replay to find.",
      p3: "<b>Try it this weekend:</b> Málaga v Barça. Pick Rodri at kick-off, give him the first five minutes, and see if you can <b><em>call the next phase</em></b> before it happens.",
      src: "City opener: SI (8 Dec). Game Shot: stand-in for your own screenshot.",
    })
    d.rows.gs3men = [man(0.5, 0.48, "a"), man(0.3, 0.34, "c"), man(0.725, 0.29, "c"), man(0.525, 0.17, "a"), man(0.2, 0.7, "a"), man(0.825, 0.7, "a")]
    d.p.gs3tags = { dots: [tag("Rodri", 52.5, 40)], arrows: [arrow("ball", [58.3, 31], [87.7, 11.2], 0.15)], zones: [], tags: [] }
    // the headline and subtitle belong to the Game Shots layout: kept in the piece, switched off here (Bring back puts them on)
    d.hide = ["head", "dek"]
  }
  d.meta.example = true
  return d
}

export const article: TplDef = {
  id: "article", door: "idea", name: "Article", mins: "~10 min",
  modes: [{ id: "shots", name: "Game Shots" }, { id: "callout", name: "Callout" }],
  palettes: mode => (mode === "callout" ? PALETTES.articleC : PALETTES.articleS),
  width: () => W,
  View,
  example,
  exampleOf: "Tempo, and How to watch",
  source: "src",
  guide: {
    head: { title: "Headline", q: "The point, in one sentence. Two lines at most.", ex: "head" },
    dek: { title: "Subtitle", q: "What the reader has to know, in two sentences. Start with a bold lead-in.", ex: "dek" },
    shots: { title: "Game Shots", q: "Double-click a shot to add your own screenshot. Drag a name onto it, then say what it shows underneath.", ex: "gs1c" },
    p1: { title: "First paragraph", q: "Start with the idea: a bold lead-in, then the point. Select words and press ⌘I to colour them.", ex: "p1" },
    callout: { title: "Callout", q: "The one part worth boxing, with the screenshot it is about.", ex: "co" },
    p2: { title: "Second paragraph", q: "The next point, with a bold lead-in.", ex: "p2" },
    p3: { title: "Third paragraph", q: "The last point, or what to try next.", ex: "p3" },
    foot: { title: "Sources", q: "Where your facts come from. The ready check asks for it.", ex: "src" },
  },
}
