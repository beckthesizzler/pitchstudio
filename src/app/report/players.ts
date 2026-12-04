/* Report and Design: what the player templates know about the creator's own work. Nothing here comes from a stats feed:
   WATCHED, REPORTS and the score are counted from the creator's reports, names compared ignoring case and accents. */
import { supabase } from "../lib/supabase"
import { norm } from "./fill"
import type { Fill, MyStats, Pic, PlayerInfo, Report, Watched } from "./model"
import { pillarTotal } from "./cards"
import { scoreShort } from "./pfill"

export type Saved = { id: string; title: string; updated_at: string; r: Report }

/** One name is the other, ignoring case and accents, or a one-word name is the other's first or last word
 *  ("Yamal" and "Lamine Yamal", "Fermín" and "Fermin Lopez", as names are written on a pitch) */
export function sameName(a: string, b: string) {
  const x = norm(a).replace(/\s+/g, " "), y = norm(b).replace(/\s+/g, " ")
  if (!x || !y) return false
  if (x === y) return true
  const one = (w: string, full: string) => { const ws = full.split(" "); return !w.includes(" ") && w.length > 2 && ws.length > 1 && (ws[0] === w || ws[ws.length - 1] === w) }
  return one(x, y) || one(y, x)
}
/** The players a report is about */
export function playersIn(f: Fill | null | undefined): PlayerInfo[] {
  if (!f) return []
  if (f.template === "card" || f.template === "player") return [f.p]
  if (f.template === "vs") return [f.a, f.b]
  if (f.template === "top") return f.players
  return []
}
/** Game Reports where a player of this name wears a badge (a tag on the pitch): the match and the badge's words */
export function badgesFor(name: string, saved: Saved[]): { s: Saved; tag: string }[] {
  const out: { s: Saved; tag: string }[] = []
  for (const s of saved) {
    if (s.r.fill?.template !== "game") continue
    for (const b of s.r.blocks) {
      if (b.kind !== "pitch") continue
      const m = b.marks.find(m => m.kind === "player" && m.tag?.trim() && sameName(m.name.split(" / ")[0], name))
      if (m && m.kind === "player") { out.push({ s, tag: m.tag!.trim() }); break }
    }
  }
  return out
}
/** The creator's latest Player Report on this player */
export const latestPlayerReport = (name: string, saved: Saved[], except = "") =>
  saved.filter(s => s.id !== except && s.r.fill?.template === "player" && sameName(s.r.fill.p.name, name)).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] ?? null

/** WATCHED, REPORTS and the score (or the grade, typed) for a player, from the creator's own reports. self: the report being made counts as one */
export function myStats(name: string, saved: Saved[], self: string, grade = "", selfCounts = true): MyStats {
  if (!name.trim()) return { watched: "", reports: "", score: "", scoreName: "", grade }
  const watched = badgesFor(name, saved).length
  const about = saved.filter(s => s.id !== self && !s.r.binnedAt && ["player", "card", "vs"].includes(s.r.fill?.template ?? "") && playersIn(s.r.fill).some(p => sameName(p.name, name))).length + (selfCounts ? 1 : 0)
  const pr = latestPlayerReport(name, saved, self), f = pr?.r.fill?.template === "player" ? pr.r.fill : null
  const total = f ? pillarTotal(f.pillars) : 0
  return { watched: String(watched), reports: String(about), score: total ? String(total) : "", scoreName: f ? scoreShort(f.scoreName) : "", grade }
}
/** The matches a Player Report lists: Game Reports where he has a badge, newest first */
export function watchedRows(name: string, saved: Saved[]): Watched[] {
  return badgesFor(name, saved).sort((a, b) => b.s.updated_at.localeCompare(a.s.updated_at)).slice(0, 3).map(({ s, tag }) => {
    const g = s.r.fill?.template === "game" ? s.r.fill : null
    const date = /(\d{1,2} [A-Z][a-z]{2})/.exec(g?.meta ?? "")?.[1] ?? new Date(s.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    const title = (t: string) => t.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())
    return { date, match: g ? [title(g.home), g.score, title(g.away)].filter(Boolean).join(" ") : s.title, line: tag.slice(0, 48), grade: "" }
  })
}
/** The picture used for this player last time, newest report first */
export function lastPic(name: string, saved: Saved[], except = ""): Pic | null {
  for (const s of [...saved].sort((a, b) => b.updated_at.localeCompare(a.updated_at))) {
    if (s.id === except) continue
    const p = playersIn(s.r.fill).find(p => p.pic.src && !p.pic.src.startsWith("/examples/") && sameName(p.name, name))
    if (p) return p.pic
  }
  return null
}

/* ── names to suggest: your saved squads, then your club's real squad, then names you've typed before ── */
export type Hint = { name: string; num: string; club: string; pos: string }
type SquadMan = { n: string; f?: string; num?: number | null; pos?: string | null }
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 -]/g, " ").replace(/\s+/g, " ").trim()
const title = (t: string) => t.toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase())
export async function playerHints(club: string): Promise<Hint[]> {
  const out: Hint[] = [], keys = new Set<string>()
  const add = (h: Hint) => { const k = plain(h.name); if (k && !keys.has(k)) { keys.add(k); out.push(h) } }
  try {
    const squads = JSON.parse(localStorage.getItem("ps-squads") || "[]")
    if (Array.isArray(squads)) for (const q of squads) for (const p of Array.isArray(q?.players) ? q.players : [])
      if (typeof p?.name === "string" && p.name.trim()) add({ name: p.name.trim(), num: String(p.num ?? "").slice(0, 3), club: String(q.teamName || q.name || "").slice(0, 30), pos: "" })
  } catch { /* no squads saved */ }
  const q = plain(club)
  if (q.length >= 3) try {
    const { data } = await (supabase as any).from("squad_cache").select("name, search, squad").ilike("search", `%${q}%`).limit(4)
    const row = ((data ?? []) as { name: string; squad: SquadMan[] }[]).find(r => Array.isArray(r.squad) && r.squad.length)
    const clubName = title(club.replace(/^(fc|cf)\s+|\s+(fc|cf)$/gi, ""))
    for (const m of row?.squad ?? []) add({ name: m.f && m.f.length <= 40 ? m.f : m.n, num: m.num ? String(m.num) : "", club: clubName, pos: (m.pos ?? "").replace(/-/g, " ") })
  } catch { /* the squads aren't kept yet */ }
  try {
    const names = JSON.parse(localStorage.getItem("ps-recent-names") || "[]")
    if (Array.isArray(names)) for (const n of names.slice(0, 200)) if (typeof n === "string" && n.trim().length > 1) add({ name: title(n.trim()), num: "", club: "", pos: "" })
  } catch { /* none */ }
  return out
}
export const matchHints = (hints: Hint[], typed: string) => {
  const t = plain(typed)
  if (!t) return []
  return hints.filter(h => plain(h.name).split(" ").some(w => w.startsWith(t)) || plain(h.name).startsWith(t)).slice(0, 6)
}
