import { DEFAULT_TEAMS, defaultRoles, newId, type Block, type FormationFill, type GameFill, type IdeaBlock, type JournalFill, type Mark, type PitchBlock, type Pt, type Report, type ShapeBlock, type TextBlock } from "./model"
import { applyFill } from "./fill"
import { blockBox } from "./Draw"

/* The ways to start a report. Each is ordinary report data: every block can be moved, resized, changed or deleted.
   The sample words are an example (a made-up Barcelona match), there to show what goes where. */

const NL = String.fromCharCode(10)
type Side = "below" | "above" | "left" | "right"
export const pl = (team: 0 | 1, p: Pt, num: string, name: string, hi: boolean, side: Side = "below"): Mark => ({ id: newId(), kind: "player", team, p, num, name, side, hi })
export const pass = (a: Pt, b: Pt, weight: 1 | 2 | 3, hi: boolean, o: { run?: boolean; c?: Pt; air?: boolean } = {}): Mark =>
  ({ id: newId(), kind: "pass", a, b, c: o.c ?? null, run: !!o.run, weight, hi, head: "end", air: !!o.air })
const pin = (p: Pt, n: number): Mark => ({ id: newId(), kind: "pin", p, n: String(n) })
export const text = (x: number, y: number, w: number, t: string, style: "title" | "text" | "label", size: number, align: "left" | "center" | "right" = "left", color = "ink", plate: string | null = null): Block =>
  ({ id: newId(), kind: "text", x, y, w, rot: 0, text: t, style, size, align, color: style === "label" && color === "ink" ? "muted" : color, plate })
export const pitch = (x: number, y: number, w: number, view: "full" | "half", marks: Mark[], o: Partial<PitchBlock> = {}): PitchBlock =>
  ({ id: newId(), kind: "pitch", x, y, w, view, dir: "up", look: "flat", teams: DEFAULT_TEAMS("Barcelona", "Athletic"), marks, crest: true, ms: 1, legend: false, ...o })
export const slot = (x: number, y: number, w: number, h: number): Block =>
  ({ id: newId(), kind: "photo", x, y, w, h, rot: 0, src: "", nw: w, nh: h, ix: 0, iy: 0, iw: w, shape: "rect", edge: "hard", border: "none", shadow: false, flip: false })

export type TemplateId = "game" | "report" | "formation" | "journal" | "blank" | "breakdown" | "stadium"
/** The five defaults, then "More starting points" (more: true). The ids keep their meaning, so saved reports are unaffected. */
export const TEMPLATES: { id: TemplateId; name: string; note: string; more?: boolean }[] = [
  { id: "game", name: "Game Report", note: "The whole match on one card: the idea, the moments, a balance rating people argue about" },
  { id: "report", name: "Micro Breakdown", note: "One idea up close on warm paper: the pitch, the numbers and a photo" },
  { id: "formation", name: "Formations", note: "Up to four of your XIs side by side" },
  { id: "journal", name: "Matchday Journal", note: "A notebook spread: before kick-off on the left, the match on the right" },
  { id: "blank", name: "Your own", note: "An empty page and a headline. Add a pitch, stats, photos, anything" },
  { id: "breakdown", name: "The Breakdown", note: "One key idea in two small pitches side by side", more: true },
  { id: "stadium", name: "Under the Lights", note: "Your pitch from the stand, floodlit, passes in the air", more: true },
]

/** The editorial colour: a deep crimson that reads on paper (the story colour of The Breakdown) */
export const EDITORIAL = "#b3123f"

/* ── Game Report: Barcelona 3–0 Aston Villa, laid out like the card it was made from ── */
const lab = (x: number, y: number, w: number, t: string, size: number, o: Partial<TextBlock> = {}): TextBlock => ({ ...(text(x, y, w, t, "label", size) as TextBlock), ...o })
const slotted = <T extends Block>(b: T, slot: string): T => ({ ...b, slot, locked: false })
export const SAMPLE_GAME: GameFill = {
  template: "game", home: "BARCELONA", away: "ASTON VILLA", score: "3–0", meta: "Champions League · League phase, Matchday 4 · Spotify Camp Nou · 3 Nov 2026",
  headline: "VILLA PLAYED INTO THE TRAP", shape: "4-2-3-1",
  lineup: ["Joan García", "", "", "", "Cancelo", "Rodri", "Pedri", "Yamal", "Fermín", "Gordon", "Raphinha"], keys: ["Pedri", "Fermín", "Raphinha", "Yamal"], pod: "Yamal",
  podWhy: "Yamal made the difference: the steal and the finish in the 7th minute, 6 shots and 7 dribbles (Opta).",
  onball: "4-2-3-1. Rodri and Pedri behind Fermín, Yamal and Gordon wide, Raphinha up top. Pedri and Fermín combined for the second. Cancelo broke the last line down the left for the third.",
  offball: "A high press on Villa's short build-up, with a compact back line behind it. Villa had 9 shots and only 1 on target.",
  pattern: "Their strategy: play short through our press. Ours: jump the first loose pass. Their level of risk was our way in, and the same build-up kept turning into the same turnover situation.",
  situations: [
    { tag: "Trap · 7'", text: "Gomes plays a poor pass across his own zone, straight to Yamal. He steals it and finishes past Suzuki." },
    { tag: "Combination · 52'", text: "Pedri and Fermín combine. Fermín finds Raphinha at the edge of the box, and his shot deflects in." },
    { tag: "Carry · 64'", text: "Cancelo skips past McGinn and slides it across with the outside of his boot. Raphinha scores from six yards." },
    { tag: "Game state · HT", text: "Rodri off with calf discomfort, Bernal on. Control had to survive without him." },
    { tag: "Set piece · Late", text: "Goretzka heads a corner onto the frame. Villa's best chance of the second half." },
  ],
  events: [{ min: 7, label: "Yamal", kind: "goal" }, { min: 45, label: "Rodri off (calf) · Bernal on", kind: "sub" }, { min: 52, label: "Raphinha", kind: "goal" }, { min: 64, label: "Raphinha", kind: "goal" }],
  dial: 2, dialWhy: "Controlled the game and the chaos: our first Champions League clean sheet in 19 matches. Minus: Rodri off at half-time.",
  report: "What were we trying to achieve? Control without the ball, after the 4-2 defeat to PSG. Did we? Yes: a clean sheet, and Villa hit the target once. How? The press turned Villa's short build-up into a repeatable turnover situation, and Pedri, Fermín and Cancelo broke the last line. Retain the press and the compact back line. Add a layer that keeps our control if Rodri is out. Could we maximise our influence on the game? Yes. No new approach needed.",
}
export const BLANK_GAME: GameFill = { ...SAMPLE_GAME, home: "", away: "", score: "", meta: "", headline: "", lineup: Array(11).fill(""), keys: [], pod: "", podWhy: "", onball: "", offball: "", pattern: "", situations: [], events: [], dial: 0, dialWhy: "", report: "" }
const VILLA = "#9ec5e8"
function gameReport(handle: string): Report {
  const pal = { a: "#a11d48", b: "#1f4ba0", c: "#e9b949" }
  const t0 = DEFAULT_TEAMS("Barcelona", "Aston Villa")
  const opp: Mark[] = [[0.3, 0.06], [0.62, 0.04], [0.47, 0.1], [0.5, 0.19], [0.3, 0.21], [0.7, 0.24], [0.84, 0.34]].map(([u, v], i) =>
    ({ id: newId(), kind: "player", team: 1, p: [u, v], num: "", name: ["", "", "", "Gomes", "", "McGinn", ""][i] ?? "", side: "left", hi: true }))
  const pitchB: PitchBlock = slotted({ ...pitch(110, 540, 716, "full", opp, { look: "grass", crest: false, legend: false, ms: 1.25 }), teams: [{ ...t0[0], color: pal.b }, { ...t0[1], color: VILLA }] }, "pitch")
  // the updated card (Report and Design): laid out in the 820 × 1025 design's numbers, × G
  const G = 1600 / 820
  const rule = (y: number): Block => ({ id: newId(), kind: "shape", x: 42 * G, y: y * G, w: 748 * G, h: 1.6 * G, shape: "box", stroke: "#1a1916", fill: "#1a1916", c2: null, pat: "solid", label: "", size: 20, dash: false })
  const head = (x: number, y: number, t: string) => ({ ...(text(x * G, y * G, 300 * G, t, "label", 8.5 * G, "left", "a") as TextBlock), font: "mono" as const })
  const pitchB2: PitchBlock = { ...pitchB, x: 55 * G, y: 242 * G, w: 280 * G, sq: 0.796, ms: 1.75 }
  const blocks: Block[] = [
    slotted({ id: newId(), kind: "series", x: 42 * G, y: 28 * G, w: 440 * G, size: 8.5 * G, color: "a", mono: true, text: `${handle ? "@" + handle : "@HANDLE"} · GAME MODEL · Nº {n}` }, "series"),
    slotted({ ...lab(42 * G, 53 * G, 440 * G, "", 7 * G), font: "mono" }, "meta"),
    slotted(text(42 * G, 82 * G, 748 * G, "", "title", 28.5 * G, "left", "a") as TextBlock, "score"),
    slotted({ ...(text(42 * G, 117 * G, 748 * G, "", "title", 50 * G) as TextBlock), fit: true }, "headline"),
    slotted({ id: newId(), kind: "timeline", x: 42 * G, y: 139 * G, w: 748 * G, s: 1.3, events: [], split: true }, "timeline"),
    { id: newId(), kind: "shape", x: 42 * G, y: 230 * G, w: 306 * G, h: 366 * G, shape: "box", stroke: "#3a7444", fill: "#3a7444", c2: null, pat: "solid", label: "", size: 20, dash: false } as Block,
    pitchB2,
    slotted({ id: newId(), kind: "idea", x: 370 * G, y: 232 * G, w: 392 * G, title: "The idea", sections: [{ heading: "On-ball structure", body: "" }, { heading: "Off-ball structure", body: "" }, { heading: "Pattern recognition", body: "" }], situations: [], pod: "", podLine: "", only: true, s: 1.36 } as IdeaBlock, "idea"),
    rule(606),
    slotted({ id: newId(), kind: "sits", x: 42 * G, y: 619 * G, w: 748 * G, s: 1.38, head: "Key situations", items: [], state: "", stateTag: "" } as Block, "sits"),
    rule(788),
    slotted({ id: newId(), kind: "dial", x: 42 * G, y: 800 * G, w: 248 * G, s: 1.2, value: 0, left: "CHAOS", right: "CONTROL", line: "", cond: true }, "dial"),
    head(310, 800, "The report"),
    slotted({ ...(text(310 * G, 817 * G, 480 * G, "", "text", 13.2 * G) as TextBlock), qa: true }, "report"),
    { ...(text(42 * G, 993 * G, 700 * G, "Positions illustrative, drawn from match reports. Base formations from published lineups.", "text", 7.2 * G, "left", "muted") as TextBlock) },
  ]
  const r: Report = { v: 2, format: "4:5", mode: "bright", paper: "#f1eee6", story: null, glow: false, seal: "tr", sealSize: 1.8, blocks, palette: pal, stripe: true, halves: true,
    roles: defaultRoles(pal), actions: { ours: "#f2c230", theirs: "#ffffff" }, issue: null, paperStyle: "plain", fill: null }
  const out = applyFill(r, SAMPLE_GAME, false)
  // the sample's own touches: Yamal's tag, the trap, and the moves behind the goals
  const pb = out.blocks.find(b => b.slot === "pitch") as PitchBlock
  const at = (n: string) => (pb.marks.find(m => m.kind === "player" && m.team === 0 && m.name === n) as { p: Pt } | undefined)?.p
  const extra: Mark[] = []
  const go = (a: string, b: string, run = false) => { const A = at(a), B = at(b); if (A && B) extra.push({ ...(pass(A, B, 2, true, { run }) as any), team: 0 }) }
  go("Pedri", "Fermín"); go("Fermín", "Raphinha"); go("Cancelo", "Raphinha")
  const y = at("Yamal")
  if (y) extra.push({ id: newId(), kind: "zone", p: [y[0] - 0.1, y[1] + 0.02], r: [0.16, 0.06], oval: false, hi: false, label: "Trap" })
  return { ...out, blocks: out.blocks.map(b => (b.id === pb.id ? { ...pb, marks: [...extra, ...pb.marks.map(m => (m.kind === "player" && m.name === "Yamal" ? { ...m, tag: "Nomad 10" } : m))] } : b)) }
}
/** The next match from your last Game Report: its colours, roles, series line and headings, with the match itself cleared */
export function nextGameFrom(prev: Report, handle: string): Report {
  const fresh = applyFill(gameReport(handle), BLANK_GAME, false)
  const series = prev.blocks.find(b => b.slot === "series" && b.kind === "series")
  const idea = prev.blocks.find(b => b.slot === "idea" && b.kind === "idea")
  const blocks = fresh.blocks.map(b => {
    if (b.slot === "series" && b.kind === "series" && series?.kind === "series") return { ...b, text: series.text, color: series.color }
    if (b.slot === "idea" && b.kind === "idea" && idea?.kind === "idea") return { ...b, title: idea.title, sections: idea.sections.map(q => ({ heading: q.heading, body: "" })) }
    if (b.slot === "pitch" && b.kind === "pitch") return { ...b, marks: b.marks.filter(m => m.kind === "player" && m.team === 0).map(m => ({ ...m, name: "", tag: "", ring: false })) }
    return b
  })
  return { ...fresh, blocks, palette: prev.palette ?? fresh.palette, roles: prev.roles?.length ? prev.roles : fresh.roles, actions: prev.actions ?? fresh.actions, stripe: prev.stripe ?? true, issue: null, fill: { ...BLANK_GAME, shape: prev.fill?.template === "game" ? prev.fill.shape : "4-2-3-1" } }
}

/* ── Formation Change: your eleven in two shapes ── */
/** The default templates' sample content is real analysis by PitchStudio's maker, dated so it reads as an archive piece once a squad changes */
export const SAMPLES_BY = "bbenditlike", SAMPLES_AS_OF = "Nov 2026"
export const SAMPLE_FORMATION: FormationFill = { template: "formation", title: "MY DREAM XI", shapeA: "4-3-3", shapeB: "3-4-3",
  lineup: ["Joan García", "Koundé", "Araujo", "Cubarsí", "Balde", "Pedri", "De Jong", "Fermín", "Yamal", "Jesus", "Raphinha"], alt: ["", "", "", "", "", "Gavi", "", "", "", "", ""],
  roles: { Pedri: "mutant", Fermín: "mutant", Raphinha: "mutant", "De Jong": "anchor", Yamal: "special" }, note: "Illustrative lineup and positions, not tracking data." }
function formationReport(handle: string): Report {
  const pal = { a: "#e9b949", b: "#38bdf8", c: "#ff4d5e" }
  const roles = [{ id: "mutant", name: "Mutants", color: pal.a }, { id: "anchor", name: "Anchor", color: pal.b }, { id: "special", name: "Special", color: pal.c }]
  const teams = DEFAULT_TEAMS("Barcelona", "")
  const pa = slotted(pitch(110, 470, 670, "full", [], { teams: [{ ...teams[0], color: "#5b6b88" }, teams[1]], crest: false, ms: 1.6 }), "pitchA")
  const pb = slotted(pitch(820, 470, 670, "full", [], { teams: [{ ...teams[0], color: "#5b6b88" }, teams[1]], crest: false, ms: 1.6 }), "pitchB")
  const key = (x: number, label: string, color: string): Block[] => [
    { id: newId(), kind: "shape", x, y: 1560, w: 26, h: 26, shape: "circle", stroke: color, fill: color, c2: null, pat: "solid", label: "", size: 12, dash: false } as ShapeBlock,
    lab(x + 40, 1562, 300, label, 19, { color: "ink" }),
  ]
  const blocks: Block[] = [
    slotted({ id: newId(), kind: "series", x: 110, y: 96, w: 1380, size: 21, color: "a", text: `${handle ? "@" + handle : "@HANDLE"} · FORMATIONS · Nº {n}` }, "series"),
    slotted({ ...(text(110, 140, 1380, "", "title", 160, "left", "ink") as TextBlock), fit: true }, "title"),
    slotted(lab(110, 318, 1380, "", 22, { color: "a" }), "shapes"),
    slotted(lab(110, 416, 670, "", 26, { color: "ink", align: "center" }), "labelA"),
    slotted(lab(820, 416, 670, "", 26, { color: "ink", align: "center" }), "labelB"),
    pa, pb,
    ...key(110, "Mutants", "a"), ...key(420, "Anchor", "b"), ...key(700, "Special", "c"),
    slotted(text(110, 1900, 1380, "", "text", 18, "left", "muted") as TextBlock, "note"),
  ]
  return applyFill({ v: 2, format: "4:5", mode: "night", paper: "#0f1f3d", story: null, glow: false, seal: "br", blocks, palette: pal, stripe: false, roles, actions: null, issue: null, paperStyle: "plain", fill: null }, SAMPLE_FORMATION, false)
}
/** Formations with 2, 3 or 4 XIs: side by side, in a row, or in a 2 × 2 grid. The pitches and their name lines are added,
 *  removed and laid out again; everything else stays where it is. */
export function setXIs(r: Report, n: 2 | 3 | 4): Report {
  const k = SIZES_W(r) / 1600
  const pitches = ["pitchA", "pitchB", "pitchC", "pitchD"], labels = ["labelA", "labelB", "labelC", "labelD"]
  const first = r.blocks.find(b => b.slot === "pitchA" && b.kind === "pitch") as PitchBlock | undefined
  const lab0 = r.blocks.find(b => b.slot === "labelA" && b.kind === "text") as TextBlock | undefined
  if (!first || !lab0) return r
  // where each XI goes: [x, y, w] of its pitch, in the 1600-wide page's numbers
  const top = lab0.y / k
  const spots: [number, number, number][] = n === 2 ? [[110, top + 54, 670], [820, top + 54, 670]]
    : n === 3 ? [[110, top + 54, 440], [580, top + 54, 440], [1050, top + 54, 440]]
    : [[205, top + 54, 390], [1005, top + 54, 390], [205, top + 54 + 390 * 105 / 68 + 84, 390], [1005, top + 54 + 390 * 105 / 68 + 84, 390]]
  let blocks = r.blocks.filter(b => !(b.slot && (pitches.indexOf(b.slot) >= n || labels.indexOf(b.slot) >= n)))
  for (let i = 0; i < n; i++) {
    const [x, y, w] = spots[i]
    const pi = blocks.findIndex(b => b.slot === pitches[i]), li = blocks.findIndex(b => b.slot === labels[i])
    const pb: Block = pi >= 0 ? { ...(blocks[pi] as PitchBlock), x: x * k, y: y * k, w: w * k } : { ...first, id: newId(), slot: pitches[i], locked: false, x: x * k, y: y * k, w: w * k, marks: first.marks.map(m => ({ ...m, id: newId() })) }
    const lb: Block = li >= 0 ? { ...(blocks[li] as TextBlock), x: x * k, y: (y - 54) * k, w: w * k } : { ...lab0, id: newId(), slot: labels[i], locked: false, x: x * k, y: (y - 54) * k, w: w * k }
    if (pi >= 0) blocks[pi] = pb; else blocks = [...blocks, pb]
    const li2 = blocks.findIndex(b => b.slot === labels[i])
    if (li2 >= 0) blocks[li2] = lb; else blocks = [...blocks, lb]
  }
  // the key and the note move under the lowest pitch
  const bottom = Math.max(...blocks.filter(b => b.kind === "pitch").map(b => { const B = blockBox(b); return B.y + B.h }))
  const keyY = Math.max(1560 * k, bottom + 40 * k)
  blocks = blocks.map(b => (b.kind === "shape" && b.shape === "circle" && b.w < 40 * k ? { ...b, y: keyY } : b.kind === "text" && !b.slot && b.style === "label" && Math.abs(b.y - 1562 * k) < 200 * k ? { ...b, y: keyY + 2 * k } : b))
  const f = r.fill?.template === "formation" ? r.fill : null
  const more = f ? Array.from({ length: n - 2 }, (_, i) => f.more?.[i] || "4-4-2") : []
  const fill = f ? { ...f, more, names: (f.names ?? []).slice(0, n) } : r.fill
  return fill ? applyFill({ ...r, blocks }, fill, false) : { ...r, blocks }
}
const SIZES_W = (r: Report) => (r.format === "9:16" ? 1125 : 1600)

/* ── Matchday Journal: a notebook spread, written by hand. Anything not known stays "____". ── */
const INK = { blue: "#1f3e8c", red: "#b3261e", green: "#2e7d32", claret: "#6e1e3a", black: "#1a1916" }
export const SAMPLE_JOURNAL: JournalFill = { template: "journal", home: "Barça", away: "Aston Villa", date: "Mon 3 Nov 2026", meta: "Champions League · League phase, MD4 · Camp Nou",
  last5: ["L", "W", "W", "W", "D"], shape: "4-2-3-1",
  xi: [["1", "Joan García", "GK"], ["", "Cancelo", "LB"], ["", "", "CB"], ["", "", "CB"], ["", "", "RB"], ["", "Rodri", "DM"], ["8", "Pedri", "DM"], ["", "Gordon", "LW"], ["7", "Fermín", "AM"], ["10", "Yamal", "RW"], ["11", "Raphinha", "ST"]].map(([no, name, pos]) => ({ no, name, pos })),
  bench: "Bernal", danger: [{ name: "Goretzka", note: "heads in from set pieces" }, { name: "McGinn", note: "carries through the middle" }, { name: "Gomes", note: "short build-up from the back" }, { name: "", note: "" }],
  watching: ["Do we jump their short build-up?", "Does the back line stay compact behind the press?", "Who keeps control if Rodri tires?"],
  score: "3–0", goals: ["7' Yamal", "52' Raphinha", "64' Raphinha"], subs: ["HT Rodri off (calf) · Bernal on"], yellows: "", reds: "", numbers: ["Villa 9 shots, 1 on target", "Yamal 6 shots, 7 dribbles (Opta)"], officials: "",
  pod: "Yamal", dial: 2, verdict: ["Control without the ball, and a clean sheet.", "Keep the press. Add a plan for when Rodri is out."] }
function journalReport(): Report {
  const hand = (x: number, y: number, w: number, t: string, size: number, color: string, style: "title" | "text" | "label" = "text", align: "left" | "center" | "right" = "left"): TextBlock =>
    ({ ...(text(x, y, w, t, style, size, align, color) as TextBlock), font: "hand" })
  const mono = (x: number, y: number, t: string, color = "muted") => lab(x, y, 700, t, 13, { color })
  const shape = (x: number, y: number, w: number, h: number, o: Partial<ShapeBlock>): ShapeBlock => ({ id: newId(), kind: "shape", x, y, w, h, shape: "box", stroke: INK.black, fill: null, c2: null, pat: "solid", label: "", size: 18, dash: false, ...o })
  const lines = (x: number, y: number, w: number, heading: string, n: number, ink: string, s = 0.8): Block => ({ id: newId(), kind: "lines", x, y, w, s, heading, ink, lines: Array(n).fill("") })
  const blocks: Block[] = [
    { id: newId(), kind: "spine", x: 780, y: 0, w: 40, h: 900 },
    mono(60, 26, "Before kick-off"),
    shape(60, 52, 44, 52, { shape: "shield", stroke: INK.claret }),
    slotted(hand(118, 46, 440, "", 34, INK.blue, "title"), "home"),
    slotted(hand(118, 84, 440, "", 30, INK.claret, "title"), "away"),
    slotted(hand(60, 126, 520, "", 17, INK.black), "meta"),
    shape(600, 46, 70, 66, { shape: "shirt", stroke: INK.black, fill: "#a11d48", c2: "#1f4ba0", pat: "stripes" }),
    shape(686, 46, 70, 66, { shape: "shirt", stroke: INK.black, fill: "#7a263a", c2: "#95bfe5", pat: "sleeves" }),
    mono(60, 166, "Coming in · last 5"),
    ...[0, 1, 2, 3, 4].map(i => slotted(shape(60 + i * 44, 186, 36, 36, { stroke: INK.black, size: 20 }), "r" + (i + 1))),
    slotted(mono(60, 244, "", INK.blue), "xilabel"),
    slotted({ id: newId(), kind: "cards", x: 60, y: 264, w: 700, s: 0.7, cols: 4, ink: INK.blue, cards: [], extra: "+ bench" }, "xi"),
    slotted(lines(60, 548, 340, "Their danger men", 4, INK.red, 0.82), "danger"),
    slotted(lines(420, 548, 340, "What I'm watching", 3, INK.green, 0.82), "watching"),
    mono(840, 26, "The match"),
    slotted(hand(840, 46, 420, "", 20, INK.black), "date"),
    shape(840, 82, 420, 72, { stroke: INK.black }),
    slotted(hand(846, 96, 140, "", 26, INK.blue, "title", "center"), "shome"),
    slotted(hand(986, 88, 100, "", 44, INK.black, "title", "center"), "score"),
    slotted(hand(1086, 96, 170, "", 26, INK.claret, "title", "center"), "saway"),
    slotted(pitch(1290, 82, 250, "full", [{ id: newId(), kind: "pin", p: [0.72, 0.18], n: "1" }, { id: newId(), kind: "pin", p: [0.4, 0.14], n: "2" }, { id: newId(), kind: "pin", p: [0.22, 0.12], n: "3" }], { crest: false, teams: DEFAULT_TEAMS("", ""), ms: 0.9 }), "sketch"),
    slotted(lines(840, 170, 420, "Goals", 4, INK.black), "goals"),
    slotted(lines(840, 330, 420, "Subs · off ↘ on ↗", 3, INK.green), "subs"),
    mono(840, 460, "Bookings"),
    shape(840, 482, 20, 28, { fill: "#f2c230", stroke: "#a8861c" }),
    slotted(hand(870, 480, 390, "", 18, INK.black), "yellows"),
    shape(840, 518, 20, 28, { fill: "#d7261e", stroke: "#8f1913" }),
    slotted(hand(870, 516, 390, "", 18, INK.black), "reds"),
    slotted(lines(840, 560, 420, "Numbers", 3, INK.blue), "numbers"),
    slotted(lines(1290, 490, 250, "Officials", 1, INK.black), "officials"),
    shape(1290, 560, 250, 92, { stroke: "c" }),
    lab(1304, 572, 230, "Point of difference", 12, { color: "muted" }),
    slotted(hand(1304, 596, 230, "", 28, INK.claret, "title"), "pod"),
    slotted({ id: newId(), kind: "dial", x: 1290, y: 676, w: 250, s: 0.5, value: 0, left: "CHAOS", right: "CONTROL", line: "" }, "dial"),
    slotted(lines(840, 690, 420, "Verdict", 2, INK.black), "verdict"),
    { id: newId(), kind: "series", x: 840, y: 836, w: 420, size: 14, color: INK.blue, text: "→ turn into Game Report Nº {n}" },
  ]
  return applyFill({ v: 2, format: "16:9", mode: "bright", paper: "#f4f1ea", story: null, glow: false, seal: "tr", blocks, palette: { a: INK.claret, b: INK.blue, c: "#e9b949" }, stripe: false, roles: [], actions: null, issue: null, paperStyle: "dotted", fill: null }, SAMPLE_JOURNAL, false)
}

/** "Create your own": shapes to start from. Each is a real page with an example in every block, never an empty box, so there is always something to change. */
export type ShapeId = "pitch" | "two" | "story" | "numbers" | "blank"
export const SHAPES: { id: ShapeId; name: string; note: string }[] = [
  { id: "pitch", name: "One big pitch", note: "A headline, a pitch and a line under it" },
  { id: "two", name: "Two pitches", note: "Before and after, this or that" },
  { id: "story", name: "Pitch and story", note: "The move, and the points beside it" },
  { id: "numbers", name: "Numbers first", note: "Three numbers, then the pitch" },
  { id: "blank", name: "Blank page", note: "A headline and every tool" },
]
export function makeShape(id: ShapeId): Report {
  const base = { v: 2 as const, format: "1:1" as const, mode: "night" as const, paper: null, story: null, glow: false, seal: "br" as const }
  const example = (): Mark[] => [
    { id: newId(), kind: "zone", p: [0.5, 0.48], r: [0.12, 0.08], oval: false, hi: true, label: "" },
    pass([0.3, 0.86], [0.48, 0.5], 2, true), pass([0.5, 0.5], [0.74, 0.3], 2, true, { run: true }),
  ]
  const head = (y = 90, size = 110) => text(80, y, 1440, "YOUR HEADLINE", "title", size)
  const wide = { ...base, format: "16:9" as const } // 1600 × 900: side-by-side shapes fill it with no empty half
  if (id === "pitch") return { ...base, blocks: [head(), pitch(230, 300, 1140, "half", example()), text(230, 1230, 1140, "One line that says what to look at.", "text", 32)] }
  if (id === "two") return { ...wide, blocks: [head(56, 84),
    text(80, 178, 700, "1 · BEFORE", "label", 22), pitch(80, 214, 700, "half", example()), text(80, 772, 700, "What happens first.", "text", 26),
    text(820, 178, 700, "2 · AFTER", "label", 22), pitch(820, 214, 700, "half", example()), text(820, 772, 700, "What changes.", "text", 26)] }
  if (id === "story") return { ...wide, blocks: [head(56, 84), pitch(80, 176, 860, "half", example()),
    { id: newId(), kind: "story", x: 1010, y: 200, w: 510, s: 1, title: "The story", points: ["Your first point.", "Your second point.", "What it means."] }] }
  if (id === "numbers") return { ...base, blocks: [head(),
    { id: newId(), kind: "stats", x: 80, y: 290, w: 1440, s: 1, type: "team", player: "", num: "", rows: [{ value: "62%", label: "Possession" }, { value: "2.4", label: "xG" }, { value: "14", label: "Shots" }] },
    pitch(330, 640, 940, "half", example())] }
  return makeTemplate("blank")
}

export function makeTemplate(id: TemplateId, handle = ""): Report {
  if (id === "game") return gameReport(handle)
  if (id === "formation") return formationReport(handle)
  if (id === "journal") return journalReport()
  if (id === "breakdown") {
    const ball = (p: Pt): Mark => ({ id: newId(), kind: "ball", p })
    const zone = (p: Pt, r: Pt, label: string, hi: boolean, oval = false): Mark => ({ id: newId(), kind: "zone", p, r, oval, hi, label })
    // 1 Compact: three of his team reach the first man, and his post is already covered
    const one: Mark[] = [
      zone([0.17, 0.78], [0.1, 0.08], "His post", true), zone([0.63, 0.46], [0.22, 0.17], "", false, true),
      pass([0.22, 0.7], [0.44, 0.38], 2, true, { run: true }),
      pass([0.8, 0.28], [0.67, 0.41], 1, false, { run: true }), pass([0.52, 0.66], [0.6, 0.52], 1, false, { run: true }), pass([0.24, 0.6], [0.18, 0.74], 1, false, { run: true }),
      pl(0, [0.44, 0.36], "95", "Bastoni", true, "above"), pl(0, [0.8, 0.26], "", "", false), pl(0, [0.52, 0.68], "", "", false), pl(0, [0.24, 0.58], "", "", false), pl(0, [0.08, 0.38], "", "", false),
      pl(1, [0.63, 0.46], "", "First man", false, "below"), ball([0.66, 0.48]), pl(1, [0.3, 0.16], "", "", false), pl(1, [0.42, 0.62], "", "", false), pl(1, [0.88, 0.72], "", "", false),
    ]
    // 2 Spread out: he's alone, his post is open and the counter is on
    const two: Mark[] = [
      zone([0.17, 0.78], [0.1, 0.08], "His post", true), zone([0.63, 0.46], [0.22, 0.17], "", false, true),
      pass([0.22, 0.7], [0.44, 0.38], 2, true, { run: true }),
      pass([0.63, 0.46], [0.285, 0.75], 2, false, { c: [0.45, 0.68] }), pass([0.42, 0.62], [0.285, 0.81], 1, false, { run: true }), // both stop at the edge of his post, clear of its label
      pl(0, [0.44, 0.36], "95", "Bastoni", true, "above"), pl(0, [0.92, 0.12], "", "", false), pl(0, [0.08, 0.3], "", "", false), pl(0, [0.5, 0.86], "", "", false),
      pl(1, [0.63, 0.46], "", "First man", false, "below"), ball([0.66, 0.48]), pl(1, [0.3, 0.16], "", "", false), pl(1, [0.42, 0.62], "", "", false), pl(1, [0.88, 0.72], "", "", false),
    ]
    const t0 = DEFAULT_TEAMS("Inter", "Napoli"), teams: typeof t0 = [{ ...t0[0], color: "#1f3a68" }, t0[1]]
    // 4:5 like every default: the extra height goes to a bigger question, bigger numbers and room for the closing line
    return { v: 2, format: "4:5", mode: "bright", paper: null, story: EDITORIAL, glow: false, seal: "br", blocks: [
      text(900, 84, 620, "Key 3 · Balance", "label", 19, "right", "story"),
      text(80, 70, 1100, "Who covers his post?", "title", 128),
      text(80, 226, 1100, "Inter 2–1 Napoli · Serie A · Matchday 12", "label", 18),
      // two pitches as big as the page allows, each with its own number and verdict under it, then one closing line
      text(80, 350, 700, "1  Compact", "title", 56),
      text(80, 420, 700, "Three reach the first man. His post is covered.", "text", 25, "left", "muted"),
      pitch(80, 472, 700, "half", one, { teams, crest: false, legend: false, ms: 1.7 }),
      text(820, 350, 700, "2  Spread out", "title", 56),
      text(820, 420, 700, "He's alone, and his post is open.", "text", 25, "left", "muted"),
      pitch(820, 472, 700, "half", two, { teams, crest: false, legend: true, ms: 1.7 }),
      text(80, 1150, 220, "3", "title", 210, "left", "story"),
      text(250, 1250, 520, "of his team reach the first man", "text", 32),
      text(820, 1150, 220, "1", "title", 210, "left", "story"),
      text(970, 1230, 550, "reaches him, and the counter hits his post in 4 seconds", "text", 32),
      text(80, 1500, 1440, "Bastoni can jump only when the team is compact behind him. Spread out, the same jump hands the ball and his post to the counter.", "text", 44),
      text(80, 1740, 900, "Illustrative, not a match moment.", "label", 14),
    ] }
  }
  if (id === "stadium") {
    const marks: Mark[] = [
      pl(1, [0.5, 0.03], "", "", false), pl(1, [0.2, 0.2], "", "", false), pl(1, [0.42, 0.16], "", "", false), pl(1, [0.6, 0.17], "", "", false),
      pl(1, [0.79, 0.27], "", "", false), pl(1, [0.5, 0.42], "", "", false), pl(1, [0.66, 0.5], "", "", false),
      pl(0, [0.5, 0.21], "9", "", false), pl(0, [0.15, 0.3], "11", "", false), pl(0, [0.88, 0.36], "10", "Yamal", true),
      pl(0, [0.4, 0.64], "8", "Pedri", true), pl(0, [0.9, 0.74], "23", "", false),
      pass([0.4, 0.64], [0.88, 0.36], 3, true, { air: true }), pass([0.88, 0.36], [0.72, 0.15], 2, true, { run: true }), pass([0.9, 0.74], [0.96, 0.44], 2, false, { run: true }),
      { id: newId(), kind: "ball", p: [0.42, 0.62] },
    ]
    // 4:5 like every default: a taller sky for the headline and more of the pitch below it
    return { v: 2, format: "4:5", mode: "night", paper: null, story: null, glow: true, seal: "bl", blocks: [
      pitch(-250, 700, 2100, "half", marks, { look: "stadium", crest: false, ms: 1.55 }),
      text(80, 110, 1440, "Match report · Barcelona 2–0 Athletic", "label", 20, "center", "#ffffff"),
      text(80, 156, 1440, "THE NIGHT YAMAL", "title", 190, "center", "#ffffff"),
      text(80, 342, 1440, "OWNED THE RIGHT", "title", 190, "center", "story"),
      text(80, 1790, 1300, "Pedri's switch found Yamal 1v1 eleven times. Athletic never doubled up.", "text", 30, "left", "#ffffff"),
      slot(1170, 1080, 360, 640),
    ] }
  }
  if (id === "blank") return { v: 2, format: "1:1", mode: "night", paper: null, story: null, glow: false, seal: "br", blocks: [text(80, 90, 1440, "YOUR HEADLINE", "title", 120)] }
  // the default: warm paper, the headline in ink with a stroke of your colour behind it (a highlighter), one idea up close
  const marks: Mark[] = [
    { id: newId(), kind: "zone", p: [0.47, 0.5], r: [0.08, 0.06], oval: false, hi: true, label: "" },
    pass([0.43, 0.88], [0.47, 0.52], 2, true), pass([0.47, 0.52], [0.69, 0.33], 2, true, { run: true }),
    pass([0.9, 0.8], [0.92, 0.5], 2, false, { run: true }), pass([0.08, 0.72], [0.07, 0.45], 2, false, { run: true }),
    pl(1, [0.5, 0.05], "", "", false), pl(1, [0.2, 0.21], "", "", false), pl(1, [0.4, 0.17], "", "", false), pl(1, [0.6, 0.17], "", "", false),
    pl(1, [0.8, 0.21], "", "", false), pl(1, [0.3, 0.39], "", "", false), pl(1, [0.62, 0.42], "", "", false), pl(1, [0.74, 0.55], "", "", false), pl(1, [0.38, 0.72], "", "", false),
    pl(0, [0.5, 0.27], "9", "Jesus", false, "right"), pl(0, [0.12, 0.3], "11", "Raphinha", false), pl(0, [0.88, 0.3], "10", "Yamal", false),
    pl(0, [0.69, 0.33], "7", "Fermín", true, "right"), pl(0, [0.47, 0.52], "8", "Pedri", true, "right"), pl(0, [0.43, 0.88], "21", "De Jong", true, "left"),
    pl(0, [0.9, 0.8], "23", "Koundé", false, "left"), pl(0, [0.08, 0.72], "3", "Balde", false, "right"),
    pin([0.53, 0.84], 1), pin([0.6, 0.62], 2), pin([0.8, 0.4], 3),
  ]
  // one player, one pattern: the pitch is the hero, his number anchors the right, and the three steps on the pitch are the three points beside it
  // 4:5 like every default, so a fresh set lines up: the portrait room goes to a poster-size headline and air around the numbers
  return { v: 2, format: "4:5", mode: "bright", paper: null, story: null, glow: false, seal: "br", blocks: [
    text(80, 74, 1440, "Micro breakdown · Barcelona 2–0 Athletic · LaLiga", "label", 18),
    text(84, 110, 1440, "PEDRI, FREE BETWEEN THE LINES", "title", 150, "left", "story"),
    text(80, 452, 1100, "Athletic's midfield jumps to De Jong. That one step leaves a pocket behind it, and Pedri lives there.", "text", 30),
    pitch(80, 590, 1020, "half", marks, { legend: true }),
    text(1160, 590, 360, "The player", "label", 16),
    text(1150, 616, 370, "8", "title", 250, "left", "story"),
    text(1160, 870, 360, "PEDRI", "title", 74),
    { id: newId(), kind: "story", x: 1160, y: 1000, w: 360, s: 1, title: "The pattern", points: ["De Jong drops in and draws the midfield.", "The pocket opens: Pedri takes it on the half-turn.", "One pass, and Fermín runs at the back four."] },
    { id: newId(), kind: "stats", x: 80, y: 1500, w: 1440, s: 1, type: "team", player: "", num: "", rows: [{ value: "94", label: "Pedri passes" }, { value: "17", label: "Between the lines" }, { value: "4", label: "Chances made" }] },
    text(80, 1730, 1300, "Leave the pocket open and he will live in it.", "title", 60),
  ] }
}

/** A report from pasted notes (see notes.ts), in one of three layouts: 0 the pitch beside the idea, 1 one big pitch,
    2 words first. The players found stand on the pitch, highlighted, with a pass between the first two. Blocks are
    stacked by their real heights and everything shrinks a step at a time until it fits above the footer. */
export const NOTE_LAYOUTS = ["Pitch and idea", "One big pitch", "Words first"] as const
export function makeFromNotes(n: { home: string; away: string; score: string; headline: string; idea: string; points: string[]; players: string[]; potm: string }, layout: 0 | 1 | 2, handle = ""): Report {
  const base = { v: 2 as const, format: "4:5" as const, mode: "bright" as const, paper: null, story: null, glow: false, seal: "br" as const }
  const spots: Pt[] = [[0.32, 0.74], [0.52, 0.56], [0.72, 0.7], [0.42, 0.36], [0.64, 0.3], [0.5, 0.16]]
  const marks = (): Mark[] => {
    const m: Mark[] = n.players.slice(0, 6).map((name, i) => pl(0, spots[i], "", name, true))
    if (m.length > 1) m.push(pass(spots[0], spots[1], 2, true))
    return m
  }
  const teams = DEFAULT_TEAMS(n.home || "Your team", n.away || "Opponent")
  const top = [handle ? `@${handle.toUpperCase()}` : "", n.score ? `${n.home} ${n.score} ${n.away}`.toUpperCase() : ""].filter(Boolean).join(" · ")
  const head = (n.headline || "Your headline").toUpperCase()
  const points = n.points.length ? n.points : ["Your first point.", "Your second point.", "What it means."]
  const title = ["The story", "One thing", "Two things", "Three things", "Four things", "Five things"][n.points.length] ?? "The story"
  const h = (b: Block) => blockBox(b).h
  const FOOT = 1840 // the player of the match line and the seal sit below this
  const pitchW = (w: number, x: number, y: number) => pitch(x, y, w, "half", marks(), { teams, ms: Math.min(1.6, Math.max(1, 1000 / w)) })
  const build = (k: number): { blocks: Block[]; bottom: number } => {
    const blocks: Block[] = []
    let y = 64
    if (top) { const t = text(80, y, 1440, top, "label", 26, "left", "story"); blocks.push(t); y += h(t) + 18 }
    const hd = text(80, y, 1440, head, "title", Math.round((layout === 2 ? 176 : 150) * Math.min(1.1, Math.max(k, 0.8)))); blocks.push(hd); y += h(hd) + 54 * k
    const story = (x: number, y: number, w: number, s: number): Block => ({ id: newId(), kind: "story", x, y, w, s: +(s * k).toFixed(2), title, points })
    let bottom = y
    if (layout === 0) {
      const pw = Math.round(Math.min(960, 860 * Math.max(k, 0.75))), pt = pitchW(pw, 80, y), ix = 80 + pw + 50, iw = 1520 - ix
      const lab = text(ix, y + 4, iw, "THE IDEA", "label", 24, "left", "story")
      const idea = text(ix, y + 50, iw, n.idea || "What was the plan, in a sentence or two.", "text", Math.round(38 * k))
      blocks.push(pt, lab, idea)
      y = Math.max(y + h(pt), idea.y + h(idea)) + 64 * k
      const st = story(80, y, 1440, 2.1); blocks.push(st); bottom = y + h(st)
    } else if (layout === 1) {
      const st = story(80, 0, 1440, 1.7), idea = n.idea ? text(80, 0, 1440, n.idea, "text", Math.round(34 * k)) : null
      const room = FOOT - y - 50 * k - (idea ? h(idea) + 40 * k : 0) - h(st)
      const pw = Math.round(Math.min(1440, Math.max(700, room * 68 / 52.5))), pt = pitchW(pw, Math.round((1600 - pw) / 2), y)
      blocks.push(pt); y += h(pt) + 50 * k
      if (idea) { idea.y = Math.round(y); blocks.push(idea); y += h(idea) + 40 * k }
      st.y = Math.round(y); blocks.push(st); bottom = y + h(st)
    } else {
      if (n.idea) { const idea = text(80, y, 1440, n.idea, "text", Math.round(50 * k)); blocks.push(idea); y += h(idea) + 64 * k }
      const pw = Math.round(Math.min(600, 520 * Math.max(k, 0.8))), pt = pitchW(pw, 1520 - pw, y), st = story(80, y, 1520 - pw - 60 - 80, 1.9)
      blocks.push(st, pt); bottom = y + Math.max(h(st), h(pt))
    }
    return { blocks, bottom }
  }
  // the biggest size that fits: short notes fill the page, long ones shrink to it
  let out = build(1.4)
  for (let k = 1.34; out.bottom > FOOT && k > 0.5; k -= 0.06) out = build(k)
  if (n.potm) out.blocks.push(text(80, 1880, 1100, `PLAYER OF THE MATCH · ${n.potm.toUpperCase()}`, "label", 28, "left", "story"))
  return { ...base, blocks: out.blocks.map(b => ("y" in b ? { ...b, y: Math.round(b.y) } : b)) as Block[] }
}

/* ── your own templates: a report's layout kept in Start new (profiles.report_templates, newest first, up to 12) ── */
export type MyTemplate = { id: string; name: string; at: string; data: Report }
export const MAX_MINE = 12
/** The layout without the words: headlines, text and points become prompts; photos become empty frames; players keep their places, not their names */
export function asTemplate(r: Report): Report {
  const { fill: _f, issue: _i, ...rest } = r
  const blocks = r.blocks.map((b0): Block => {
    const { slot: _s, locked: _l, ...plain } = b0 as Block & { slot?: unknown; locked?: unknown }
    const b = plain as Block // no Fill form comes with a template, so nothing stays tied to one
    switch (b.kind) {
      case "text": return { ...b, text: b.style === "title" ? "YOUR HEADLINE" : b.style === "label" ? (b.text.length <= 18 ? b.text : "LABEL") : "Your words go here." }
      case "story": return { ...b, points: b.points.map((_, i) => ["Your first point.", "Your second point.", "Your third point.", "Your fourth point.", "Your fifth point.", "Your sixth point."][i] ?? "Another point.") }
      case "photo": return { ...b, src: "", nw: b.w, nh: b.h, ix: 0, iy: 0, iw: b.w }
      case "pitch": return { ...b, marks: b.marks.map(m => (m.kind === "player" ? { ...m, name: "" } : m)) }
      default: return b
    }
  })
  return { ...rest, blocks }
}
/** A template of yours, ready to fill: fresh ids so it's a new report */
export function fromMine(t: MyTemplate): Report {
  return { ...t.data, blocks: t.data.blocks.map(b => ({ ...b, id: newId(), ...(b.kind === "pitch" ? { marks: b.marks.map(m => ({ ...m, id: newId() })) } : {}) }) as Block) }
}
