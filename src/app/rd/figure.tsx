/* The drawn player that stands in for your own photo in every example: a flat face, a kit and crossed arms, with a
   white sticker edge. Drawn as SVG so it stays sharp at any export size. Never a real photo of anyone. */

export type Hair = "short" | "flat" | "curly" | "side" | "buzz" | "swept" | "bald"
export type Kit = "barca" | "inter" | "city" | "red" | "redgold" | "white" | "navy"
export type Look = { skin: string; hair: Hair; hairC: string; kit: Kit; arms?: boolean }

export const SKIN = { light: "#f2cba8", fair: "#e8b48a", tan: "#d9a074", brown: "#b8794f", deep: "#8a5636" }
export const HAIRC = { dark: "#2a1b14", brown: "#6b4426", light: "#8a5a34", blond: "#d6b06a", black: "#121212" }

const KITS: Record<Kit, { a: string; b?: string; collar: string }> = {
  barca: { a: "#a50044", b: "#1d4ed8", collar: "#edbb00" },
  inter: { a: "#111214", b: "#1d4ed8", collar: "#c9a24a" },
  city: { a: "#6cabdd", collar: "#1c2c5b" },
  red: { a: "#e0242b", collar: "#ffffff" },
  redgold: { a: "#e0242b", collar: "#edbb00" },
  white: { a: "#f4f4f4", collar: "#c9a24a" },
  navy: { a: "#1f3a6e", collar: "#edbb00" },
}

const shade = (hex: string, k: number) => {
  const h = hex.replace("#", ""), n = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
  return "#" + n.map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0")).join("")
}

function hairPath(h: Hair): string {
  switch (h) {
    case "flat": return "M55,82 L55,30 Q55,22 64,22 L136,22 Q145,22 145,30 L145,82 C139,62 124,54 100,54 C77,54 61,62 55,82 Z"
    case "buzz": return "M56,74 C56,44 78,32 100,32 C122,32 144,44 144,74 C136,60 120,54 100,54 C80,54 64,60 56,74 Z"
    case "side": return "M53,84 C48,44 74,22 104,24 C130,25 152,42 147,84 C142,64 130,52 112,50 C98,58 76,60 62,62 C58,68 55,76 53,84 Z"
    case "swept": return "M54,82 C50,40 78,20 106,22 C134,24 152,44 146,82 C140,60 126,50 104,52 C86,52 64,58 54,82 Z"
    case "bald": return ""
    default: return "M54,80 C51,42 78,24 100,24 C123,24 149,40 146,80 C140,62 125,52 100,52 C78,52 62,60 54,80 Z"
  }
}

export function Figure({ look, size = 200, crop = "bust", outline = true }: { look: Look; size?: number; crop?: "bust" | "head"; outline?: boolean }) {
  const k = KITS[look.kit]
  const skin = look.skin, dark = shade(skin, 0.82), line = shade(skin, 0.62)
  const id = `fg${look.kit}${look.hair}${skin.slice(1)}${crop}`
  const vb = crop === "head" ? "22 6 156 170" : "16 0 168 240"
  const shirt = "M24,244 C24,206 30,184 52,172 C66,164 78,156 86,150 L114,150 C122,156 134,164 148,172 C170,184 176,206 176,244 Z"
  const curly = look.hair === "curly"
  const hp = hairPath(look.hair)
  const silhouette = (stroke: string, w: number) => (
    <g fill={stroke} stroke={stroke} strokeWidth={w} strokeLinejoin="round">
      <path d={shirt} />
      <rect x={84} y={110} width={32} height={46} />
      <ellipse cx={100} cy={82} rx={47} ry={53} />
      <ellipse cx={53} cy={88} rx={10} ry={14} /><ellipse cx={147} cy={88} rx={10} ry={14} />
      {hp && <path d={hp} />}
      {curly && [56, 70, 85, 100, 115, 130, 144].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 34 : 42} r={13} />)}
      {curly && [62, 80, 100, 120, 138].map((x, i) => <circle key={"b" + i} cx={x} cy={26} r={12} />)}
    </g>
  )
  return (
    <svg viewBox={vb} width={size} height={(size * (crop === "head" ? 170 : 240)) / (crop === "head" ? 156 : 168)} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <clipPath id={`${id}s`}><path d={shirt} /></clipPath>
      </defs>
      {outline && silhouette("#ffffff", 10)}
      {/* kit */}
      <path d={shirt} fill={k.a} />
      {k.b && <g clipPath={`url(#${id}s)`}>{[40, 72, 104, 136, 168].map(x => <rect key={x} x={x - 9} y={140} width={17} height={110} fill={k.b} />)}</g>}
      {/* neck */}
      <rect x={86} y={112} width={28} height={42} fill={dark} />
      <path d="M84,150 L100,172 L116,150" fill="none" stroke={k.collar} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
      {/* ears and face */}
      <ellipse cx={53} cy={88} rx={10} ry={14} fill={dark} />
      <ellipse cx={147} cy={88} rx={10} ry={14} fill={dark} />
      <ellipse cx={100} cy={82} rx={47} ry={53} fill={skin} />
      {/* hair */}
      {hp && <path d={hp} fill={look.hairC} />}
      {curly && <g fill={look.hairC}>{[56, 70, 85, 100, 115, 130, 144].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 34 : 42} r={13} />)}{[62, 80, 100, 120, 138].map((x, i) => <circle key={"b" + i} cx={x} cy={26} r={12} />)}</g>}
      {/* features */}
      <rect x={72} y={66} width={20} height={5} rx={2.5} fill={look.hairC === HAIRC.blond ? shade(look.hairC, 0.6) : "#24160f"} transform="rotate(-6 82 68)" />
      <rect x={108} y={66} width={20} height={5} rx={2.5} fill={look.hairC === HAIRC.blond ? shade(look.hairC, 0.6) : "#24160f"} transform="rotate(6 118 68)" />
      <ellipse cx={82} cy={84} rx={4.2} ry={4.8} fill="#1d130e" />
      <ellipse cx={118} cy={84} rx={4.2} ry={4.8} fill="#1d130e" />
      <path d="M100,86 C97,96 95,101 97,105 C99,107 103,106 104,104" fill="none" stroke={line} strokeWidth={3.2} strokeLinecap="round" />
      <path d="M86,114 Q100,123 114,114" fill="none" stroke="#5a2f22" strokeWidth={3.4} strokeLinecap="round" />
      {/* crossed arms */}
      {look.arms !== false && crop === "bust" && <g>
        <path d="M30,214 C40,200 70,198 100,200 L166,206 C178,208 180,226 168,230 L104,228 C78,228 50,232 36,232 C26,232 24,220 30,214 Z" fill={dark} />
        <path d="M40,218 C56,208 90,206 120,210 L170,218 C176,226 172,236 162,236 L110,234 C80,234 56,238 44,236 C34,234 34,224 40,218 Z" fill={shade(skin, 0.9)} />
      </g>}
    </svg>
  )
}

/* The example players, by name: how each is drawn. */
export const LOOKS: Record<string, Look> = {
  Pedri: { skin: SKIN.tan, hair: "short", hairC: HAIRC.dark, kit: "barca" },
  "De Jong": { skin: SKIN.light, hair: "side", hairC: HAIRC.light, kit: "barca" },
  "Fermín": { skin: SKIN.tan, hair: "buzz", hairC: HAIRC.dark, kit: "barca" },
  Gavi: { skin: SKIN.tan, hair: "curly", hairC: HAIRC.black, kit: "barca" },
  Bernal: { skin: SKIN.deep, hair: "flat", hairC: HAIRC.black, kit: "barca" },
  Yamal: { skin: SKIN.brown, hair: "short", hairC: HAIRC.black, kit: "barca" },
  "Lamine Yamal": { skin: SKIN.brown, hair: "short", hairC: HAIRC.black, kit: "barca" },
  Vitinha: { skin: SKIN.tan, hair: "curly", hairC: HAIRC.black, kit: "navy" },
  Rice: { skin: SKIN.light, hair: "side", hairC: HAIRC.brown, kit: "red" },
  Wirtz: { skin: SKIN.light, hair: "swept", hairC: HAIRC.brown, kit: "redgold" },
  Musiala: { skin: SKIN.brown, hair: "buzz", hairC: HAIRC.black, kit: "red" },
  Kimmich: { skin: SKIN.light, hair: "swept", hairC: HAIRC.blond, kit: "red" },
  Bastoni: { skin: SKIN.light, hair: "side", hairC: HAIRC.dark, kit: "inter" },
  "Cubarsí": { skin: SKIN.light, hair: "short", hairC: HAIRC.dark, kit: "barca" },
  Xavi: { skin: SKIN.fair, hair: "buzz", hairC: HAIRC.dark, kit: "barca" },
  Iniesta: { skin: SKIN.light, hair: "buzz", hairC: HAIRC.light, kit: "barca" },
  Olmo: { skin: SKIN.fair, hair: "side", hairC: HAIRC.dark, kit: "barca" },
  Rodri: { skin: SKIN.fair, hair: "side", hairC: HAIRC.brown, kit: "barca" },
}
const LOWER = new Map(Object.entries(LOOKS).map(([k, v]) => [k.toLowerCase(), v]))
export const lookFor = (name: string): Look => { const n = name.trim().toLowerCase(); return LOWER.get(n) ?? LOWER.get(n.split(" ").slice(-1)[0]) ?? { skin: SKIN.fair, hair: "short", hairC: HAIRC.dark, kit: "barca" } }
