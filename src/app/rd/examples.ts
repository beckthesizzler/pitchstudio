import type { Fixture, Squad } from "./model"

/* The example games and squads every template opens on until real match data is switched on (football-data.org),
   taken from Beckham's own reports. */

const S = (pos: "GK" | "DF" | "MF" | "FW", list: string, out: string[] = []) =>
  list.split(",").map(s => { const [name, num] = s.trim().split("#"); return { name: name.trim(), num: num?.trim(), pos, out: out.includes(name.trim()) || undefined } })

export const BARCA: Squad = {
  team: "Barcelona", short: "Barça", colour: "#a50044",
  men: [
    ...S("GK", "Joan García#13"),
    ...S("DF", "Koundé#23, Cubarsí#5, E. García#24, Gerard Martín#18, Balde#3"),
    ...S("MF", "Rodri#14, Olmo#20, Fermín#16, Gavi#6, Bernal#22, Pedri#8, De Jong#21", ["Pedri", "De Jong"]),
    ...S("FW", "Raphinha#11, Adeyemi#27, Gordon#17, Yamal#10", ["Yamal"]),
  ],
}
export const CITY: Squad = {
  team: "Manchester City", short: "Man City", colour: "#6cabdd",
  men: [
    ...S("GK", "Donnarumma#25, Trafford#1"),
    ...S("DF", "Khusanov#45, Dias#3, Gvardiol#24, O'Reilly#33, Nunes#27, Aït-Nouri#21"),
    ...S("MF", "Reijnders#4, Foden#47, Bernardo#20, Kovačić#8, Nico González#14, Enzo Fernández#15"),
    ...S("FW", "Haaland#9, Doku#11, Marmoush#7, Cherki#10, Savinho#26"),
  ],
}
export const VILLA: Squad = {
  team: "Aston Villa", short: "Villa", colour: "#7a1e3a",
  men: [
    ...S("GK", "Martínez#23"), ...S("DF", "Cash#2, Konsa#4, Mings#5, Digne#12, Torres#14"),
    ...S("MF", "Kamara#44, Tielemans#8, McGinn#7, Rogers#27, Bailey#31"), ...S("FW", "Watkins#11, Mbaye#19"),
  ],
}
export const MADRID: Squad = {
  team: "Real Madrid", short: "Madrid", colour: "#f4f4f4",
  men: [
    ...S("GK", "Courtois#1"), ...S("DF", "Carvajal#2, Militão#3, Huijsen#24, Carreras#18, Rüdiger#22"),
    ...S("MF", "Valverde#8, Tchouaméni#14, Bellingham#5, Güler#15, Camavinga#6"), ...S("FW", "Mbappé#10, Vinícius#7, Rodrygo#11"),
  ],
}
export const MALAGA: Squad = {
  team: "Málaga", short: "Málaga", colour: "#4f8fcb",
  men: [...S("GK", "Herrero#1"), ...S("DF", "Galilea#22, Montero#5, Murillo#3, Puga#2"), ...S("MF", "Dani Lorenzo#10, Izan Merino#6, Larrubia#7"), ...S("FW", "Chupete#9, Niño#11, Joaquín#17")],
}
export const SQUADS: Squad[] = [BARCA, CITY, VILLA, MADRID, MALAGA]

export const SHORT: Record<string, string> = { "Manchester City": "Man City", Barcelona: "Barcelona", "Aston Villa": "Aston Villa", "Real Madrid": "Real Madrid", "Málaga": "Málaga" }
export const SHORT_TEAM = (t: string) => SHORT[t] ?? t

export const FIXTURES: Fixture[] = [
  { id: "ex-city", home: "Barcelona", away: "Manchester City", hs: 2, as: 1, comp: "Champions League", round: "UCL Matchday 6", venue: "Camp Nou", date: "2026-12-08", status: "played",
    goals: [{ id: "g1", m: 34, name: "Fermín", side: "us" }, { id: "g2", m: 73, name: "Haaland", side: "them" }, { id: "g3", m: 78, name: "Raphinha", side: "us" }] },
  { id: "ex-malaga", home: "Málaga", away: "Barcelona", comp: "LaLiga", venue: "La Rosaleda", date: "2026-12-19", status: "next" },
  { id: "ex-madrid", home: "Barcelona", away: "Real Madrid", hs: 1, as: 2, comp: "LaLiga", venue: "Camp Nou", date: "2026-10-25", status: "played", goals: [] },
  { id: "ex-villa", home: "Barcelona", away: "Aston Villa", hs: 3, as: 0, comp: "Champions League", round: "UCL Matchday 4", venue: "Spotify Camp Nou", date: "2026-11-03", status: "played",
    goals: [{ id: "v1", m: 7, name: "Yamal", side: "us" }, { id: "v2", m: 52, name: "Raphinha", side: "us" }, { id: "v3", m: 64, name: "Raphinha", side: "us" }] },
]

export const squadOf = (team: string) => SQUADS.find(s => s.team === team || s.short === team)
