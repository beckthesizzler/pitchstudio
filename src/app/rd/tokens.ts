/* Report and Design: the shared look. Type, studio colours and every template's palettes.
   A palette is a set of CSS variables put on the page, so one − or + recolours the whole template. */

export const COND = "'Barlow Condensed', 'Inter', sans-serif"
export const INTER = "'Inter', system-ui, sans-serif"
export const MONO = "'JetBrains Mono', ui-monospace, monospace"
export const HAND = "'Kalam', 'Comic Sans MS', cursive"
export const SERIF = "'Lora', Georgia, serif"

// the studio (the screens around the page)
export const NIGHT = "#0e0f12", PANEL = "#16171b", PANEL2 = "#1d1e23", LINE = "rgba(255,255,255,0.09)", LIME = "#d8f34a", INK = "#0e0f12"
export const DOOR = { match: "#7d0034", player: "#183a8f", idea: "#e8b21a" } as const

export type Pal = {
  name: string
  bg: string; ink: string; acc: string; acc2: string; pitch: string; gold: string
  mut?: string      // quiet text
  line?: string     // rules and dividers
  card?: string     // boxes on the page
  light?: string    // pitch lines and labels
  extra?: Record<string, string>
}

const P = (name: string, bg: string, ink: string, acc: string, acc2: string, pitch: string, gold: string, more: Partial<Pal> = {}): Pal =>
  ({ name, bg, ink, acc, acc2, pitch, gold, ...more })

/** The CSS variables a palette puts on the page */
export function palVars(p: Pal): Record<string, string> {
  const dark = isDark(p.bg)
  return {
    "--bg": p.bg, "--ink": p.ink, "--acc": p.acc, "--acc2": p.acc2, "--pitch": p.pitch, "--gold": p.gold,
    "--mut": p.mut ?? (dark ? "rgba(255,255,255,0.62)" : "#6b675f"),
    "--line": p.line ?? (dark ? "rgba(255,255,255,0.85)" : "#1b1b1b"),
    "--card": p.card ?? (dark ? "rgba(255,255,255,0.06)" : "#ffffff"),
    "--light": p.light ?? "rgba(255,255,255,0.92)",
    "--q": dark ? "rgba(255,255,255,0.42)" : "rgba(40,36,30,0.42)",
    ...(p.extra ?? {}),
  }
}

export function isDark(hex: string) {
  const h = hex.replace("#", "")
  if (h.length < 6) return false
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
  return 0.299 * r + 0.587 * g + 0.114 * b < 128
}

/* Image 40 and 41: three palettes per template; the first is the default. */
export const PALETTES: Record<string, Pal[]> = {
  gameReport: [
    P("Cream Blaugrana", "#f1eee6", "#16161a", "#a50044", "#1d4ed8", "#2f6e3e", "#edbb00"),
    P("Night Match", "#0e0f12", "#f4f2ec", "#e0245e", "#5b8cff", "#173a26", "#f6c544"),
    P("Senyera", "#fdf6e3", "#1b1a17", "#d0021b", "#1f3a6e", "#3b7a4e", "#fcc200"),
  ],
  micro: [
    P("Cream", "#f4eee3", "#16161a", "#a50044", "#1f3a6e", "#e8e0cf", "#d8f34a"),
    P("Chalkboard", "#1d2b25", "#f2efe6", "#ff7aa2", "#f2efe6", "#2a4236", "#f6c544", { card: "rgba(255,255,255,0.07)" }),
    P("Blueprint", "#0f2a5c", "#ffffff", "#ff5a7a", "#ffffff", "#173a78", "#edbb00", { card: "rgba(255,255,255,0.08)" }),
  ],
  microA: [
    P("Floodlight gold", "#0b0d12", "#ffffff", "#f6c544", "#8fb4ff", "#163524", "#f6c544"),
    P("Garnet night", "#14060c", "#ffffff", "#ff4d7d", "#f6c544", "#163524", "#f6c544"),
    P("Ice", "#0e1a2b", "#ffffff", "#7ee0ff", "#f6c544", "#15304a", "#f6c544"),
  ],
  microB: [
    P("Blau column", "#fafaf7", "#16161a", "#a50044", "#1d4ed8", "#eceee6", "#edbb00", { extra: { "--col": "#1d4ed8", "--colink": "#ffffff", "--num": "#a50044" } }),
    P("Garnet column", "#fafaf7", "#16161a", "#1d4ed8", "#a50044", "#eceee6", "#edbb00", { extra: { "--col": "#a50044", "--colink": "#ffffff", "--num": "#1d4ed8" } }),
    P("Gold column", "#fffaf0", "#16161a", "#a50044", "#14161a", "#eceee6", "#edbb00", { extra: { "--col": "#edbb00", "--colink": "#14161a", "--num": "#a50044" } }),
  ],
  microC: [
    P("Garnet dark", "#121318", "#ffffff", "#ff4d7d", "#8fb4ff", "#1d3a2b", "#d8f34a", { extra: { "--num": "#a50044" } }),
    P("Blue dark", "#0d1530", "#ffffff", "#5b8cff", "#f6c544", "#1d3a2b", "#d8f34a", { extra: { "--num": "#1d4ed8" } }),
    P("Mono", "#121318", "#f1eee6", "#f1eee6", "#8b8f99", "#24262c", "#d8f34a", { extra: { "--num": "#3a3c44" } }),
  ],
  journal: [
    P("Cream and navy ink", "#f4eee3", "#1f3a6e", "#a50044", "#1f3a6e", "#e8e0cf", "#edbb00"),
    P("Notebook", "#fbfaf4", "#2346a8", "#d0021b", "#2346a8", "#e9e6dc", "#9a968c"),
    P("Night bus", "#14161a", "#f6d27a", "#e0245e", "#8fb4ff", "#22252c", "#f6d27a"),
  ],
  formations: [
    P("Cream and grass", "#f4eee3", "#14161a", "#c8325a", "#2563eb", "#4f8a5b", "#f2c94c"),
    P("Floodlit", "#0e0f12", "#ffffff", "#e0245e", "#5b8cff", "#173a26", "#f6c544"),
    P("Tactics paper", "#fafaf7", "#1f3a6e", "#a50044", "#1f3a6e", "#e8e0cf", "#edbb00"),
  ],
  playerReport: [
    P("Paper", "#f1eee6", "#14161a", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a"),
    P("Paper blue", "#eef2fb", "#14161a", "#1d4ed8", "#a50044", "#2f6e3e", "#edbb00"),
    P("Ink", "#14161a", "#f1eee6", "#f6d27a", "#e0245e", "#173a26", "#d8f34a", { card: "rgba(255,255,255,0.06)" }),
  ],
  playerCard: [
    P("Paper", "#f1eee6", "#14161a", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a"),
    P("Paper blue", "#eef2fb", "#14161a", "#1d4ed8", "#a50044", "#2f6e3e", "#edbb00"),
    P("Ink", "#14161a", "#f1eee6", "#1b1c22", "#e0245e", "#173a26", "#d8f34a"),
  ],
  playerAnalysis: [
    P("Garnet", "#a50044", "#ffffff", "#6b0f2e", "#f6d27a", "#6b0f2e", "#f6d27a", { mut: "rgba(255,255,255,0.72)", extra: { "--hot": "#f6d27a" } }),
    P("Blau", "#1d4ed8", "#ffffff", "#0f2a7a", "#edbb00", "#0f2a7a", "#edbb00", { mut: "rgba(255,255,255,0.72)", extra: { "--hot": "#edbb00" } }),
    P("Black kit", "#0e0f12", "#ffffff", "#1b1c22", "#e0245e", "#1b1c22", "#f6d27a", { mut: "rgba(255,255,255,0.66)", extra: { "--hot": "#f6d27a" } }),
  ],
  top: [
    P("Night", "#0e0f12", "#ffffff", "#a50044", "#1f2026", "#2c2e36", "#d8f34a", { extra: { "--first": "#f0b400", "--firstsh": "#6b0f2e", "--kick": "#d8f34a", "--pack": "rgba(255,255,255,0.16)", "--packn": "#d6d6d6", "--packr": "#8b8f99" } }),
    P("Garnet", "#a50044", "#ffffff", "#0e0f12", "#6b0f2e", "#82163a", "#f6d27a", { extra: { "--first": "#d8f34a", "--firstsh": "#000000", "--kick": "#f6d27a", "--pack": "rgba(255,255,255,0.28)", "--packn": "#ffffff", "--packr": "#f3c6d6" } }),
    P("Cream", "#f1eee6", "#14161a", "#a50044", "#14161a", "#2c2e36", "#d8f34a", { extra: { "--first": "#f0b400", "--firstsh": "#6b0f2e", "--kick": "#a50044", "--pack": "rgba(0,0,0,0.16)", "--packn": "#14161a", "--packr": "#8b867c" } }),
  ],
  phaseWheel: [
    P("Slate", "#2b3033", "#ffffff", "#a50044", "#353b3e", "#3a4144", "#d8f34a", { mut: "#a9b0b3", extra: { "--st": "#66bb6a", "--ne": "#ccb055", "--we": "#e07b55", "--lo": "#5fb6b8", "--box": "#3a4144", "--tick": "#f6c544" } }),
    P("Night", "#0e0f12", "#ffffff", "#a50044", "#1b1d22", "#1f2026", "#d8f34a", { mut: "#9a9da6", extra: { "--st": "#5fcf72", "--ne": "#e3c04f", "--we": "#ff7f5a", "--lo": "#5ec8d0", "--box": "#1b1d22", "--tick": "#f6c544" } }),
    P("Paper", "#f1eee6", "#16161a", "#a50044", "#e3ddd0", "#e3ddd0", "#a50044", { mut: "#6b675f", extra: { "--st": "#3f9a4c", "--ne": "#c39a1f", "--we": "#d4623a", "--lo": "#3e9ca3", "--box": "#e6e0d3", "--tick": "#a50044" } }),
  ],
  withWithout: [
    P("Cream and grass", "#f4eee3", "#1b1b1f", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a", { extra: { "--off": "#7d7d7d" } }),
    P("Floodlit", "#0e0f12", "#f4f2ec", "#e0245e", "#5b8cff", "#173a26", "#d8f34a", { extra: { "--off": "#3a3c44" } }),
    P("Tactics paper", "#fafaf7", "#1f3a6e", "#a50044", "#1f3a6e", "#4f7a59", "#edbb00", { extra: { "--off": "#9a968c" } }),
  ],
}
