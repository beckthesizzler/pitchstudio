/* Report and Design: the player templates' answers, onto their slot blocks (fill.ts calls these) */
import type { ArcBlock, Block, CardFill, MyStats, PlayerFill, PlayerInfo, Report, Stat, TopFill, VsFill } from "./model"

type Writer = (b: Block) => Block
const text = (t: string): Writer => b => (b.kind === "text" ? { ...b, text: t } : b)
const ORD = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"]
const has = (v: string) => !!v.trim() && v.trim() !== "0"
/** "Titan Score" → "Titan"; "Score" stays "Score": the score's short name on a card */
export const scoreShort = (name: string) => { const n = name.trim() || "Score"; return /^score$/i.test(n) ? "Score" : n.replace(/\s+score$/i, "") }
/** The creator's three numbers on a card, each hidden while it is 0 or empty */
export function statsOf(m: MyStats): Stat[] {
  const out: Stat[] = []
  if (has(m.watched)) out.push({ label: "Watched", value: m.watched.trim() })
  if (has(m.reports)) out.push({ label: "Reports", value: m.reports.trim() })
  if (m.score.trim()) out.push({ label: scoreShort(m.scoreName), value: m.score.trim() })
  else if (m.grade.trim()) out.push({ label: "My grade", value: m.grade.trim() })
  return out
}
const subOf = (p: PlayerInfo) => [p.pos, p.club].map(x => x.trim()).filter(Boolean).join(" · ")
const markOf = (p: PlayerInfo) => p.mark.trim() || (p.num.trim() ? "Nº " + p.num.trim() : "")
const front = (p: PlayerInfo, o: Partial<ArcBlock>): Writer => b => (b.kind === "arc" ? { ...b, name: p.name, sub: subOf(p), pal: p.pal, pic: p.pic, ...o } : b)

export function cardWriters(f: CardFill): Record<string, Writer> {
  const mark = markOf(f.p)
  return {
    front: front(f.p, { face: "front", season: f.season, mark, label: "Player card", stats: statsOf(f.mine) }),
    back: front(f.p, { face: "back", season: f.season, mark, label: "The back", pillars: f.pillars, scoreName: f.scoreName, chip: f.chip, closest: f.closest, verdict: f.verdict }),
  }
}
export function topWriters(f: TopFill): Record<string, Writer> {
  const out: Record<string, Writer> = { title: text(f.title.toUpperCase()), kicker: text(f.kicker), note: text(f.note),
    ranks: b => (b.kind === "ranks" ? { ...b, names: f.players.map(p => p.name.trim()) } : b) }
  f.players.forEach((p, i) => { out["c" + i] = front(p, { season: f.season, mark: ORD[i], label: "Nº " + String(i + 1).padStart(2, "0"), stats: f.n === 5 ? statsOf(f.mine[i] ?? { watched: "", reports: "", score: "", scoreName: "", grade: "" }) : [] }) })
  return out
}
export function vsWriters(f: VsFill): Record<string, Writer> {
  const side = (p: PlayerInfo) => front(p, { season: f.season, mark: p.mark.trim() || (p.num.trim() ? "Nº " + p.num.trim() : p.pos.trim().slice(0, 6)), label: p.club })
  return { title: text(f.title.toUpperCase()), match: text(f.match), kicker: text(f.kicker), winner: text(f.winner.toUpperCase()), line: text(f.line), ca: side(f.a), cb: side(f.b) }
}
const surname = (name: string) => name.trim().split(/\s+/).pop() ?? ""
export function playerWriters(f: PlayerFill): Record<string, Writer> {
  const [n1, n2] = f.note.split("|")
  const shot = (i: number): Writer => b => (b.kind === "photo" ? { ...b, src: f.shots[i]?.src ?? "", nw: 680, nh: 300, ix: 0, iy: 0, iw: b.w } : b)
  return {
    frame: b => (b.kind === "frame" ? { ...b, pic: f.p.pic, pal: f.p.pal } : b),
    facts: b => (b.kind === "facts" ? { ...b, name: f.p.name, foot: f.foot,
      grid: [{ label: "Club", value: f.p.club }, { label: "Position", value: f.p.pos }, { label: "Age", value: f.age }, { label: "Shirt", value: f.p.num.trim() ? "Nº " + f.p.num.trim() : "" }] } : b),
    verdict: b => (b.kind === "verdict" ? { ...b, text: f.verdict } : b),
    pillars: b => (b.kind === "pillars" ? { ...b, pillars: f.pillars, scoreName: f.scoreName } : b),
    archetype: b => (b.kind === "archetype" ? { ...b, chip: f.chip, closest: f.closest } : b),
    fit: b => (b.kind === "fit" ? { ...b, team: f.team, good: f.good, plus: f.plus, minus: f.minus } : b),
    note1: text(n1 ?? ""), note2: text(n2 ?? ""),
    title2: text(f.p.name.trim() ? `How ${surname(f.p.name).toUpperCase()} plays`.toUpperCase() : "HOW HE PLAYS"),
    caption: text(f.caption),
    pitch2: b => (b.kind === "pitch" ? { ...b, marks: b.marks.map(m => (m.kind === "player" && m.team === 0 ? { ...m, num: f.p.num.trim().slice(0, 3) } : m)),
      teams: [{ ...b.teams[0], color: f.p.pal?.a ?? b.teams[0].color }, b.teams[1]] } : b),
    phases: b => (b.kind === "phases" ? { ...b, rows: b.rows.length ? b.rows.map((q, i) => ({ ...q, v: f.phases[i] ?? 0 })) : f.phases.map((v, i) => ({ name: ["In possession", "Attacking transition", "Out of possession", "Defensive transition", "Set pieces"][i], v })), tiles: f.tiles.slice(0, 4) } : b),
    shot0: shot(0), shot1: shot(1), cap0: text(f.shots[0]?.caption ?? ""), cap1: text(f.shots[1]?.caption ?? ""),
    watched: b => (b.kind === "watched" ? { ...b, rows: f.matches.slice(0, 3) } : b),
  }
}
/** The player templates' sections, and the slots each one writes */
export const PLAYER_SECTION_SLOTS: Record<string, string[]> = {
  cplayer: ["front", "back"], cmine: ["front"], cback: ["back"],
  ttitle: ["title", "kicker"], tlist: ["c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "ranks"], tnote: ["note"],
  vtitle: ["title", "match", "kicker"], va: ["ca"], vb: ["cb"], vwin: ["winner", "line"],
  pwho: ["frame", "facts", "title2"], pverdict: ["verdict"], ppillars: ["pillars"], pkind: ["archetype"], pfit: ["fit"], pplays: ["pitch2", "caption", "phases"], pshots: ["shot0", "shot1", "cap0", "cap1"], pwatched: ["watched"],
}
export function playerFilled(f: CardFill | TopFill | VsFill | PlayerFill): boolean[] {
  switch (f.template) {
    case "card": return [!!f.p.name.trim(), !!statsOf(f.mine).length, f.pillars.some(p => p.v > 0) || !!f.verdict.trim()]
    case "top": return [!!f.title.trim(), f.players.some(p => p.name.trim()), !!f.note.trim()]
    case "vs": return [!!f.match.trim(), !!f.a.name.trim(), !!f.b.name.trim(), !!f.winner.trim()]
    case "player": return [!!f.p.name.trim(), !!f.verdict.trim(), f.pillars.some(p => p.v > 0), !!f.chip.trim(), !!f.team.trim(), f.phases.some(Boolean), f.shots.length > 0, f.matches.length > 0]
  }
}
export const reportPal = (r: Report, f: CardFill | TopFill | VsFill | PlayerFill) => (f.template === "card" || f.template === "player" ? f.p.pal ?? r.palette : f.template === "vs" ? f.a.pal ?? r.palette : f.players[0]?.pal ?? r.palette)
