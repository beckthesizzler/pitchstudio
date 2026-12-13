import { newId, type Dot, type Pt, type Squad, type SquadMan } from "./model"

/* Formations for the one-tap buttons: where each role stands with the ball (compact and high) and without it (the block),
   in pitch units, attacking right (low y is the left flank). */

type Role = SquadMan["pos"]
export type Formation = { name: string; roles: Role[]; on: Pt[]; off: Pt[] }

const F = (name: string, roles: string, on: Pt[], off: Pt[]): Formation => ({ name, roles: roles.split(" ") as Role[], on, off })

export const FORMATIONS: Formation[] = [
  F("4-3-3", "GK DF DF DF DF MF MF MF FW FW FW",
    [[6, 34], [52, 10], [36, 24], [36, 44], [52, 58], [46, 34], [60, 23], [60, 45], [76, 8], [82, 34], [76, 60]],
    [[9, 34], [26, 12], [22, 26], [22, 42], [26, 56], [33, 34], [42, 24], [42, 44], [50, 10], [56, 34], [50, 58]]),
  F("4-2-3-1", "GK DF DF DF DF MF MF MF FW FW FW",
    [[6, 34], [58, 10], [37, 24], [37, 40], [41, 54], [47, 29], [52, 43], [67, 28], [73, 7], [80, 37], [72, 58]],
    [[10, 34], [27, 12], [24, 26], [24, 41], [27, 55], [36, 29], [37, 41], [48, 26], [44, 11], [53, 36], [44, 57]]),
  F("3-4-3", "GK DF DF DF MF MF MF MF FW FW FW",
    [[6, 34], [36, 20], [34, 34], [36, 48], [64, 7], [52, 28], [52, 40], [64, 61], [78, 16], [84, 34], [78, 52]],
    [[9, 34], [22, 22], [20, 34], [22, 46], [30, 8], [36, 28], [36, 40], [30, 60], [46, 18], [52, 34], [46, 50]]),
  F("4-4-2", "GK DF DF DF DF MF MF MF MF FW FW",
    [[6, 34], [50, 10], [36, 25], [36, 43], [50, 58], [68, 9], [52, 28], [52, 40], [68, 59], [80, 28], [80, 40]],
    [[9, 34], [24, 12], [22, 26], [22, 42], [24, 56], [36, 10], [36, 27], [36, 41], [36, 58], [50, 28], [50, 40]]),
  F("3-5-2", "GK DF DF DF MF MF MF MF MF FW FW",
    [[6, 34], [34, 21], [33, 34], [34, 47], [62, 7], [56, 24], [46, 34], [56, 44], [62, 61], [80, 28], [80, 40]],
    [[9, 34], [20, 22], [19, 34], [20, 46], [28, 8], [36, 24], [32, 34], [36, 44], [28, 60], [48, 28], [48, 40]]),
]
/* within each line, players are listed right to left (high y first): right-back, centre-backs, left-back… */
for (const f of FORMATIONS) {
  const idx = f.roles.map((r, i) => i)
  const order = idx.sort((a, b) => (f.roles[a] === f.roles[b] ? f.on[b][1] - f.on[a][1] : 0))
  const byRole = (role: string) => order.filter(i => f.roles[i] === role)
  const seq = [...byRole("GK"), ...byRole("DF"), ...byRole("MF"), ...byRole("FW")]
  f.on = seq.map(i => f.on[i]); f.off = seq.map(i => f.off[i])
}

export const formation = (name: string) => FORMATIONS.find(f => f.name === name) ?? FORMATIONS[0]

/** Eleven players for a formation from a squad: fit players first, by position, then anyone left */
export function pickXI(squad: Squad | undefined, f: Formation): (SquadMan | null)[] {
  const pool = (squad?.men ?? []).filter(m => !m.out)
  const used = new Set<SquadMan>()
  const out: (SquadMan | null)[] = f.roles.map(r => { const m = pool.find(p => p.pos === r && !used.has(p)); if (m) used.add(m); return m ?? null })
  return out.map(m => { if (m) return m; const any = pool.find(p => !used.has(p) && p.pos !== "GK"); if (any) used.add(any); return any ?? null })
}

/** The Game Report's pitch: 11 solid dots with the ball, each joined to a hollow ring without it */
export function pairedXI(squad: Squad | undefined, name: string): Dot[] {
  const f = formation(name), xi = pickXI(squad, f)
  return f.on.flatMap((p, i) => {
    const id = newId()
    return [{ id, t: "on", name: xi[i]?.name ?? "", num: xi[i]?.num, x: p[0], y: p[1] } as Dot, { id: newId(), t: "off", x: f.off[i][0], y: f.off[i][1], pair: id } as Dot]
  })
}

/** The kind of dot a pitch's players are drawn as (the most common one among named dots) */
export function mainType(dots: Dot[]): string | null {
  const n = new Map<string, number>()
  for (const d of dots) if (d.name !== undefined && d.t !== "off") n.set(d.t, (n.get(d.t) ?? 0) + 1)
  const best = [...n.entries()].sort((a, b) => b[1] - a[1])[0]
  return best && best[1] >= 7 ? best[0] : null
}

/** Re-lays existing players in a formation (names kept, in order) */
export function relay(dots: Dot[], name: string, type = "on", ghost = "off"): Dot[] {
  const f = formation(name)
  const on = dots.filter(d => d.t === type)
  return dots.map(d => {
    if (d.t === type) { const i = on.indexOf(d); return i < 11 ? { ...d, x: f.on[i][0], y: f.on[i][1] } : d }
    if (d.t === ghost && d.pair) { const i = on.findIndex(o => o.id === d.pair); return i >= 0 && i < 11 ? { ...d, x: f.off[i][0], y: f.off[i][1] } : d }
    return d
  })
}

/** A short form of a name for a pitch label ("Gerard Martín" → "Martín", "Joan García" stays) */
export const shortName = (n: string) => n
