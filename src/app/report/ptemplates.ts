/* Report and Design: the player templates (Player Card, Top 5, Top 10, VS, Player Report).
   The card pages are laid out in the spec's 1080 × 1350 numbers and scaled to the editor's 1600 × 2000 page (× K).
   The Player Report is laid out in its 800 × 1000 numbers, doubled. Every block is ordinary report data. */
import { newId, NO_PIC, NO_PLAYER, type ArcBlock, type Block, type CardFill, type ClubPalette, type Fill, type Mark, type MyStats, type Pic, type Pillar, type PitchBlock, type PlayerFill, type PlayerInfo, type Report, type TextBlock, type TopFill, type VsFill } from "./model"
import { DEFAULT_TEAMS } from "./model"
import { applyFill } from "./fill"

const K = 1600 / 1080
export const LIME = "#d8f34a"
export const BARCA: ClubPalette = { a: "#a50044", b: "#1d4ed8", c: "#e7b806" }
export const VILLARREAL: ClubPalette = { a: "#003c71", b: "#ffe667", c: "#fff1a7" }
export const CITY: ClubPalette = { a: "#1c2c5b", b: "#6cabdd", c: "#cbe1f3" }
export const BAYERN: ClubPalette = { a: "#0066b2", b: "#dc052d", c: "#f4a7b5" }
export const PILLAR_NAMES = ["Technical Ability", "Physicality", "Game IQ", "Tactical Fluidity", "Mental Frame"]
export const PHASE_NAMES = ["In possession", "Attacking transition", "Out of possession", "Defensive transition", "Set pieces"]
export const VERDICTS = ["Sign", "Monitor", "Pass", "Build around him"]
export const SEASON = "Season 26/27"

/* ── the example players: drawn faces standing in for the photos a creator uploads ── */
const drawn = (name: string, nw: number, nh: number): Pic => ({ src: `/examples/report/${name}.png`, cut: true, nw, nh, px: 0, py: 0, pz: 0.86 })
const P = (name: string, num: string, pos: string, club: string, pal: ClubPalette, pic: Pic): PlayerInfo => ({ name, num, pos, club, pal, pic, mark: "" })
export const EX = {
  yamal: P("Lamine Yamal", "10", "Right wing", "Barcelona", BARCA, drawn("yamal", 239, 337)),
  pedri: P("Pedri", "8", "Central midfield", "Barcelona", BARCA, drawn("pedri", 139, 192)),
  dejong: P("Frenkie de Jong", "21", "Defensive midfield", "Barcelona", BARCA, drawn("dejong", 139, 194)),
  fermin: P("Fermín López", "16", "Attacking midfield", "Barcelona", BARCA, drawn("fermin", 138, 188)),
  gavi: P("Gavi", "6", "Central midfield", "Barcelona", BARCA, drawn("gavi", 139, 199)),
  bernal: P("Marc Bernal", "22", "Defensive midfield", "Barcelona", BARCA, drawn("bernal", 139, 201)),
  xavi: P("Xavi", "6", "Central midfield", "Barcelona", BARCA, drawn("xavi", 109, 147)),
  iniesta: P("Andrés Iniesta", "8", "Central midfield", "Barcelona", BARCA, drawn("iniesta", 109, 147)),
  busquets: P("Sergio Busquets", "5", "Defensive midfield", "Barcelona", BARCA, drawn("busquets", 109, 147)),
  rodri: P("Rodri", "16", "Defensive midfield", "Man City", CITY, drawn("rodri", 109, 152)),
  goretzka: P("Leon Goretzka", "8", "Central midfield", "Bayern", BAYERN, drawn("goretzka", 109, 152)),
  cardona: P("Sergi Cardona", "23", "Left back", "Villarreal", VILLARREAL, drawn("cardona", 224, 319)),
}
const mine = (watched: string, reports: string, grade: string, score = "", scoreName = ""): MyStats => ({ watched, reports, score, scoreName, grade })
export const NO_STATS: MyStats = mine("", "", "")
const YAMAL_PILLARS: Pillar[] = [10, 9, 10, 8, 10].map((v, i) => ({ name: PILLAR_NAMES[i], v }))
export const ZERO_PILLARS: Pillar[] = PILLAR_NAMES.map(name => ({ name, v: 0 }))

export const SAMPLE_CARD: CardFill = { template: "card", p: EX.yamal, season: SEASON, mine: mine("1", "2", "", "47", "Titan Score"),
  pillars: YAMAL_PILLARS, scoreName: "Titan Score", chip: "Nomad 10", closest: ["Dembélé", "Olise", "Cherki"], verdict: "Build around him" }
export const SAMPLE_TOP5: TopFill = { template: "top", n: 5, title: "My Top 5 Midfielders", kicker: "Favourites · Season 26/27", season: SEASON,
  players: [EX.pedri, EX.dejong, EX.fermin, EX.gavi, EX.bernal], mine: [mine("12", "4", "9"), mine("10", "3", "8"), mine("9", "2", "8"), mine("6", "2", "8"), mine("5", "1", "7")],
  note: "Example numbers. Watched, reports and grade come from your own reports." }
export const SAMPLE_TOP10: TopFill = { template: "top", n: 10, title: "My Top 10 Midfielders", kicker: "Favourites · All time", season: SEASON,
  players: [EX.xavi, EX.iniesta, EX.busquets, EX.rodri, EX.pedri, EX.dejong, EX.goretzka, EX.gavi, EX.fermin, EX.bernal], mine: Array(10).fill(NO_STATS), note: "Example list." }
export const SAMPLE_VS: VsFill = { template: "vs", a: { ...EX.yamal, mark: "Nº 10" }, b: { ...EX.cardona, mark: "LB" }, title: "The Key Duel", match: "Barcelona 3–2 Villarreal · 22 Nov 2026",
  kicker: "LaLiga · Matchday 13", season: SEASON, winner: "Yamal", line: "67': beats Cardona and back-heels to Eric García. The cross ends in Navarro's own goal." }
export const SAMPLE_PLAYER: PlayerFill = { template: "player", p: EX.yamal, age: "19", foot: 82, verdict: "Build around him", scoreName: "Titan Score", pillars: YAMAL_PILLARS,
  chip: "Nomad 10", closest: ["Dembélé", "Olise", "Cherki"], team: "Barcelona", good: true, plus: "Gets the ball early, one against one", minus: "Being asked to hold the width all game",
  caption: "Yellow: where he gets the ball.\nThe run: inside onto his left foot.", phases: [5, 4, 3, 2, 3],
  tiles: [{ t: "Beats his man", plus: true }, { t: "Sees the last pass", plus: true }, { t: "Wants the ball", plus: true }, { t: "Penalties", plus: false }],
  shots: [{ src: "/examples/report/shot1.jpg", caption: "61': drives at Veiga and squares for Fermín" }, { src: "/examples/report/shot2.jpg", caption: "67': beats Cardona, back-heels to Eric García" }],
  matches: [{ date: "22 Nov", match: "Barcelona 3–2 Villarreal", line: "Missed a penalty; made two goals", grade: "8" }],
  note: "Example text. Pillar scores from Beck's Yamal card.|Example ratings and grade. Moments from Game Model Nº 03." }

/* ── blank forms, for a player the creator names ── */
export const blankCard = (p: PlayerInfo, scoreName: string): CardFill => ({ template: "card", p, season: SEASON, mine: NO_STATS, pillars: ZERO_PILLARS, scoreName, chip: "", closest: [], verdict: "" })
export const blankTop = (n: 5 | 10, first: PlayerInfo): TopFill => ({ template: "top", n, title: `My Top ${n}`, kicker: n === 5 ? "Favourites · Season 26/27" : "Favourites · All time", season: SEASON,
  players: Array.from({ length: n }, (_, i) => (i === 0 ? first : NO_PLAYER)), mine: Array(n).fill(NO_STATS), note: "" })
export const blankVs = (a: PlayerInfo): VsFill => ({ template: "vs", a, b: NO_PLAYER, title: "The Key Duel", match: "", kicker: "", season: SEASON, winner: "", line: "" })
export const blankPlayer = (p: PlayerInfo, scoreName: string): PlayerFill => ({ template: "player", p, age: "", foot: 50, verdict: "", scoreName, pillars: ZERO_PILLARS, chip: "", closest: [],
  team: p.club, good: true, plus: "", minus: "", caption: "", phases: [0, 0, 0, 0, 0], tiles: [], shots: [], matches: [], note: "" })

/* ── block makers ── */
const t = (x: number, y: number, w: number, text: string, style: "title" | "text" | "label", size: number, o: Partial<TextBlock> = {}): TextBlock =>
  ({ id: newId(), kind: "text", x, y, w, rot: 0, text, style, size, align: "left", color: style === "label" ? "muted" : "ink", plate: null, ...o })
const mono = (x: number, y: number, w: number, text: string, size: number, o: Partial<TextBlock> = {}) => t(x, y, w, text, "label", size, { font: "mono", ...o })
const slot = <T extends Block>(b: T, s: string): T => ({ ...b, slot: s, locked: false })
const arc = (s: string, x: number, y: number, scale: number, rot: number, o: Partial<ArcBlock> = {}): ArcBlock => slot({
  id: newId(), kind: "arc", x: x * K, y: y * K, w: 400 * scale * K, rot, face: "front", compact: false, shadow: true, name: "", sub: "", season: SEASON, mark: "", label: "", stats: [],
  pal: null, pic: NO_PIC, caseFor: "The case for", pillars: ZERO_PILLARS, scoreName: "Score", chip: "", closest: [], verdict: "", ...o,
}, s)
const handleOf = (h: string) => (h ? "@" + h : "@HANDLE")
/** The card pages' frame: the handle at the top left, a kicker at the top right, the studio light behind */
const cardPage = (handle: string, blocks: Block[], pal: ClubPalette): Report => ({
  v: 2, format: "4:5", mode: "night", paper: "#0e0f12", story: LIME, glow: false, seal: "br", sealSize: 2, blocks: [slot(mono(48 * K, 44 * K, 600 * K, handleOf(handle), 15 * K), "handle"), ...blocks],
  palette: pal, stripe: false, roles: [], actions: null, issue: null, paperStyle: "plain", fill: null, backdrop: "studio",
})
const kicker = () => slot(mono(432 * K, 44 * K, 600 * K, "", 15 * K, { align: "right" }), "kicker")
const title = (y: number) => slot(t(60 * K, y * K, 960 * K, "", "title", 72 * K, { align: "center", fit: true }), "title")

export function makeCard(handle: string, f: CardFill): Report {
  const front = cardPage(handle, [arc("front", 140, 115, 2, 0, { shadow: false })], f.p.pal ?? BARCA)
  const back = [front.blocks[0], arc("back", 140, 115, 2, 0, { face: "back", shadow: false })].map(b => ({ ...b, id: newId() }))
  return applyFill({ ...front, other: back, page: 0 }, f, false)
}
const TOP5_AT: [number, number, number][] = [[212, 196, -3], [588, 214, 3], [64, 628, -2], [400, 640, 1.5], [736, 628, 3]]
export function makeTop(handle: string, f: TopFill): Report {
  const cards = f.n === 5 ? TOP5_AT.map(([x, y, r], i) => arc("c" + i, x, y, 0.7, r))
    : Array.from({ length: 10 }, (_, i) => arc("c" + i, 32 + 208 * (i % 5), 236 + 292 * Math.floor(i / 5), 0.46, 0, { compact: true, shadow: false }))
  const ranks = slot({ id: newId(), kind: "ranks", x: 60 * K, y: (f.n === 5 ? 1062 : 868) * K, w: 960 * K, s: K, names: [], cols: f.n === 5 ? 1 : 2 } as Block, "ranks")
  const note = slot(t(48 * K, 1294 * K, 640 * K, "", "text", 13 * K, { color: "muted" }), "note")
  return applyFill(cardPage(handle, [kicker(), title(86), ...cards, ranks, note], f.players[0]?.pal ?? BARCA), f, false)
}
export function makeVs(handle: string, f: VsFill): Report {
  const blocks: Block[] = [kicker(), title(86),
    slot(mono(60 * K, 166 * K, 960 * K, "", 16 * K, { align: "center" }), "match"),
    arc("ca", 72, 236, 0.95, -3, { compact: true }), arc("cb", 630, 236, 0.95, 3, { compact: true }),
    slot({ id: newId(), kind: "badge", x: 484 * K, y: 450 * K, w: 112 * K, text: "VS" } as Block, "badge"),
    mono(96 * K, 860 * K, 400 * K, "Who won it?", 14 * K, { color: LIME }),
    slot(t(96 * K, 884 * K, 888 * K, "", "title", 60 * K, { fit: true }), "winner"),
    slot(t(96 * K, 950 * K, 760 * K, "", "text", 24 * K, { color: "#d9dadd", balance: true }), "line"),
  ]
  return applyFill(cardPage(handle, blocks, f.a.pal ?? BARCA), f, false)
}

/* ── Player Report: two pages on warm paper ── */
const D = 2 // the 800 × 1000 design on the 1600 × 2000 page
const header = (handle: string, page: string): Block[] => [
  { id: newId(), kind: "series", x: 40 * D, y: 32 * D, w: 360 * D, size: 15 * D, color: "a", text: handleOf(handle), mono: true },
  { id: newId(), kind: "series", x: 380 * D, y: 32 * D, w: 380 * D, size: 15 * D, color: "a", text: `Player report · Nº {n} · ${page}`, mono: true, align: "right" },
]
function playerPitch(): PitchBlock {
  // where he gets the ball (two zones), his usual run inside, and his dot with the shirt number
  const marks: Mark[] = [
    { id: newId(), kind: "zone", p: [0.875, 0.55], r: [0.1, 0.3], oval: false, hi: true, label: "", fill: "#edbb00" },
    { id: newId(), kind: "zone", p: [0.67, 0.31], r: [0.085, 0.13], oval: false, hi: true, label: "", fill: "#9c9a2c" },
    { id: newId(), kind: "pass", a: [0.86, 0.72], b: [0.6, 0.3], c: [0.83, 0.42], run: true, weight: 2, hi: false, head: "none", air: false, team: null },
    { id: newId(), kind: "player", team: 0, p: [0.87, 0.75], num: "10", name: "", side: "below", hi: true },
  ]
  const t0 = DEFAULT_TEAMS("Barcelona", "Opponents")
  return slot({ id: newId(), kind: "pitch", x: 54 * D, y: 182 * D, w: 302 * D, view: "half", dir: "up", look: "grass", turf: "#2f6b3f", teams: [{ ...t0[0], color: "#a50044" }, t0[1]], marks, crest: false, ms: 2.4, legend: false }, "pitch2")
}
export function makePlayer(handle: string, f: PlayerFill): Report {
  const p1: Block[] = [...header(handle, "1/2"),
    slot({ id: newId(), kind: "frame", x: 40 * D, y: 74 * D, w: 290 * D, h: 350 * D, pal: null, pic: NO_PIC } as Block, "frame"),
    slot({ id: newId(), kind: "facts", x: 360 * D, y: 74 * D, w: 400 * D, s: D, label: "Player", name: "", grid: [], foot: 50 } as Block, "facts"),
    slot({ id: newId(), kind: "verdict", x: 360 * D, y: 350 * D, w: 400 * D, s: D, label: "Verdict", text: "" } as Block, "verdict"),
    slot({ id: newId(), kind: "pillars", x: 40 * D, y: 456 * D, w: 340 * D, s: D, head: "1 · Good enough?", pillars: ZERO_PILLARS, scoreName: "Score", list: true } as Block, "pillars"),
    slot({ id: newId(), kind: "archetype", x: 410 * D, y: 456 * D, w: 350 * D, s: D, head: "2 · What kind?", chip: "", closest: [] } as Block, "archetype"),
    slot({ id: newId(), kind: "fit", x: 410 * D, y: 604 * D, w: 350 * D, s: D, head: "3 · Does he fit?", team: "", good: true, plus: "", minus: "" } as Block, "fit"),
    slot(t(40 * D, 955 * D, 420 * D, "", "text", 13 * D, { color: "muted" }), "note1"),
  ]
  const shot = (i: number) => slot({ id: newId(), kind: "photo", x: (40 + 380 * i) * D, y: 548 * D, w: 340 * D, h: 150 * D, rot: 0, src: "", nw: 340 * D, nh: 150 * D, ix: 0, iy: 0, iw: 340 * D,
    shape: "round", edge: "hard", border: "none", shadow: false, flip: false, tag: "Game shot" } as Block, "shot" + i)
  const p2: Block[] = [...header(handle, "2/2"),
    slot(t(40 * D, 70 * D, 720 * D, "", "title", 76 * D, { fit: true }), "title2"),
    { id: newId(), kind: "shape", x: 40 * D, y: 162 * D, w: 330 * D, h: 300 * D, shape: "box", stroke: "#2f6b3f", fill: "#2f6b3f", c2: null, pat: "solid", label: "", size: 20, dash: false } as Block,
    playerPitch(),
    slot(t(40 * D, 472 * D, 330 * D, "", "text", 14 * D, { color: "#3d3b36" }), "caption"),
    slot({ id: newId(), kind: "phases", x: 410 * D, y: 162 * D, w: 350 * D, s: D, head: "Phases", rows: [], tiles: [] } as Block, "phases"),
    mono(40 * D, 520 * D, 400 * D, "From your Live Analysis", 13 * D, { color: "a" }),
    shot(0), shot(1),
    slot(t(40 * D, 707 * D, 340 * D, "", "text", 14 * D, { color: "#3d3b36" }), "cap0"),
    slot(t(420 * D, 707 * D, 340 * D, "", "text", 14 * D, { color: "#3d3b36" }), "cap1"),
    slot({ id: newId(), kind: "watched", x: 40 * D, y: 776 * D, w: 720 * D, s: D, head: "Matches watched", rows: [], hint: "+ Give him a badge in a Game Report and the match appears here" } as Block, "watched"),
    slot(t(40 * D, 955 * D, 420 * D, "", "text", 13 * D, { color: "muted" }), "note2"),
  ]
  const r: Report = { v: 2, format: "4:5", mode: "bright", paper: "#f1eee6", story: null, glow: false, seal: "br", sealSize: 2, blocks: p1, palette: f.p.pal ?? BARCA, stripe: true, halves: true,
    roles: [], actions: null, issue: null, paperStyle: "plain", fill: null, other: p2, page: 0 }
  return applyFill(r, f, false)
}

/** The template for a fill: the player templates' one way in */
export function makePlayerTemplate(handle: string, f: Fill): Report | null {
  switch (f.template) {
    case "card": return makeCard(handle, f)
    case "top": return makeTop(handle, f)
    case "vs": return makeVs(handle, f)
    case "player": return makePlayer(handle, f)
    default: return null
  }
}
