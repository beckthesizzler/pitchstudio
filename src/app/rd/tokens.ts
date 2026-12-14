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
  matrixP: [
    P("Blush and lime", "#f8e6ee", "#131318", "#a50044", "#1d4ed8", "#2f6e3e", "#d9f24c", { mut: "#5a4a52", card: "#ffffff", extra: { "--head": "#131318", "--q1": "#80b1e6", "--q1i": "#14161a", "--q2": "#a50044", "--q2i": "#ffffff", "--q3": "#dad2c7", "--q3i": "#1a1a1a", "--q4": "#d9f24c", "--q4i": "#14161a", "--pd": "#a50044" } }),
    P("Night", "#0f1013", "#f4f2ec", "#ff4d7d", "#5b8cff", "#173a26", "#d9f24c", { mut: "rgba(255,255,255,0.62)", card: "rgba(255,255,255,0.07)", extra: { "--head": "#ffffff", "--q1": "#2a4e8f", "--q1i": "#ffffff", "--q2": "#a50044", "--q2i": "#ffffff", "--q3": "#272a31", "--q3i": "#e9e6df", "--q4": "#cfe94a", "--q4i": "#14161a", "--pd": "#a50044" } }),
    P("Paper blue", "#eef2fb", "#14161a", "#1d4ed8", "#a50044", "#2f6e3e", "#f6d27a", { mut: "#5b6070", card: "#ffffff", extra: { "--head": "#14161a", "--q1": "#1d4ed8", "--q1i": "#ffffff", "--q2": "#6b0f2e", "--q2i": "#ffffff", "--q3": "#dfe5f2", "--q3i": "#14161a", "--q4": "#f6d27a", "--q4i": "#14161a", "--pd": "#1d4ed8" } }),
  ],
  matrixB: [
    P("Cream and garnet", "#faf5ee", "#2b2326", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a", { mut: "#6f666b", extra: { "--head": "#3b0b18", "--hot": "#f4e1e1", "--kick": "#a50044" } }),
    P("Blueprint", "#0f2a5c", "#ffffff", "#ff8aa8", "#ffffff", "#173a78", "#edbb00", { mut: "rgba(255,255,255,0.7)", extra: { "--head": "#ffffff", "--hot": "rgba(255,255,255,0.1)", "--kick": "#ff8aa8" } }),
    P("Night", "#121318", "#f1eee6", "#ff4d7d", "#8fb4ff", "#173a26", "#d8f34a", { mut: "rgba(255,255,255,0.62)", extra: { "--head": "#ffffff", "--hot": "rgba(224,36,94,0.16)", "--kick": "#ff4d7d" } }),
  ],
  iconGrid: [
    P("Highlighter", "#ffffff", "#17171a", "#a50044", "#1d4ed8", "#2f6e3e", "#edbb00", { mut: "#666666", extra: { "--bd": "#1b1b1b", "--c1": "#fde5d0", "--c2": "#fbd9d9", "--c3": "#fdf3c4", "--c4": "#f8d8ec", "--cs": "rgba(255,255,255,0.5)" } }),
    P("Kraft", "#efe4d0", "#2a2118", "#a50044", "#1f3a6e", "#2f6e3e", "#edbb00", { mut: "#6b5e4a", extra: { "--bd": "#2a2118", "--c1": "#f6d9b8", "--c2": "#f1c7bd", "--c3": "#f4e3a6", "--c4": "#e8cbd7", "--cs": "rgba(255,255,255,0.35)" } }),
    P("Night marker", "#14161a", "#f4f2ec", "#ff4d7d", "#8fb4ff", "#173a26", "#f6c544", { mut: "rgba(255,255,255,0.62)", extra: { "--bd": "#f4f2ec", "--c1": "#3a2a24", "--c2": "#3b2429", "--c3": "#38341f", "--c4": "#37243a", "--cs": "rgba(255,255,255,0.05)" } }),
  ],
  venn: [
    P("Soft", "#f7f6f3", "#1d1d1f", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a", { mut: "#5d5b57", card: "#ffffff", extra: { "--c1": "rgba(120,140,235,0.38)", "--c2": "rgba(250,215,80,0.46)", "--c3": "rgba(240,120,140,0.34)", "--t1": "#1f2d6e", "--t2": "#6b5600", "--t3": "#7a1230", "--pb": "#14161a" } }),
    P("Paper garnet", "#f1eee6", "#16161a", "#a50044", "#1d4ed8", "#2f6e3e", "#edbb00", { mut: "#5d5b57", card: "#fffaf0", extra: { "--c1": "rgba(29,78,216,0.3)", "--c2": "rgba(237,187,0,0.42)", "--c3": "rgba(165,0,68,0.3)", "--t1": "#173a9a", "--t2": "#8a6a00", "--t3": "#a50044", "--pb": "#16161a" } }),
    P("Night", "#101114", "#f4f2ec", "#ff4d7d", "#8fb4ff", "#173a26", "#d8f34a", { mut: "rgba(255,255,255,0.62)", card: "rgba(255,255,255,0.06)", extra: { "--c1": "rgba(91,140,255,0.34)", "--c2": "rgba(246,197,68,0.3)", "--c3": "rgba(224,36,94,0.34)", "--t1": "#8fb4ff", "--t2": "#f6c544", "--t3": "#ff6f98", "--pb": "#f4f2ec" } }),
  ],
  blank: [
    P("Cream", "#f3efe6", "#16161a", "#a50044", "#1d4ed8", "#2f6b45", "#e8b21a", { mut: "#6b675f", card: "#ffffff" }),
    P("Ink", "#0e0f12", "#f4f2ec", "#ff4d7d", "#8fb4ff", "#1f4d33", "#d8f34a"),
    P("Pitch", "#2f6b45", "#f6f4ec", "#d8f34a", "#ffffff", "#24593a", "#e8b21a", { mut: "rgba(255,255,255,0.7)", card: "rgba(255,255,255,0.1)" }),
    P("Garnet", "#a50044", "#ffffff", "#d8f34a", "#ffd1e0", "#2f6b45", "#e8b21a", { mut: "rgba(255,255,255,0.72)", card: "rgba(255,255,255,0.12)" }),
    P("Amber", "#e8b21a", "#16161a", "#7d0034", "#183a8f", "#2f6b45", "#16161a", { mut: "rgba(22,22,26,0.7)", card: "rgba(255,255,255,0.5)" }),
  ],
  articleS: [
    P("White and garnet", "#ffffff", "#222222", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a", { mut: "#6f6f6f", extra: { "--body": "#555555", "--box": "#f1efe9" } }),
    P("Cream", "#f7f2e8", "#2a2622", "#a50044", "#1f3a6e", "#2f6e3e", "#d8f34a", { mut: "#6f685c", extra: { "--body": "#5a544a", "--box": "#ebe3d3" } }),
    P("Night", "#121318", "#f4f2ec", "#ff4d7d", "#8fb4ff", "#173a26", "#d8f34a", { mut: "rgba(255,255,255,0.58)", extra: { "--body": "#b9b6ae", "--box": "#1d1f26" } }),
  ],
  articleC: [
    P("White and garnet", "#ffffff", "#222222", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a", { mut: "#7a7a7a", extra: { "--body": "#555555", "--box": "#d7d9d0" } }),
    P("Cream", "#f7f2e8", "#2a2622", "#a50044", "#1f3a6e", "#2f6e3e", "#d8f34a", { mut: "#6f685c", extra: { "--body": "#5a544a", "--box": "#e3dac6" } }),
    P("Night", "#121318", "#f4f2ec", "#ff4d7d", "#8fb4ff", "#173a26", "#d8f34a", { mut: "rgba(255,255,255,0.58)", extra: { "--body": "#b9b6ae", "--box": "#23252d" } }),
  ],
  zones: [
    P("Chalk", "#f1ede4", "#131318", "#a50044", "#1d4ed8", "#2f6b45", "#d8f34a", { mut: "#5c5a54", extra: { "--strong": "#d8f34a", "--strongf": "rgba(216,243,74,0.42)", "--sl": "#5c8a00", "--open": "#ff6a4d", "--openf": "rgba(255,106,77,0.28)", "--ol": "#d9452a", "--box": "#e4ddcf", "--rule": "rgba(0,0,0,0.12)", "--pbd": "#245238" } }),
    P("Night", "#101214", "#f4f2ec", "#ff4d7d", "#8fb4ff", "#1f4a31", "#d8f34a", { mut: "rgba(255,255,255,0.6)", extra: { "--strong": "#d8f34a", "--strongf": "rgba(216,243,74,0.34)", "--sl": "#b6e03a", "--open": "#ff7a5c", "--openf": "rgba(255,122,92,0.26)", "--ol": "#ff8a6e", "--box": "#1c1f23", "--rule": "rgba(255,255,255,0.12)", "--pbd": "#2f6b45" } }),
    P("Paper", "#fafaf7", "#1b1b1f", "#a50044", "#1d4ed8", "#3f7f56", "#d8f34a", { mut: "#6a675f", extra: { "--strong": "#c4e82a", "--strongf": "rgba(196,232,42,0.45)", "--sl": "#5c8a00", "--open": "#f2552e", "--openf": "rgba(242,85,46,0.24)", "--ol": "#d9452a", "--box": "#ece7da", "--rule": "rgba(0,0,0,0.12)", "--pbd": "#2f6044" } }),
  ],
  withWithout: [
    P("Cream and grass", "#f4eee3", "#1b1b1f", "#a50044", "#1d4ed8", "#2f6e3e", "#d8f34a", { extra: { "--off": "#7d7d7d" } }),
    P("Floodlit", "#0e0f12", "#f4f2ec", "#e0245e", "#5b8cff", "#173a26", "#d8f34a", { extra: { "--off": "#3a3c44" } }),
    P("Tactics paper", "#fafaf7", "#1f3a6e", "#a50044", "#1f3a6e", "#4f7a59", "#edbb00", { extra: { "--off": "#9a968c" } }),
  ],
}
