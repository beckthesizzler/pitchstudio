/* Report and Design: the CornerArc card and the blocks of the player pages.
   The card is built at 400 × 560 (5:7) and scaled as a whole, so nothing inside reflows.
   The player page blocks are laid out in the 800 × 1000 design's numbers and scaled by s (2 on a 1600-wide page). */
import { balancedWrap, textWidth } from "./Draw"
import type { ArcBlock, ArchetypeBlock, BadgeBlock, ChipsBlock, ClubPalette, FactsBlock, FitBlock, FrameBlock, PhasesBlock, Pic, Pillar, PillarsBlock, RanksBlock, SitsBlock, VerdictBlock, WatchedBlock } from "./model"

const COND = "'Barlow Condensed', 'Inter', sans-serif"
const MONO = "'JetBrains Mono', ui-monospace, monospace"
const SANS = "'Inter', sans-serif"
export const LIME = "#d8f34a", NIGHT = "#0e0f12", PANEL = "#14161a", PAPER = "#f1eee6"
const GREY = "#a0a2a9", DIM = "#75777d"
const clean = (s: string) => s.split("").filter(ch => /[a-zA-Z0-9]/.test(ch)).join("")
export const BARCA: ClubPalette = { a: "#a50044", b: "#1d4ed8", c: "#e7b806" }

/** The CornerArc shape. R the arc radius, r the small corners, e the inset (0 for the outer shape, the foil's width for the inner panel) */
export function arcPath(W: number, H: number, R: number, r: number, e: number) {
  const RR = R + e, s = Math.sqrt(RR * RR - e * e) - e
  return `M ${s} 0 L ${W - r} 0 Q ${W} 0 ${W} ${r} L ${W} ${H - r} Q ${W} ${H} ${W - r} ${H} ` +
    `L ${r} ${H} Q 0 ${H} 0 ${H - r} L 0 ${s} A ${RR} ${RR} 0 0 0 ${s} 0 Z`
}
/** The foil for CSS (the studio's own tiles): the sheen over the club's colours */
export const foil = (p: ClubPalette) =>
  `linear-gradient(120deg, rgba(255,255,255,0) 30%, rgba(255,255,255,.55) 42%, rgba(255,255,255,0) 54%),` +
  `linear-gradient(135deg, ${p.c} 0%, ${p.a} 30%, ${p.b} 62%, ${p.c} 100%)`
/** A CSS gradient angle as an svg gradient line over a W × H box (the same line the browser draws) */
function cssLine(deg: number, W: number, H: number) {
  const t = (deg * Math.PI) / 180, dx = Math.sin(t), dy = -Math.cos(t), L = Math.abs(W * dx) + Math.abs(H * dy)
  return { x1: W / 2 - (dx * L) / 2, y1: H / 2 - (dy * L) / 2, x2: W / 2 + (dx * L) / 2, y2: H / 2 + (dy * L) / 2 }
}
function FoilDefs({ id, W, H, p }: { id: string; W: number; H: number; p: ClubPalette }) {
  return <>
    <linearGradient id={id + "f"} gradientUnits="userSpaceOnUse" {...cssLine(135, W, H)}>
      <stop offset="0" stopColor={p.c} /><stop offset="0.3" stopColor={p.a} /><stop offset="0.62" stopColor={p.b} /><stop offset="1" stopColor={p.c} />
    </linearGradient>
    <linearGradient id={id + "s"} gradientUnits="userSpaceOnUse" {...cssLine(120, W, H)}>
      <stop offset="0.3" stopColor="#fff" stopOpacity={0} /><stop offset="0.42" stopColor="#fff" stopOpacity={0.55} /><stop offset="0.54" stopColor="#fff" stopOpacity={0} />
    </linearGradient>
  </>
}

/** A one-line name at the biggest size, from `start` down a pixel at a time, that fits `max` */
export function fitName(text: string, start: number, max: number, weight = 800, family = "Barlow Condensed", spacing = 0) {
  let size = start
  while (size > 8 && textWidth(text, `${weight} ${size}px "${family}"`, size * spacing) > max) size -= 1
  return size
}

/** The picture in a panel of pw × ph: a cut-out stands on the panel's floor with a white outline, any other photo fills it.
 *  editing: an empty panel shows where a photo goes (never in the picture itself) */
function PicIn({ id, pic, src, pw, ph, editing, silhouette, tall = 0.92 }: { id: string; pic: Pic; src: string | undefined; pw: number; ph: number; editing: boolean; silhouette: string; tall?: number }) {
  if (!pic.src || !src) {
    // no photo yet: a quiet outline of a player in the club's colours, so the card still looks finished
    const g = Math.min(pw, ph * 0.8), u = pw / 328 // the pill stays the same size on the card, whatever the panel's units
    return <g>
      <g fill={silhouette} opacity={0.5}>
        <circle cx={pw / 2} cy={ph * 0.36} r={g * 0.16} />
        <path d={`M${pw / 2 - g * 0.36},${ph} C${pw / 2 - g * 0.36},${ph * 0.62} ${pw / 2 - g * 0.22},${ph * 0.56} ${pw / 2},${ph * 0.56} C${pw / 2 + g * 0.22},${ph * 0.56} ${pw / 2 + g * 0.36},${ph * 0.62} ${pw / 2 + g * 0.36},${ph} Z`} />
      </g>
      {editing && <g data-ui="1" data-addphoto="1">
        <rect x={pw / 2 - 66 * u} y={ph * 0.72 - 18 * u} width={132 * u} height={36 * u} rx={18 * u} fill="rgba(14,15,18,0.82)" />
        <text x={pw / 2} y={ph * 0.72} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={15 * u} fontWeight={600} style={{ fontFamily: SANS }}>{pic.src ? "Loading…" : "Add a photo"}</text>
      </g>}
    </g>
  }
  const ar = pic.nw / pic.nh
  if (pic.cut) {
    // a cut-out: as tall as 92% of the panel, standing on its floor, centred
    const h = ph * tall * pic.pz, w = h * ar, x = (pw - w) / 2 + pic.px * pw, y = ph - h + pic.py * ph
    return <g filter={`url(#${id}o)`}><image href={src} x={x} y={y} width={w} height={h} preserveAspectRatio="none" /></g>
  }
  const cover = Math.max(pw / pic.nw, ph / pic.nh) * pic.pz, w = pic.nw * cover, h = pic.nh * cover
  return <image href={src} x={(pw - w) / 2 + pic.px * pw} y={(ph - h) / 2 + pic.py * ph} width={w} height={h} preserveAspectRatio="none" />
}
const outlineFilter = (id: string, r: number) => (
  <filter id={id + "o"} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
    <feMorphology in="SourceAlpha" operator="dilate" radius={r} result="d" /><feFlood floodColor="#fff" result="c" /><feComposite in="c" in2="d" operator="in" result="o" />
    <feMerge><feMergeNode in="o" /><feMergeNode in="SourceGraphic" /></feMerge>
  </filter>
)

/* ── the pentagon of the 5 Pillars ── */
export function Pentagon({ cx, cy, r, pillars, color, ink, grid, labels = true, fs = 11 }: { cx: number; cy: number; r: number; pillars: Pillar[]; color: string; ink: string; grid: string; labels?: boolean; fs?: number }) {
  const u = r / 70 // marks grow with the pentagon
  const at = (i: number, k: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k] }
  const ring = (k: number) => [0, 1, 2, 3, 4].map(i => at(i, k).join(",")).join(" ")
  const vals = [0, 1, 2, 3, 4].map(i => Math.max(0, Math.min(10, pillars[i]?.v ?? 0)) / 10)
  return <g>
    {[0.2, 0.4, 0.6, 0.8, 1].map(k => <polygon key={k} points={ring(k)} fill="none" stroke={grid} strokeWidth={(k === 1 ? 1.2 : 0.8) * u} />)}
    {[0, 1, 2, 3, 4].map(i => { const [x, y] = at(i, 1); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke={grid} strokeWidth={0.8 * u} /> })}
    <polygon points={vals.map((v, i) => at(i, v).join(",")).join(" ")} fill={color} fillOpacity={0.38} stroke={color} strokeWidth={2.4 * u} strokeLinejoin="round" />
    {vals.map((v, i) => { const [x, y] = at(i, v); return <circle key={i} cx={x} cy={y} r={4 * u} fill={color} /> })}
    {labels && vals.map((_, i) => { const [x, y] = at(i, 1.17); return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fill={ink} fontSize={fs} fontWeight={800} style={{ fontFamily: COND }}>{pillars[i]?.v ?? 0}</text> })}
  </g>
}
export const pillarTotal = (p: Pillar[]) => p.reduce((t, q) => t + (q.v || 0), 0)

/* ── the CornerArc card ── */
export const ARC_W = 400, ARC_H = 560
export function ArcCard({ b, pal, src, editing, scope }: { b: ArcBlock; pal: ClubPalette; src: string | undefined; editing: boolean; scope: string }) {
  const id = "ac" + scope + clean(b.id), P = b.compact ? 430 : 330, IW = 382, IH = 542, SP = 54, pw = IW - SP
  const nameMax = pw - 28 - 18, name = b.name.toUpperCase() || (b.face === "back" ? "" : "YOUR PLAYER")
  const nsz = fitName(name, b.compact ? 72 : 64, nameMax)
  const inner = arcPath(IW, IH, 78, 12, 9)
  const front = b.face === "front"
  const nameY = front ? (b.compact ? P + (IH - P) / 2 + nsz * 0.36 : P + 66) : 0
  return <g>
    <defs>
      <FoilDefs id={id} W={ARC_W} H={ARC_H} p={pal} />
      <clipPath id={id + "i"}><path d={inner} /></clipPath>
      {outlineFilter(id, 4)}
      {b.shadow && <filter id={id + "d"} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity="0.55" /></filter>}
    </defs>
    <g filter={b.shadow ? `url(#${id}d)` : undefined}>
      <path d={arcPath(ARC_W, ARC_H, 78, 16, 0)} fill={`url(#${id}f)`} />
      <path d={arcPath(ARC_W, ARC_H, 78, 16, 0)} fill={`url(#${id}s)`} />
    </g>
    <g transform="translate(9 9)">
      <path d={inner} fill={PANEL} />
      <g clipPath={`url(#${id}i)`}>
        {front && <>
          <g data-part="photo"><rect x={0} y={0} width={pw} height={P} fill={pal.a} />
          <svg x={0} y={0} width={pw} height={P} overflow="hidden"><PicIn id={id} pic={b.pic} src={src} pw={pw} ph={P} editing={editing} silhouette={shadeOn(pal.a)} /></svg></g>
        </>}
        <rect x={pw} y={0} width={SP} height={IH} fill={NIGHT} />
      </g>
      {/* the spine: the season, the main mark in lime, a small label, read top to bottom */}
      <g transform={`translate(${pw + SP / 2} 0)`} data-part="spine">
        {b.season && <text transform="translate(0 20) rotate(90)" dominantBaseline="central" fill={GREY} fontSize={12} style={{ fontFamily: MONO, letterSpacing: 12 * 0.12 }}>{b.season.toUpperCase()}</text>}
        {b.mark && <text transform={`translate(0 ${IH * 0.52}) rotate(90)`} textAnchor="middle" dominantBaseline="central" fill={LIME} fontSize={fitName(b.mark.toUpperCase(), 44, 200)} fontWeight={800} style={{ fontFamily: COND }}>{b.mark.toUpperCase()}</text>}
        {b.label && <text transform={`translate(0 ${IH - 20}) rotate(90)`} textAnchor="end" dominantBaseline="central" fill={GREY} fontSize={12} style={{ fontFamily: MONO, letterSpacing: 12 * 0.12 }}>{b.label.toUpperCase()}</text>}
      </g>
      {front ? <>
        <g data-part="name"><rect x={0} y={P} width={pw} height={b.compact ? IH - P : 84} fill="transparent" />
          {name && <text x={28} y={nameY} fill="#fff" fontSize={nsz} fontWeight={800} style={{ fontFamily: COND }}>{name}</text>}</g>
        {!b.compact && <>
          {b.sub && <text x={28} y={nameY + 30} fill={GREY} fontSize={15} fontWeight={500} style={{ fontFamily: SANS }}>{b.sub}</text>}
          {b.stats.length > 0 && <rect x={28} y={nameY + 47} width={pw - 28 - 18} height={1} fill="#fff" fillOpacity={0.14} />}
          <rect data-part="stats" x={0} y={nameY + 50} width={pw} height={IH - nameY - 50} fill="transparent" />
          {b.stats.slice(0, 3).map((st, i) => <g key={i} style={{ pointerEvents: "none" }}>
            <text x={28 + i * 88} y={nameY + 74} fill={DIM} fontSize={13} style={{ fontFamily: MONO, letterSpacing: 13 * 0.14 }}>{st.label.toUpperCase()}</text>
            <text x={28 + i * 88} y={nameY + 116} fill="#fff" fontSize={40} fontWeight={800} style={{ fontFamily: COND }}>{st.value}</text>
          </g>)}
        </>}
      </> : <ArcBack b={b} pal={pal} pw={pw} />}
    </g>
  </g>
}
/** A colour a little darker than the panel, for the outline of a player before a photo is added */
function shadeOn(c: string) {
  const n = parseInt(c.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, k = 0.55
  return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`
}
function ArcBack({ b, pal, pw }: { b: ArcBlock; pal: ClubPalette; pw: number }) {
  const x = 28, max = pw - x - 18, name = b.name.toUpperCase(), total = pillarTotal(b.pillars)
  const cw = b.chip ? textWidth(b.chip.toUpperCase(), `800 22px "Barlow Condensed"`) + 30 : 0
  const verdict = b.verdict.toUpperCase()
  return <g>
    <g data-part="name"><rect x={0} y={20} width={pw} height={92} fill="transparent" />
      <text x={x} y={46} fill={LIME} fontSize={12} style={{ fontFamily: MONO, letterSpacing: 12 * 0.18 }}>{(b.caseFor || "The case for").toUpperCase()}</text>
      {name && <text x={x} y={98} fill="#fff" fontSize={fitName(name, 44, max)} fontWeight={800} style={{ fontFamily: COND }}>{name}</text>}</g>
    <g data-part="pillars"><rect x={0} y={130} width={x + 200} height={190} fill="transparent" />
      <Pentagon cx={x + 95} cy={222} r={76} pillars={b.pillars} color={pal.c} ink="#fff" grid="rgba(255,255,255,0.22)" fs={12} /></g>
    <g data-part="scoreName"><rect x={x + 200} y={150} width={pw - x - 200} height={110} fill="transparent" />
      <text x={x + 208} y={176} fill={GREY} fontSize={11} style={{ fontFamily: MONO, letterSpacing: 11 * 0.12 }}>{(b.scoreName || "Score").toUpperCase()}</text>
      <text x={x + 208} y={240} fill={pal.c} fontSize={62} fontWeight={800} style={{ fontFamily: COND }}>{total}<tspan fill={GREY} fontSize={26}>/50</tspan></text></g>
    <g data-part="chip"><rect x={0} y={330} width={pw} height={56} fill="transparent" />
      {b.chip && <><rect x={x} y={338} width={cw} height={40} rx={6} fill={LIME} /><text x={x + cw / 2} y={358} textAnchor="middle" dominantBaseline="central" fill={NIGHT} fontSize={22} fontWeight={800} style={{ fontFamily: COND }}>{b.chip.toUpperCase()}</text></>}</g>
    <g data-part="closest"><rect x={0} y={388} width={pw} height={34} fill="transparent" />
      {b.closest.filter(Boolean).length > 0 && <text x={x} y={408} fill={GREY} fontSize={15} style={{ fontFamily: SANS }}>Closest: {b.closest.filter(Boolean).join(" · ")}</text>}</g>
    <rect x={x} y={428} width={max} height={1} fill="#fff" fillOpacity={0.14} />
    <g data-part="verdict"><rect x={0} y={436} width={pw} height={90} fill="transparent" />
      <text x={x} y={458} fill={GREY} fontSize={12} style={{ fontFamily: MONO, letterSpacing: 12 * 0.16 }}>VERDICT</text>
      {verdict && <text x={x} y={502} fill="#fff" fontSize={fitName(verdict, 36, max)} fontWeight={800} style={{ fontFamily: COND }}>{verdict}</text>}</g>
  </g>
}
export function ArcView({ b, pal, src, editing, scope }: { b: ArcBlock; pal: ClubPalette; src: string | undefined; editing: boolean; scope: string }) {
  const k = b.w / ARC_W, h = ARC_H * k, cx = b.x + b.w / 2, cy = b.y + h / 2
  return <g data-bid={b.id} transform={`${b.rot ? `rotate(${b.rot} ${cx} ${cy}) ` : ""}translate(${b.x} ${b.y}) scale(${k})`}>
    <rect width={ARC_W} height={ARC_H} fill="transparent" />
    <ArcCard b={b} pal={pal} src={src} editing={editing} scope={scope} />
  </g>
}

/* ── the photo frame on the Player Report ── */
export function FrameView({ b, pal, src, editing, scope }: { b: FrameBlock; pal: ClubPalette; src: string | undefined; editing: boolean; scope: string }) {
  const id = "fr" + scope + clean(b.id), k = b.w / 290, e = 7 * k, R = 60 * k, r = 14 * k, iw = b.w - 2 * e, ih = b.h - 2 * e
  const inner = arcPath(iw, ih, R, r * 0.8, e)
  return <g data-bid={b.id} transform={`translate(${b.x} ${b.y})`}>
    <defs><FoilDefs id={id} W={b.w} H={b.h} p={pal} /><clipPath id={id + "i"}><path d={inner} /></clipPath>{outlineFilter(id, 4 * k)}</defs>
    <rect width={b.w} height={b.h} fill="transparent" />
    <path d={arcPath(b.w, b.h, R, r, 0)} fill={`url(#${id}f)`} />
    <path d={arcPath(b.w, b.h, R, r, 0)} fill={`url(#${id}s)`} />
    <g transform={`translate(${e} ${e})`} clipPath={`url(#${id}i)`} data-part="photo">
      <rect width={iw} height={ih} fill={pal.a} />
      <PicIn id={id} pic={b.pic} src={src} pw={iw} ph={ih} editing={editing} silhouette={shadeOn(pal.a)} tall={1.04} />
    </g>
  </g>
}

/* ── the player pages (in the 800 × 1000 design's numbers, times s) ── */
type Ink = { ink: string; muted: string; a: string; rule: string }
const head = (x: number, y: number, t: string, c: string, s: number) => <text x={x} y={y + 11 * s} fill={c} fontSize={12 * s} style={{ fontFamily: MONO, letterSpacing: 12 * s * 0.16 }}>{t.toUpperCase()}</text>

export const factsHeight = (b: FactsBlock) => (b.foot === null ? 196 : 250) * b.s
export function FactsView({ b, c }: { b: FactsBlock; c: Ink }) {
  const s = b.s, x = b.x, y = b.y, name = b.name.toUpperCase() || "YOUR PLAYER", nsz = fitName(name, 96 * s, b.w)
  return <g data-bid={b.id}>
    <rect x={x} y={y} width={b.w} height={factsHeight(b)} fill="transparent" />
    {head(x, y, b.label || "Player", c.a, s)}
    <text x={x} y={y + 24 * s + nsz * 0.72} fill={c.ink} fontSize={nsz} fontWeight={800} style={{ fontFamily: COND }}>{name}</text>
    {b.grid.slice(0, 4).map((g, i) => {
      const gx = x + (i % 2) * 210 * s, gy = y + 112 * s + Math.floor(i / 2) * 48 * s
      return <g key={i}>
        <text x={gx} y={gy} fill={c.muted} fontSize={12 * s} style={{ fontFamily: MONO, letterSpacing: 12 * s * 0.08 }}>{g.label.toUpperCase()}</text>
        <text x={gx} y={gy + 22 * s} fill={c.ink} fontSize={19 * s} fontWeight={500} style={{ fontFamily: SANS }}>{g.value || "—"}</text>
      </g>
    })}
    {b.foot !== null && <g>
      <text x={x} y={y + 214 * s} fill={c.muted} fontSize={12 * s} style={{ fontFamily: MONO, letterSpacing: 12 * s * 0.08 }}>FOOT</text>
      <text x={x} y={y + 238 * s} fill={c.ink} fontSize={13 * s} fontWeight={700} style={{ fontFamily: SANS }}>LEFT</text>
      <text x={x + b.w} y={y + 238 * s} textAnchor="end" fill={c.muted} fontSize={13 * s} fontWeight={700} style={{ fontFamily: SANS }}>RIGHT</text>
      <rect x={x + 42 * s} y={y + 228 * s} width={b.w - 92 * s} height={9 * s} rx={4.5 * s} fill="#dcd6c8" />
      <rect x={x + 42 * s} y={y + 228 * s} width={(b.w - 92 * s) * (b.foot / 100)} height={9 * s} rx={4.5 * s} fill={c.a} />
    </g>}
  </g>
}
export const verdictHeight = (b: VerdictBlock) => 74 * b.s
export function VerdictView({ b }: { b: VerdictBlock }) {
  const s = b.s, t = b.text.toUpperCase()
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={74 * s} rx={8 * s} fill={PANEL} />
    <text x={b.x + 20 * s} y={b.y + 23 * s} fill={LIME} fontSize={11 * s} style={{ fontFamily: MONO, letterSpacing: 11 * s * 0.16 }}>{(b.label || "Verdict").toUpperCase()}</text>
    <text x={b.x + 20 * s} y={b.y + 58 * s} fill="#fff" fontSize={fitName(t || "—", 36 * s, b.w - 40 * s)} fontWeight={800} style={{ fontFamily: COND }}>{t || "—"}</text>
  </g>
}
export const pillarsHeight = (b: PillarsBlock) => (b.list ? 364 : 210) * b.s
export function PillarsView({ b, c }: { b: PillarsBlock; c: Ink }) {
  const s = b.s, x = b.x, y = b.y, total = pillarTotal(b.pillars)
  return <g data-bid={b.id}>
    <rect x={x} y={y} width={b.w} height={pillarsHeight(b)} fill="transparent" />
    {b.head && head(x, y, b.head, c.a, s)}
    <Pentagon cx={x + 85 * s} cy={y + 115 * s} r={68 * s} pillars={b.pillars} color={c.a} ink={c.ink} grid={c.rule} fs={11 * s} />
    <text x={x + 178 * s} y={y + 88 * s} fill={c.muted} fontSize={11 * s} style={{ fontFamily: MONO, letterSpacing: 11 * s * 0.12 }}>{(b.scoreName || "Score").toUpperCase()}</text>
    <text x={x + 178 * s} y={y + 146 * s} fill={c.a} fontSize={62 * s} fontWeight={800} style={{ fontFamily: COND }}>{total}<tspan fill={c.muted} fontSize={26 * s}>/50</tspan></text>
    {b.list && b.pillars.map((q, i) => {
      const ry = y + 214 * s + i * 31 * s
      return <g key={i}>
        <text x={x} y={ry + 20 * s} fill={c.ink} fontSize={16 * s} style={{ fontFamily: SANS }}>{q.name}</text>
        <text x={x + b.w} y={ry + 21 * s} textAnchor="end" fill={c.ink} fontSize={22 * s} fontWeight={800} style={{ fontFamily: COND }}>{q.v}</text>
        <rect x={x} y={ry + 30 * s} width={b.w} height={1 * s} fill={c.rule} />
      </g>
    })}
  </g>
}
export const archetypeHeight = (b: ArchetypeBlock) => 108 * b.s
export function ArchetypeView({ b, c }: { b: ArchetypeBlock; c: Ink }) {
  const s = b.s, chip = b.chip.toUpperCase(), cw = chip ? textWidth(chip, `800 ${24 * s}px "Barlow Condensed"`) + 36 * s : 0
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={archetypeHeight(b)} fill="transparent" />
    {b.head && head(b.x, b.y, b.head, c.a, s)}
    {chip && <><rect x={b.x} y={b.y + 26 * s} width={cw} height={42 * s} rx={4 * s} fill={PANEL} />
      <text x={b.x + cw / 2} y={b.y + 47 * s} textAnchor="middle" dominantBaseline="central" fill={LIME} fontSize={24 * s} fontWeight={800} style={{ fontFamily: COND }}>{chip}</text></>}
    {b.closest.filter(Boolean).length > 0 && <text x={b.x} y={b.y + 100 * s} fill={c.muted} fontSize={16 * s} style={{ fontFamily: SANS }}>Closest types: {b.closest.filter(Boolean).join(" · ")}</text>}
  </g>
}
export const fitHeight = (b: FitBlock) => 120 * b.s
export function FitView({ b, c }: { b: FitBlock; c: Ink }) {
  const s = b.s, team = b.team || "Team", tw = textWidth(team, `700 ${18 * s}px "Inter"`), chip = b.good ? "GOOD FIT" : "POOR FIT"
  const cw = textWidth(chip, `700 ${12 * s}px "Inter"`, 12 * s * 0.04) + 22 * s
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={fitHeight(b)} fill="transparent" />
    {b.head && head(b.x, b.y, b.head, c.a, s)}
    <text x={b.x} y={b.y + 46 * s} fill={c.ink} fontSize={18 * s} fontWeight={700} style={{ fontFamily: SANS }}>{team}</text>
    <rect x={b.x + tw + 10 * s} y={b.y + 29 * s} width={cw} height={22 * s} rx={11 * s} fill={b.good ? "#2f7d4a" : "#b3261e"} />
    <text x={b.x + tw + 10 * s + cw / 2} y={b.y + 40 * s} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={12 * s} fontWeight={700} style={{ fontFamily: SANS, letterSpacing: 12 * s * 0.04 }}>{chip}</text>
    {b.plus && <><text x={b.x} y={b.y + 80 * s} fill="#2f7d4a" fontSize={17 * s} fontWeight={700} style={{ fontFamily: SANS }}>+</text><text x={b.x + 21 * s} y={b.y + 80 * s} fill={c.ink} fontSize={16 * s} style={{ fontFamily: SANS }}>{b.plus}</text></>}
    {b.minus && <><text x={b.x} y={b.y + 110 * s} fill="#b3261e" fontSize={17 * s} fontWeight={700} style={{ fontFamily: SANS }}>−</text><text x={b.x + 21 * s} y={b.y + 110 * s} fill={c.ink} fontSize={16 * s} style={{ fontFamily: SANS }}>{b.minus}</text></>}
  </g>
}
export const phasesHeight = (b: PhasesBlock) => (18 + b.rows.length * 35 + (b.tiles.length ? 16 + Math.ceil(b.tiles.length / 2) * 41 : 0)) * b.s
export function PhasesView({ b, c }: { b: PhasesBlock; c: Ink }) {
  const s = b.s, tw = (b.w - 10 * s) / 2, ty = b.y + (18 + b.rows.length * 35 + 16) * s
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={phasesHeight(b)} fill="transparent" />
    {b.head && head(b.x, b.y, b.head, c.a, s)}
    {b.rows.map((q, i) => {
      const ry = b.y + 18 * s + i * 35 * s
      return <g key={i}>
        <text x={b.x} y={ry + 23 * s} fill={c.ink} fontSize={17 * s} style={{ fontFamily: SANS }}>{q.name}</text>
        {[0, 1, 2, 3, 4].map(d => <circle key={d} cx={b.x + b.w - 6.5 * s - (4 - d) * 18 * s} cy={ry + 17 * s} r={6.5 * s} fill={d < q.v ? c.a : "#dcd6c8"} />)}
        <rect x={b.x} y={ry + 34 * s} width={b.w} height={1 * s} fill={c.rule} />
      </g>
    })}
    {b.tiles.map((t, i) => {
      const tx = b.x + (i % 2) * (tw + 10 * s), y = ty + Math.floor(i / 2) * 41 * s
      return <g key={i}>
        <rect x={tx} y={y} width={tw} height={32 * s} rx={5 * s} fill={t.plus ? "#e3efe4" : "#f6e1df"} />
        <text x={tx + 10 * s} y={y + 16 * s} dominantBaseline="central" fill={t.plus ? "#1f5a33" : "#8c1d16"} fontSize={14.5 * s} fontWeight={600} style={{ fontFamily: SANS }}>{(t.plus ? "+ " : "− ") + t.t}</text>
      </g>
    })}
  </g>
}
export const watchedHeight = (b: WatchedBlock) => (18 + b.rows.length * 42 + (b.hint ? 34 : 0)) * b.s
export function WatchedView({ b, c }: { b: WatchedBlock; c: Ink }) {
  const s = b.s
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={watchedHeight(b)} fill="transparent" />
    {b.head && head(b.x, b.y, b.head, c.a, s)}
    {b.rows.map((r, i) => {
      const y = b.y + 18 * s + i * 42 * s
      return <g key={i}>
        <text x={b.x} y={y + 25 * s} fill={c.muted} fontSize={15 * s} style={{ fontFamily: SANS }}>{r.date}</text>
        <text x={b.x + 88 * s} y={y + 25 * s} fill={c.ink} fontSize={15 * s} fontWeight={700} style={{ fontFamily: SANS }}>{r.match}</text>
        <text x={b.x + 320 * s} y={y + 25 * s} fill={c.ink} fontSize={15 * s} style={{ fontFamily: SANS }}>{r.line}</text>
        <text x={b.x + b.w} y={y + 27 * s} textAnchor="end" fill={c.ink} fontSize={24 * s} fontWeight={800} style={{ fontFamily: COND }}>{r.grade}</text>
        <rect x={b.x} y={y + 41 * s} width={b.w} height={1 * s} fill={c.rule} />
      </g>
    })}
    {b.hint && <text x={b.x} y={b.y + (18 + b.rows.length * 42 + 22) * s} fill={c.muted} fontSize={15 * s} style={{ fontFamily: SANS }}>{b.hint}</text>}
  </g>
}

/* ── the card pages: the numbered list, the VS badge ── */
export function ranksLayout(b: RanksBlock) {
  const s = b.s, two = b.cols === 2, fs = (two ? 28 : 26) * s, row = two ? 50 * s : 39 * s, per = two ? 5 : b.names.length
  const font = `600 ${fs}px "Inter"`, widest = Math.max(80 * s, ...b.names.map(n => textWidth(n, font)))
  const colW = 48 * s + widest, gap = 90 * s, total = two ? colW * 2 + gap : colW, x0 = b.x + Math.max(0, (b.w - total) / 2)
  return { fs, row, per, colW, gap, x0, h: per * row }
}
export const ranksHeight = (b: RanksBlock) => ranksLayout(b).h
export function RanksView({ b, c }: { b: RanksBlock; c: Ink }) {
  const L = ranksLayout(b)
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={L.h} fill="transparent" />
    {b.names.map((n, i) => {
      const col = Math.floor(i / L.per), r = i % L.per, x = L.x0 + col * (L.colW + L.gap), y = b.y + r * L.row + L.fs
      return <g key={i}>
        <text x={x} y={y} fill={LIME} fontSize={L.fs * 1.12} fontWeight={800} style={{ fontFamily: COND }}>{i + 1}</text>
        <text x={x + 48 * b.s} y={y} fill={c.ink} fontSize={L.fs} fontWeight={600} style={{ fontFamily: SANS }}>{n || "—"}</text>
      </g>
    })}
  </g>
}
export function BadgeView({ b }: { b: BadgeBlock }) {
  const r = b.w / 2, k = b.w / 112
  return <g data-bid={b.id}>
    <circle cx={b.x + r} cy={b.y + r} r={r + 8 * k} fill={NIGHT} />
    <circle cx={b.x + r} cy={b.y + r} r={r} fill={LIME} />
    <text x={b.x + r} y={b.y + r + 2 * k} textAnchor="middle" dominantBaseline="central" fill={NIGHT} fontSize={44 * k} fontWeight={800} style={{ fontFamily: COND }}>{b.text}</text>
  </g>
}

/* ── Shape chips and What it did ── */
function chipsLayout(b: ChipsBlock) {
  const s = b.s, fs = 17 * s, font = `600 ${fs}px "Inter"`, join = b.arrows ? "→" : "+", jw = 34 * s, rows: { x: number; y: number; w: number; t: string; j: boolean }[] = []
  let x = b.x, y = b.y
  const items = b.items.filter(t => t.trim())
  items.forEach((t, i) => {
    const w = textWidth(t, font) + (b.arrows ? 0 : 28 * s)
    if (x > b.x && x + w > b.x + b.w) { x = b.x; y += 46 * s }
    rows.push({ x, y, w, t, j: false }); x += w
    if (i < items.length - 1) { rows.push({ x, y, w: jw, t: join, j: true }); x += jw }
  })
  return { rows, h: Math.max(38 * s, y - b.y + 38 * s), fs }
}
export const chipsHeight = (b: ChipsBlock) => chipsLayout(b).h
export function ChipsView({ b, c }: { b: ChipsBlock; c: Ink }) {
  const L = chipsLayout(b), s = b.s
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={L.h} fill="transparent" />
    {L.rows.map((r, i) => r.j
      ? <text key={i} x={r.x + r.w / 2} y={r.y + 19 * s} textAnchor="middle" dominantBaseline="central" fill={c.a} fontSize={L.fs * 1.1} fontWeight={800} style={{ fontFamily: SANS }}>{r.t}</text>
      : <g key={i}>
        {!b.arrows && <rect x={r.x} y={r.y} width={r.w} height={38 * s} rx={19 * s} fill="none" stroke={c.ink} strokeOpacity={0.5} strokeWidth={1.5 * s} />}
        <text x={r.x + (b.arrows ? 0 : 14 * s)} y={r.y + 19 * s} dominantBaseline="central" fill={c.ink} fontSize={L.fs} fontWeight={600} style={{ fontFamily: SANS }}>{r.t}</text>
      </g>)}
  </g>
}

/* ── the Game Report's key situations, as a band ── */
function sitsLayout(b: SitsBlock) {
  const s = b.s, fs = 18 * s, colW = (b.w - 24 * s) / 2, font = `400 ${fs}px "Inter"`
  const cells = b.items.map(q => ({ q, lines: balancedWrap(q.text, font, colW - 44 * s) }))
  const rows: { y: number; h: number }[] = []
  let y = b.y + 30 * s
  for (let i = 0; i < cells.length; i += 2) {
    const h = 20 * s + Math.max(...cells.slice(i, i + 2).map(c => c.lines.length)) * fs * 1.3 + 12 * s
    rows.push({ y, h }); y += h
  }
  const stateLines = b.state ? balancedWrap(b.state, font, b.w - 210 * s) : []
  const sh = stateLines.length ? 16 * s + stateLines.length * fs * 1.3 : 0
  return { cells, rows, colW, fs, sy: y + 6 * s, sh, stateLines, h: y - b.y + (sh ? sh + 6 * s : 0) }
}
export const sitsHeight = (b: SitsBlock) => sitsLayout(b).h
export function SitsView({ b, c }: { b: SitsBlock; c: Ink & { strip: string; bg: string } }) {
  const s = b.s, L = sitsLayout(b)
  return <g data-bid={b.id}>
    <rect x={b.x} y={b.y} width={b.w} height={L.h} fill="transparent" />
    {head(b.x, b.y, b.head || "Key situations", c.a, s)}
    {L.cells.map((cell, i) => {
      const row = L.rows[Math.floor(i / 2)], x = b.x + (i % 2) * (L.colW + 24 * s), tx = x + 44 * s
      return <g key={i}>
        <circle cx={x + 15 * s} cy={row.y + 22 * s} r={15 * s} fill={c.ink} />
        <text x={x + 15 * s} y={row.y + 23 * s} textAnchor="middle" dominantBaseline="central" fill={c.bg} fontSize={19 * s} fontWeight={800} style={{ fontFamily: COND }}>{i + 1}</text>
        <text x={tx} y={row.y + 11 * s} fill={c.muted} fontSize={12 * s} style={{ fontFamily: MONO, letterSpacing: 12 * s * 0.12 }}>{cell.q.tag.toUpperCase()}</text>
        <text x={tx} y={row.y + 14 * s} fill={c.ink} fontSize={L.fs} style={{ fontFamily: SANS }}>{cell.lines.map((l, j) => <tspan key={j} x={tx} dy={j === 0 ? L.fs * 1.08 : L.fs * 1.3}>{l}</tspan>)}</text>
      </g>
    })}
    {L.sh > 0 && <g>
      <rect x={b.x} y={L.sy} width={b.w} height={L.sh} rx={4 * s} fill={c.strip} />
      <text x={b.x + 18 * s} y={L.sy + 9 * s + L.fs * 1.05} fill={c.muted} fontSize={12 * s} style={{ fontFamily: MONO, letterSpacing: 12 * s * 0.12 }}>{("Game state" + (b.stateTag ? " · " + b.stateTag : "")).toUpperCase()}</text>
      <text x={b.x + 190 * s} y={L.sy + 8 * s} fill={c.ink} fontSize={L.fs} style={{ fontFamily: SANS }}>{L.stateLines.map((l, j) => <tspan key={j} x={b.x + 190 * s} dy={j === 0 ? L.fs * 1.05 : L.fs * 1.3}>{l}</tspan>)}</text>
    </g>}
  </g>
}
