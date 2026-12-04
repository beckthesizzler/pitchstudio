/* Report and Design: the creator's own studio. The home (what they were working on, and a way to start something new),
   Start new: A match and A player, and the Library (folders, select, and a Bin that keeps things for 30 days).
   Everything here is the reports table and profiles.report_board; nothing new in the database. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { ArrowLeft, Check, ChevronLeft, ChevronRight, FolderPlus, ImagePlus, Loader2, MoreHorizontal, Pencil, Plus, RotateCcw, Search, Trash2, X } from "lucide-react"
import { supabase } from "../lib/supabase"
import { reportError } from "../lib/telemetry"
import type { Brand } from "../brand/brand"
import { ReportView, picSrc } from "./Draw"
import { ArcCard, foil } from "./cards"
import { Near } from "./Library"
import { mediaLinks, removeFolder } from "./media"
import { mediaOf, newId, NO_PIC, NO_PLAYER, readReport, SIZES, type ArcBlock, type Pic, type PlayerInfo, type Report } from "./model"
import { makeTemplate, TEMPLATES, type TemplateId } from "./templates"
import { BARCA, blankCard, blankPlayer, blankTop, blankVs, makeCard, makePlayer, makeTop, makeVs, SAMPLE_CARD, SAMPLE_PLAYER, SAMPLE_TOP5, SAMPLE_TOP10, SAMPLE_VS } from "./ptemplates"
import { norm } from "./fill"
import { matchHints, myStats, lastPic, playerHints, watchedRows, latestPlayerReport, type Hint, type Saved } from "./players"

export const LIME = "#d8f34a", NIGHT = "#0e0f12", PANEL = "#14161a"
const MONO = "'JetBrains Mono', ui-monospace, monospace", COND = "'Barlow Condensed', 'Inter', sans-serif"
export const BIN_DAYS = 30
export type StudioView = "home" | "match" | "player" | "own" | "library" | "bin"
export type Row = { id: string; title: string; updated_at: string; data: unknown }
type Item = { id: string; title: string; updated_at: string; r: Report }
type Folder = { id: string; name: string; x: number; y: number; ids: string[] }
type Board = { v: 1; groups: Folder[]; scoreName?: string }
const UNSORTED = "unsorted"

/* ── small helpers ── */
/** "2 h ago", "yesterday", "5 d ago" */
export function ago(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 2) return "just now"
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.floor(h / 24)
  if (d === 1) return "yesterday"
  if (d < 30) return `${d} d ago`
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}
const TPL_NAMES: Record<string, string> = { game: "Game Report", report: "Micro Breakdown", formation: "Formations", journal: "Matchday Journal", blank: "Your own", breakdown: "The Breakdown", stadium: "Under the Lights",
  card: "Player Card", top5: "Top 5", top10: "Top 10", vs: "VS", player: "Player Report", own: "Your own", notes: "Your own", mine: "Your own", next: "Game Report" }
/** The template a piece was made from */
export function tplName(r: Report) {
  const f = r.fill
  if (f) return f.template === "top" ? `Top ${f.n}` : TPL_NAMES[f.template] ?? "Your own"
  const t = (r.tpl ?? "").split(":")[0]
  return TPL_NAMES[t] ?? "Your own"
}
const pad = (n: number) => String(n).padStart(2, "0")
/** "Game Model Nº 03", "Player Report", ... */
function issueLine(r: Report) {
  const name = tplName(r)
  if (!r.issue) return name
  return name === "Game Report" ? `Game Model Nº ${pad(r.issue)}` : `${name} Nº ${pad(r.issue)}`
}
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 }
const on = (bg: string) => (lum(bg) > 0.6 ? "#14161a" : "#ffffff")
const titleCase = (t: string) => t.toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase())
/** The two rows of a scoreboard card: words and colours */
function scoreRows(it: Item): [{ t: string; v: string; bg: string; fg: string }, { t: string; v: string; bg: string; fg: string }] {
  const r = it.r, f = r.fill, pal = r.palette ?? { a: "#a50044", b: "#1d4ed8", c: "#e7b806" }
  const dark = (t: string, v = "", fg = "#ffffff") => ({ t, v, bg: PANEL, fg })
  if (f?.template === "game" || f?.template === "journal") {
    const [h, a] = (f.score || "").split(/[–-]/).map(x => x.trim())
    const pitch = r.blocks.find(b => b.kind === "pitch")
    const away = pitch?.kind === "pitch" ? pitch.teams[1].color ?? pal.b : pal.b
    return [{ t: f.home || "Home", v: h ?? "", bg: pal.a, fg: on(pal.a) }, { t: f.away || "Away", v: a ?? "", bg: away, fg: on(away) }]
  }
  if (f?.template === "card" || f?.template === "player") {
    const p = f.p.pal ?? pal
    return [{ t: f.p.name || "Your player", v: f.p.num ? "Nº " + f.p.num : "", bg: p.a, fg: on(p.a) }, { t: f.p.club || " ", v: "", bg: p.b, fg: on(p.b) }]
  }
  if (f?.template === "vs") {
    const s = (p: PlayerInfo) => p.name.trim().split(/\s+/).pop() || "—"
    const pa = f.a.pal ?? pal, pb = f.b.pal ?? pal
    return [{ t: s(f.a), v: "", bg: pa.a, fg: on(pa.a) }, { t: s(f.b), v: "", bg: pb.b, fg: on(pb.b) }]
  }
  // Top 5, Top 10, Formations and your own: the title over two rows
  const title = (f?.template === "top" || f?.template === "formation" ? f.title : it.title) || "Untitled"
  // split where the two rows come out most even
  const words = title.toUpperCase().split(/\s+/)
  let cut = 1
  for (let i = 1; i < words.length; i++) if (Math.max(words.slice(0, i).join(" ").length, words.slice(i).join(" ").length) < Math.max(words.slice(0, cut).join(" ").length, words.slice(cut).join(" ").length)) cut = i
  if (f?.template === "formation") return [{ t: words.slice(0, cut).join(" "), v: "", bg: pal.a, fg: on(pal.a) }, { t: words.slice(cut).join(" ") || " ", v: "", bg: pal.b, fg: on(pal.b) }]
  return [dark(words.slice(0, cut).join(" "), "", LIME), dark(words.slice(cut).join(" ") || " ")]
}

/** Draws a piece, with its photos */
function Thumb({ r, brand, handle, logo, links }: { r: Report; brand: Brand; handle: string; logo: string | null; links: Record<string, string> }) {
  return <ReportView report={r} brand={brand} handle={handle} logo={logo} media={links} />
}
/** The CornerArc card alone (Player Card's tile) */
export function CardAlone({ r, links }: { r: Report; links: Record<string, string> }) {
  const a = r.blocks.find(b => b.kind === "arc") as ArcBlock | undefined
  if (!a) return null
  return <svg viewBox="0 0 400 560" width="100%" height="100%" style={{ display: "block" }}><ArcCard b={{ ...a, shadow: false }} pal={a.pal ?? r.palette ?? BARCA} src={picSrc(a.pic.src, links)} editing={false} scope={"alone" + a.id} /></svg>
}

export type StudioProps = {
  userId: string; handle: string; display: string; brand: Brand; logo: string | null; say: (t: string) => void
  view: StudioView; folder: string | null; q: string
  onTemplate: (id: TemplateId) => void // a match template, from its tile
  onReport: (r: Report, how: string) => void // a ready page (a player template, filled)
  ways: ReactNode // the "Or start from" row (Paste your notes, One of my boards, A freeze-frame, My templates)
  own: ReactNode // Create your own (Shape, Layout, Look, Start creating)
  mine: ReactNode // your templates, under the row on A match
  pickPhoto: () => Promise<Pic | null> // Add a photo on A player: uploads into the piece about to be made
  onMedia: (m: Record<string, string>) => void // pictures shown here, so the editor has them at once
  scoreName: string // your score's name ("Score"; Beck's "Titan Score")
  hints: Hint[] // names to suggest: your squads, your club's squad, names you've used
}

export function Studio(P: StudioProps) {
  const navigate = useNavigate()
  const [rows, setRows] = useState<Item[] | null>(null)
  const [board, setBoard] = useState<Board>({ v: 1, groups: [] })
  const [links, setLinks] = useState<Record<string, string>>({})
  const [err, setErr] = useState(false)
  const boardRef = useRef(board); boardRef.current = board

  /* ── load: your pieces (the Bin's too) and your folders. Anything binned over 30 days ago goes for good. ── */
  const load = useCallback(async () => {
    setErr(false)
    const [r, p] = await Promise.all([
      supabase.from("reports").select("id, title, updated_at, data").eq("user_id", P.userId).order("updated_at", { ascending: false }).limit(500),
      (supabase as any).from("profiles").select("report_board").eq("id", P.userId).maybeSingle(),
    ])
    if (r.error) { setErr(true); setRows([]); return }
    const items: Item[] = ((r.data as Row[] | null) ?? []).map(x => ({ id: x.id, title: x.title, updated_at: x.updated_at, r: readReport(x.data, P.userId) })).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    const old = items.filter(i => i.r.binnedAt && Date.now() - Date.parse(i.r.binnedAt) > BIN_DAYS * 864e5)
    if (old.length) {
      const { error } = await supabase.from("reports").delete().in("id", old.map(i => i.id)).eq("user_id", P.userId)
      if (!error) for (const i of old) removeFolder(P.userId, i.id)
    }
    const keep = items.filter(i => !old.includes(i))
    setRows(keep)
    const raw = (p as any)?.data?.report_board
    const groups: Folder[] = (raw && Array.isArray(raw.groups) ? raw.groups : []).filter((g: any) => g && typeof g.id === "string" && g.id !== UNSORTED)
      .map((g: any) => ({ id: g.id, name: String(g.name ?? "").slice(0, 40) || "Folder", x: 0, y: 0, ids: (Array.isArray(g.ids) ? g.ids : []).filter((id: unknown) => typeof id === "string") }))
    setBoard({ v: 1, groups, ...(typeof raw?.scoreName === "string" ? { scoreName: raw.scoreName } : {}) })
    const want = keep.slice(0, 60).flatMap(i => mediaOf(i.r))
    if (want.length) mediaLinks(want).then(m => { setLinks(x => ({ ...x, ...m })); P.onMedia(m) })
  }, [P.userId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load])

  const live = useMemo(() => (rows ?? []).filter(i => !i.r.binnedAt), [rows])
  const binned = useMemo(() => (rows ?? []).filter(i => i.r.binnedAt).sort((a, b) => (b.r.binnedAt ?? "").localeCompare(a.r.binnedAt ?? "")), [rows])
  const saveBoard = async (next: Board) => {
    const before = boardRef.current
    setBoard(next)
    const { error } = await (supabase as any).from("profiles").update({ report_board: { v: 1, groups: next.groups.map(g => ({ id: g.id, name: g.name, x: 0, y: 0, ids: g.ids })), ...(next.scoreName ? { scoreName: next.scoreName } : {}) } }).eq("id", P.userId)
    if (error) { reportError(error, "report_board"); setBoard(before); P.say("That didn't save. Try again.") }
  }

  /* ── the Bin: binnedAt inside the piece's own data ── */
  const setBinned = async (ids: string[], at: string | null) => {
    const list = (rows ?? []).filter(i => ids.includes(i.id))
    const results = await Promise.all(list.map(i => {
      const data = { ...i.r }
      if (at) data.binnedAt = at; else delete data.binnedAt
      return supabase.from("reports").update({ data } as any).eq("id", i.id).eq("user_id", P.userId).select("updated_at").then(res => ({ i, data, res }))
    }))
    const bad = results.filter(x => x.res.error)
    setRows(rs => (rs ?? []).map(r => { const x = results.find(y => y.i.id === r.id && !y.res.error); return x ? { ...r, r: x.data, updated_at: ((x.res.data as any[] | null)?.[0]?.updated_at) ?? r.updated_at } : r }))
    if (bad.length) P.say("Some of them didn't move. Try again.")
    return results.length - bad.length
  }
  const toBin = async (ids: string[]) => {
    if (!ids.length) return
    const n = await setBinned(ids, new Date().toISOString())
    if (n) P.say(`${n === 1 ? "It's" : `${n} pieces are`} in the Bin. You can bring ${n === 1 ? "it" : "them"} back for ${BIN_DAYS} days.`)
  }
  const restore = async (ids: string[]) => { const n = await setBinned(ids, null); if (n) P.say(n === 1 ? "It's back." : `${n} are back.`) }
  const eraseForGood = async (ids: string[]) => {
    if (!ids.length) return
    const { error } = await supabase.from("reports").delete().in("id", ids).eq("user_id", P.userId)
    if (error) { P.say("Couldn't delete. Try again."); return }
    for (const id of ids) removeFolder(P.userId, id)
    setRows(rs => (rs ?? []).filter(r => !ids.includes(r.id)))
    if (boardRef.current.groups.some(g => g.ids.some(id => ids.includes(id)))) saveBoard({ ...boardRef.current, groups: boardRef.current.groups.map(g => ({ ...g, ids: g.ids.filter(id => !ids.includes(id)) })) })
  }
  const duplicate = async (it: Item) => {
    const id = newId(), data: Report = { ...it.r, issue: null }
    delete data.binnedAt
    const { error } = await (supabase as any).from("reports").insert({ id, user_id: P.userId, title: `${it.title} (copy)`.slice(0, 80), data })
    if (error) { P.say(String(error.message ?? "").includes("limit") ? "You have 500 reports. Delete a few to make another." : "Couldn't duplicate it. Try again."); return }
    navigate(`/report?open=${id}`)
  }

  const shell = (body: ReactNode) => <StudioShell P={P} live={live} links={links} onLibrary={() => navigate("/report?view=library")}>{body}</StudioShell>
  if (P.view === "match") return shell(<MatchPage P={P} />)
  if (P.view === "player") return shell(<PlayerPage P={P} live={live} links={links} />)
  if (P.view === "own") return shell(<div className="sd-page"><button className="sd-back" onClick={() => navigate("/report?new=match")}><ArrowLeft size={15} /> A match</button>{P.own}</div>)
  if (P.view === "library" || P.view === "bin") return shell(<LibraryPage P={P} rows={rows} live={live} binned={binned} links={links} board={board} saveBoard={saveBoard}
    toBin={toBin} restore={restore} eraseForGood={eraseForGood} bin={P.view === "bin"} />)
  return shell(rows === null ? <div className="sd-loading"><Loader2 size={18} className="sd-spin" /> Opening your studio…</div>
    : <HomePage P={P} live={live} links={links} err={err} retry={load} duplicate={duplicate} />)
}

/* ── the shell: the top bar with search, the Library and you ── */
function StudioShell({ P, live, links, children, onLibrary }: { P: StudioProps; live: Item[]; links: Record<string, string>; children: ReactNode; onLibrary: () => void }) {
  const navigate = useNavigate()
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); box.current?.focus(); box.current?.select(); setOpen(true) } }
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [])
  const qn = norm(q)
  const found = qn ? live.filter(i => norm(`${i.title} ${tplName(i.r)}`).includes(qn)) : []
  const shown = found.slice(0, 6)
  useEffect(() => { setAt(0) }, [q])
  const go = (i: Item) => navigate(`/report?open=${i.id}`)
  const initial = (P.display || P.handle || "?").trim()[0]?.toUpperCase() ?? "?"
  return (
    <div className="sd">
      <style>{STUDIO_CSS}</style>
      <header className="sd-top">
        <button className="sd-brand" onClick={() => navigate("/report")} aria-label="Report and Design, your studio"><span className="sd-ps" aria-hidden="true">PS</span><b>Report and Design</b></button>
        <span className="sd-sp" />
        <div className="sd-search" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
          <Search size={15} aria-hidden="true" />
          <input ref={box} value={q} placeholder="Search your work" aria-label="Search your work" aria-expanded={open && !!qn} aria-controls="sd-found" role="combobox" aria-autocomplete="list"
            aria-activedescendant={open && shown[at] ? `sd-f-${shown[at].id}` : undefined}
            onFocus={() => setOpen(true)} onChange={e => { setQ(e.target.value); setOpen(true) }}
            onKeyDown={e => {
              if (e.key === "ArrowDown") { e.preventDefault(); setAt(a => Math.min(shown.length, a + 1)) }
              else if (e.key === "ArrowUp") { e.preventDefault(); setAt(a => Math.max(0, a - 1)) }
              else if (e.key === "Enter") { e.preventDefault(); if (at < shown.length && shown[at]) go(shown[at]); else if (qn) navigate(`/report?view=library&q=${encodeURIComponent(q)}`) }
              else if (e.key === "Escape") { setQ(""); setOpen(false); box.current?.blur() }
            }} />
          {q && <button className="sd-x" aria-label="Clear the search" onClick={() => { setQ(""); box.current?.focus() }}><X size={13} /></button>}
          {open && qn && <div className="sd-found" id="sd-found" role="listbox">
            {shown.length ? shown.map((i, k) => <button key={i.id} id={`sd-f-${i.id}`} role="option" aria-selected={k === at} className={k === at ? "on" : ""} onMouseEnter={() => setAt(k)} onMouseDown={e => e.preventDefault()} onClick={() => go(i)}>
              <span className="th" style={{ aspectRatio: `${SIZES[i.r.format][0]} / ${SIZES[i.r.format][1]}` }}><Near><Thumb r={i.r} brand={P.brand} handle={P.handle} logo={P.logo} links={links} /></Near></span>
              <span className="tx"><b>{i.title}</b><small>{tplName(i.r)} · {ago(i.updated_at)}</small></span>
            </button>) : <p className="sd-none">Nothing called that yet.</p>}
            <button className={`sd-all${at === shown.length ? " on" : ""}`} role="option" aria-selected={at === shown.length} onMouseDown={e => e.preventDefault()} onClick={() => navigate(`/report?view=library&q=${encodeURIComponent(q)}`)}>See all in Library{found.length > 6 ? ` · ${found.length}` : ""} →</button>
          </div>}
        </div>
        <button className="sd-lib" onClick={onLibrary}>Library <span>{live.length}</span></button>
        <button className="sd-me" aria-label="Home" title="Home" onClick={() => navigate("/")} style={{ background: P.brand.color && P.brand.color !== "#2b2d33" ? P.brand.color : "#a50044" }}>{initial}</button>
      </header>
      {children}
    </div>
  )
}

/* ── the home ── */
function greeting(now = new Date()) { const h = now.getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening" }
function HomePage({ P, live, links, err, retry, duplicate }: { P: StudioProps; live: Item[]; links: Record<string, string>; err: boolean; retry: () => void; duplicate: (i: Item) => void }) {
  const navigate = useNavigate()
  const latest = live.slice(0, 5)
  const [k, setK] = useState(0)
  const cur = latest[Math.min(k, latest.length - 1)]
  const first = live.length === 0
  const name = (P.display.trim().split(/\s+/)[0] || P.handle || "").toUpperCase()
  const day = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).replace(",", "").toUpperCase()
  const step = (d: number) => setK(x => (latest.length ? (x + d + latest.length) % latest.length : 0))
  useEffect(() => {
    if (first) return
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return
      if (e.key === "ArrowRight") { e.preventDefault(); step(1) } else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1) }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const example = useMemo(() => makeTemplate("game", "bbenditlike"), [])
  const tiles = useMemo(() => ({ match: [makeTemplate("game", P.handle), makeCard(P.handle, SAMPLE_CARD)], player: [makePlayer(P.handle, SAMPLE_PLAYER), makeCard(P.handle, SAMPLE_CARD)] }), [P.handle])
  return (
    <main className="sd-home">
      <div className="sd-left">
        <p className="sd-date">{day}</p>
        <h1 className="sd-hi">{first ? "Welcome" : greeting()}{name ? `, ${name}` : ""}</h1>
        {err && <p className="sd-err">Your work didn't load. <button onClick={retry}>Try again</button></p>}
        <section className="sd-spot" aria-label={first ? "Your studio is ready" : "Pick up where you left off"}>
          <div className="sd-spot-l">
            <p className="sd-k">{first ? "Your studio is ready" : "Pick up where you left off"}</p>
            <h2>{first ? "Make your first report" : cur?.title}</h2>
            <p className="sd-sub">{first ? "This is the Game Report, one of ours. Start from it, or pick another." : cur ? `${issueLine(cur.r)} · edited ${ago(cur.updated_at)}` : ""}</p>
            <div className="sd-acts">
              {first ? <><button className="sd-btn pri" onClick={() => P.onTemplate("game")}>Start from this</button><button className="sd-btn" onClick={() => navigate("/report?new=match")}>All templates</button></>
                : cur && <><button className="sd-btn pri" onClick={() => navigate(`/report?open=${cur.id}`)}>Continue</button><button className="sd-btn" onClick={() => duplicate(cur)}>Duplicate</button></>}
            </div>
            {!first && latest.length > 1 && <div className="sd-dots" role="tablist" aria-label="Your latest 5">{latest.map((i, n) => <button key={i.id} role="tab" aria-selected={n === k} aria-label={i.title} className={n === k ? "on" : ""} onClick={() => setK(n)} />)}</div>}
          </div>
          <div className="sd-stage">
            {(first ? example : cur?.r) && <div className="sd-pw" style={{ aspectRatio: `${SIZES[(first ? example : cur!.r).format][0]} / ${SIZES[(first ? example : cur!.r).format][1]}` }}>
              {first && <span className="sd-ex">Example</span>}
              <div className="sd-piece">{first ? <Thumb r={example} brand={P.brand} handle="bbenditlike" logo={null} links={{}} /> : <Thumb r={cur!.r} brand={P.brand} handle={P.handle} logo={P.logo} links={links} />}</div>
            </div>}
            {!first && latest.length > 1 && <>
              <button className="sd-arrow l" aria-label="Previous piece" onClick={() => step(-1)}><ChevronLeft size={20} /></button>
              <button className="sd-arrow r" aria-label="Next piece" onClick={() => step(1)}><ChevronRight size={20} /></button>
            </>}
          </div>
        </section>
        {first ? <div className="sd-ways">{P.ways}</div> : <section className="sd-latest" aria-label="Your latest 5">
          <div className="sd-row"><p className="sd-k grey">Your latest 5</p><span className="sd-sp" /><button className="sd-open" onClick={() => navigate("/report?view=library")}>Open library →</button></div>
          <div className="sd-cards">{latest.map((i, n) => { const [a, b] = scoreRows(i); return (
            <button key={i.id} className={`sd-sc${n === k ? " on" : ""}`} aria-pressed={n === k} aria-label={`${i.title}, ${tplName(i.r)}, ${ago(i.updated_at)}`} onClick={() => setK(n)} onDoubleClick={() => navigate(`/report?open=${i.id}`)}>
              <span className="r" style={{ background: a.bg, color: a.fg }}><b>{a.t}</b><i>{a.v}</i></span>
              <span className="r" style={{ background: b.bg, color: b.fg }}><b>{b.t}</b><i>{b.v}</i></span>
              <span className="m"><small>{tplName(i.r)}</small><em>{ago(i.updated_at)}</em></span>
            </button>) })}</div>
        </section>}
      </div>
      <aside className="sd-right" aria-label="Start new">
        <p className="sd-k grey">Start new</p>
        <button className="sd-new match" onClick={() => navigate("/report?new=match")}>
          <b>A match</b><span>Six templates, or your own</span>
          <span className="peek"><span className="pg" style={{ aspectRatio: "4 / 5" }}><Near><Thumb r={tiles.match[0]} brand={P.brand} handle={P.handle} logo={P.logo} links={{}} /></Near></span>
            <span className="cd"><Near><CardAlone r={tiles.match[1]} links={{}} /></Near></span></span>
        </button>
        <button className="sd-new player" onClick={() => navigate("/report?new=player")}>
          <b>A player</b><span>Four templates, or your own</span>
          <span className="peek"><span className="pg" style={{ aspectRatio: "4 / 5" }}><Near><Thumb r={tiles.player[0]} brand={P.brand} handle={P.handle} logo={P.logo} links={{}} /></Near></span>
            <span className="cd"><Near><CardAlone r={tiles.player[1]} links={{}} /></Near></span></span>
        </button>
      </aside>
    </main>
  )
}

/* ── Start new: A match ── */
const MATCH_TILES: { id: TemplateId | "vs" | "own"; name: string; note: string }[] = [
  ...TEMPLATES.filter(t => t.id === "game" || t.id === "report").map(t => ({ id: t.id, name: t.name, note: t.note })),
  { id: "vs", name: "VS", note: "Two players, one duel, and who won it" },
  ...TEMPLATES.filter(t => t.id === "formation" || t.id === "journal" || t.id === "breakdown").map(t => ({ id: t.id, name: t.name, note: t.note })),
  { id: "own", name: "Your own", note: "Pick a shape, a layout and a look" },
]
function MatchPage({ P }: { P: StudioProps }) {
  const navigate = useNavigate()
  const [sel, setSel] = useState<string>("game")
  const pages = useMemo(() => Object.fromEntries(MATCH_TILES.filter(t => t.id !== "own").map(t => [t.id, t.id === "vs" ? makeVs(P.handle, SAMPLE_VS) : makeTemplate(t.id as TemplateId, P.handle)])) as Record<string, Report>, [P.handle])
  const pick = (id: string) => {
    setSel(id)
    if (id === "own") navigate("/report?new=own")
    else if (id === "vs") P.onReport(makeVs(P.handle, blankVs(NO_PLAYER)), "vs")
    else P.onTemplate(id as TemplateId)
  }
  return (
    <main className="sd-page">
      <button className="sd-back" onClick={() => navigate("/report")}><ArrowLeft size={15} /> Report and Design</button>
      <h1 className="sd-h">A match</h1>
      <p className="sd-lede">Pick a template. Every word, block and colour can be changed after.</p>
      <div className="sd-ways">{P.ways}</div>
      {P.mine}
      <div className="sd-tiles match" role="list">
        {MATCH_TILES.map(t => <div key={t.id} role="listitem">
          <button className={`sd-tile${sel === t.id ? " on" : ""}`} data-template={t.id} onFocus={() => setSel(t.id)} onClick={() => pick(t.id)} aria-label={`${t.name}: ${t.note}`}>
            <span className={`th${t.id === "own" ? " own" : ""}`}>{t.id === "own" ? <span className="plus"><Plus size={16} /> Shape, layout, look</span>
              : <Near><Thumb r={pages[t.id]} brand={P.brand} handle={P.handle} logo={P.logo} links={{}} /></Near>}</span>
          </button>
          <b className="sd-tn">{t.name}</b><span className="sd-tl">{t.note}</span>
        </div>)}
      </div>
    </main>
  )
}

/* ── Start new: A player ── */
const PLAYER_TILES = [
  { id: "player", name: "Player Report", note: "Two pages for scouts and analysts. Posts as images or prints as a PDF" },
  { id: "card", name: "Player Card", note: "One player, front and back" },
  { id: "top5", name: "Top 5", note: "Your favourites, scattered like cards on a table" },
  { id: "top10", name: "Top 10", note: "Ten faces in a grid, with the list underneath" },
  { id: "own", name: "Your own", note: "Pick a shape, a layout and a look" },
] as const
function PlayerPage({ P, live, links }: { P: StudioProps; live: Item[]; links: Record<string, string> }) {
  const navigate = useNavigate()
  const [p, setP] = useState<PlayerInfo>(NO_PLAYER)
  const [hints, setHints] = useState<Hint[]>([])
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const [sel, setSel] = useState<string>("player")
  const [busy, setBusy] = useState(false)
  const saved: Saved[] = useMemo(() => live.map(i => ({ id: i.id, title: i.title, updated_at: i.updated_at, r: i.r })), [live])
  useEffect(() => { setHints(x => [...P.hints, ...x.filter(y => !P.hints.some(z => z.name === y.name))]) }, [P.hints])
  // your club's squad too, once we know a club
  useEffect(() => { if (!p.club) return; let off = false; playerHints(p.club).then(h => { if (!off) setHints(x => [...x, ...h.filter(y => !x.some(z => z.name === y.name))]) }); return () => { off = true } }, [p.club])
  const list = open ? matchHints(hints, p.name).filter(h => h.name !== p.name) : []
  const last = p.name.trim() && !p.pic.src ? lastPic(p.name, saved) : null
  const named = !!p.name.trim()
  /** a sample, with the player you typed in it (his photo, or a quiet outline until you add one) */
  const me: PlayerInfo = { ...p, pal: p.pal ?? BARCA, pic: p.pic }
  const thumbs = useMemo(() => {
    const swap = (x: PlayerInfo): PlayerInfo => (named ? { ...me, mark: "" } : x)
    return {
      player: makePlayer(P.handle, { ...SAMPLE_PLAYER, p: swap(SAMPLE_PLAYER.p), ...(named ? { team: me.club, note: "" } : {}) }),
      card: makeCard(P.handle, { ...SAMPLE_CARD, p: swap(SAMPLE_CARD.p), ...(named ? { mine: myStats(p.name, saved, "") } : {}) }),

      top5: makeTop(P.handle, { ...SAMPLE_TOP5, players: SAMPLE_TOP5.players.map((x, i) => (i === 0 ? swap(x) : x)) }),
      top10: makeTop(P.handle, { ...SAMPLE_TOP10, players: SAMPLE_TOP10.players.map((x, i) => (i === 0 ? swap(x) : x)) }),
    }
  }, [P.handle, named, p.name, p.club, p.pos, p.num, p.pic.src, p.pic.pz, p.pal?.a, saved]) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (id: string) => {
    setSel(id)
    const who = named ? { ...p, pal: p.pal ?? BARCA } : NO_PLAYER
    const stats = myStats(who.name, saved, "", "", id === "card")
    if (id === "own") { navigate("/report?new=own"); return }
    if (id === "player") { const f = blankPlayer(who, P.scoreName); P.onReport(makePlayer(P.handle, { ...f, matches: watchedRows(who.name, saved) }), "player"); return }
    if (id === "card") {
      const pr = named ? latestPlayerReport(who.name, saved) : null, src = pr?.r.fill?.template === "player" ? pr.r.fill : null
      const f = blankCard(who, P.scoreName)
      P.onReport(makeCard(P.handle, { ...f, mine: stats, ...(src ? { pillars: src.pillars, scoreName: src.scoreName, chip: src.chip, closest: src.closest, verdict: src.verdict } : {}) }), "card"); return
    }
    const n = id === "top10" ? 10 : 5, f = blankTop(n, who)
    P.onReport(makeTop(P.handle, { ...f, mine: f.mine.map((m, i) => (i === 0 && n === 5 ? myStats(who.name, saved, "", "", false) : m)) }), id)
  }
  const addPhoto = async () => { setBusy(true); const pic = await P.pickPhoto(); setBusy(false); if (pic) setP(x => ({ ...x, pic })) }
  const choose = (h: Hint) => { setP(x => ({ ...x, name: h.name, num: h.num || x.num, club: h.club || x.club, pos: h.pos || x.pos })); setOpen(false) }
  const tile = (t: (typeof PLAYER_TILES)[number]) => <div key={t.id} role="listitem">
    <button className={`sd-tile${sel === t.id ? " on" : ""}${t.id === "card" ? " bare" : ""}`} data-template={t.id} onFocus={() => setSel(t.id)} onClick={() => pick(t.id)} aria-label={`${t.name}: ${t.note}`}>
      <span className={`th${t.id === "own" ? " own dashed" : ""}${t.id === "card" ? " card" : ""}`}>
        {t.id === "own" ? <span className="plus big"><Plus size={22} /></span>
          : t.id === "card" ? <CardAlone r={thumbs.card} links={links} />
            : <Near><Thumb r={thumbs[t.id]} brand={P.brand} handle={P.handle} logo={P.logo} links={links} /></Near>}
      </span>
    </button>
    <b className="sd-tn">{t.name}</b><span className="sd-tl">{t.note}</span>
  </div>
  return (
    <main className="sd-page">
      <button className="sd-back" onClick={() => navigate("/report")}><ArrowLeft size={15} /> Report and Design</button>
      <h1 className="sd-h">A player</h1>
      <div className="sd-who" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
        <div className="sd-who-in">
          <input value={p.name} placeholder="Which player? Type a name" aria-label="Which player?" maxLength={40} role="combobox" aria-expanded={!!list.length} aria-autocomplete="list"
            onFocus={() => setOpen(true)} onChange={e => { setP(x => ({ ...x, name: e.target.value })); setOpen(true); setAt(0) }}
            onKeyDown={e => {
              if (!list.length) return
              if (e.key === "ArrowDown") { e.preventDefault(); setAt(a => Math.min(list.length - 1, a + 1)) }
              else if (e.key === "ArrowUp") { e.preventDefault(); setAt(a => Math.max(0, a - 1)) }
              else if (e.key === "Enter") { e.preventDefault(); choose(list[at]) }
              else if (e.key === "Escape") setOpen(false)
            }} />
          {named && (p.club || p.pos) && <span className="sd-who-more">{[p.club, p.pos].filter(Boolean).map(x => ` · ${x}`).join("")}</span>}
          {p.pic.src && <span className="sd-who-pic" title="Photo added"><Check size={14} /> Photo</span>}
          <button className="sd-photo" onClick={addPhoto} disabled={busy}>{busy ? <Loader2 size={14} className="sd-spin" /> : null}{p.pic.src ? "Change photo" : "Add a photo"}</button>
        </div>
        {list.length > 0 && <div className="sd-hints" role="listbox">{list.map((h, n) => <button key={h.name} role="option" aria-selected={n === at} className={n === at ? "on" : ""} onMouseDown={e => e.preventDefault()} onClick={() => choose(h)}>
          <b>{h.name}</b><span>{[h.num && `Nº ${h.num}`, h.club, h.pos].filter(Boolean).join(" · ")}</span></button>)}</div>}
        {last && <button className="sd-last" onClick={() => setP(x => ({ ...x, pic: last }))}><RotateCcw size={13} /> Use your last photo of {p.name.trim()}</button>}
      </div>
      <div className="sd-tiles player" role="list">{PLAYER_TILES.map(tile)}</div>
    </main>
  )
}

/* ── the Library: folders in neat rows, select, Move to folder, Delete, and the Bin ── */
function LibraryPage({ P, rows, live, binned, links, board, saveBoard, toBin, restore, eraseForGood, bin }: {
  P: StudioProps; rows: Item[] | null; live: Item[]; binned: Item[]; links: Record<string, string>; board: Board; saveBoard: (b: Board) => Promise<void>
  toBin: (ids: string[]) => Promise<void>; restore: (ids: string[]) => Promise<void>; eraseForGood: (ids: string[]) => Promise<void>; bin: boolean
}) {
  const navigate = useNavigate()
  const [q, setQ] = useState(P.q)
  const [picking, setPicking] = useState(false)
  const [ticked, setTicked] = useState<Set<string>>(new Set()) // pieces
  const [tickedF, setTickedF] = useState<Set<string>>(new Set()) // folders
  const [moveOpen, setMoveOpen] = useState(false)
  const [naming, setNaming] = useState<{ id: string | null; name: string; then?: string[] } | null>(null)
  const [confirm, setConfirm] = useState<string[] | null>(null)
  const [menu, setMenu] = useState<string | null>(null)
  useEffect(() => { setPicking(false); setTicked(new Set()); setTickedF(new Set()); setMoveOpen(false) }, [P.folder, bin])
  const folder = P.folder ? board.groups.find(g => g.id === P.folder) ?? null : null
  const inAny = new Set(board.groups.flatMap(g => g.ids))
  const byId = new Map(live.map(i => [i.id, i]))
  const qn = norm(q)
  const inside = (g: Folder) => g.ids.map(id => byId.get(id)).filter((x): x is Item => !!x)
  const loose = live.filter(i => !inAny.has(i.id))
  const list = qn ? live.filter(i => norm(`${i.title} ${tplName(i.r)}`).includes(qn)) : folder ? inside(folder) : loose
  const folders = qn || folder ? [] : board.groups
  const n = ticked.size + tickedF.size
  const tick = (id: string) => setTicked(s => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x })
  const tickF = (id: string) => setTickedF(s => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x })
  const allIn = () => { setTicked(new Set(list.map(i => i.id))); setTickedF(new Set(folders.map(f => f.id))) }
  const done = () => { setPicking(false); setTicked(new Set()); setTickedF(new Set()); setMoveOpen(false) }
  const moveTo = async (to: string | null, ids = [...ticked]) => {
    const groups = board.groups.map(g => ({ ...g, ids: g.ids.filter(id => !ids.includes(id)) })).map(g => (g.id === to ? { ...g, ids: [...g.ids, ...ids] } : g))
    await saveBoard({ ...board, groups })
    P.say(`Moved ${ids.length === 1 ? "it" : ids.length} to ${to ? groups.find(g => g.id === to)?.name : "Not in a folder"}.`)
    done()
  }
  const del = async () => {
    // a folder goes with everything in it: its pieces to the Bin, the folder itself away
    const fids = [...tickedF], ids = [...ticked, ...board.groups.filter(g => fids.includes(g.id)).flatMap(g => g.ids)]
    if (fids.length) await saveBoard({ ...board, groups: board.groups.filter(g => !fids.includes(g.id)) })
    await toBin([...new Set(ids)].filter(id => byId.has(id)))
    if (fids.length && !ids.length) P.say(fids.length === 1 ? "Folder deleted." : `${fids.length} folders deleted.`)
    done()
  }
  const nameFolder = async () => {
    if (!naming) return
    const name = naming.name.trim().slice(0, 40) || "Folder"
    if (naming.id) await saveBoard({ ...board, groups: board.groups.map(g => (g.id === naming.id ? { ...g, name } : g)) })
    else {
      const id = Math.random().toString(36).slice(2, 10), ids = naming.then ?? []
      await saveBoard({ ...board, groups: [...board.groups.map(g => ({ ...g, ids: g.ids.filter(x => !ids.includes(x)) })), { id, name, x: 0, y: 0, ids }] })
      if (ids.length) { P.say(`Moved ${ids.length === 1 ? "it" : ids.length} to ${name}.`); done() }
    }
    setNaming(null)
  }
  const card = (i: Item) => {
    const sel = ticked.has(i.id)
    return <div key={i.id} className={`sd-lc${sel ? " on" : ""}${picking ? " picking" : ""}`}>
      <button className="th" style={{ aspectRatio: `${SIZES[i.r.format][0]} / ${SIZES[i.r.format][1]}` }} aria-pressed={picking ? sel : undefined}
        aria-label={picking ? `${sel ? "Unselect" : "Select"} ${i.title}` : `Open ${i.title}`} onClick={() => (picking ? tick(i.id) : navigate(`/report?open=${i.id}`))}>
        <Near><Thumb r={i.r} brand={P.brand} handle={P.handle} logo={P.logo} links={links} /></Near>
        {picking && sel && <span className="tk"><Check size={14} strokeWidth={3} /></span>}
      </button>
      <div className="nm"><b title={i.title}>{i.title}</b>{!picking && <button className="sd-x" aria-label={`Move ${i.title} to the Bin`} title="Move to the Bin" onClick={() => toBin([i.id])}><Trash2 size={13} /></button>}</div>
      <small>{tplName(i.r)} · {ago(i.updated_at)}</small>
    </div>
  }
  const pile = (g: Folder) => {
    const kids = inside(g).slice(0, 3), sel = tickedF.has(g.id)
    return <div key={g.id} className={`sd-fold${sel ? " on" : ""}`}>
      <button className="pile" aria-pressed={picking ? sel : undefined} aria-label={picking ? `${sel ? "Unselect" : "Select"} the folder ${g.name}` : `Open the folder ${g.name}, ${inside(g).length} pieces`}
        onClick={() => (picking ? tickF(g.id) : navigate(`/report?view=library&folder=${g.id}`))}>
        {(kids.length ? kids : [null]).map((k, j, arr) => <span key={j} className={`c${j === 0 ? " front" : ""}`} style={{ left: 34 + j * 12, top: 22 - j * 7, zIndex: arr.length - j }}>
          {k ? <Near><Thumb r={k.r} brand={P.brand} handle={P.handle} logo={P.logo} links={links} /></Near> : <em>Empty</em>}</span>)}
        {picking && sel && <span className="tk"><Check size={14} strokeWidth={3} /></span>}
      </button>
      <div className="nm"><b>{g.name}</b>{!picking && <button className="sd-x" aria-label={`More for ${g.name}`} onClick={() => setMenu(m => (m === g.id ? null : g.id))}><MoreHorizontal size={15} /></button>}</div>
      <small>{inside(g).length} {inside(g).length === 1 ? "piece" : "pieces"}</small>
      {menu === g.id && <div className="sd-pop" onMouseLeave={() => setMenu(null)}>
        <button onClick={() => { setMenu(null); setNaming({ id: g.id, name: g.name }) }}><Pencil size={14} /> Rename</button>
        <button className="bad" onClick={() => { setMenu(null); setTickedF(new Set([g.id])); setTicked(new Set()); setTimeout(() => del(), 0) }}><Trash2 size={14} /> Delete folder</button>
      </div>}
    </div>
  }
  if (bin) return (
    <main className="sd-page lib">
      <button className="sd-back" onClick={() => navigate("/report?view=library")}><ArrowLeft size={15} /> Library</button>
      <div className="sd-lbar"><h1 className="sd-h sm">Bin</h1><span className="sd-count">Kept for {BIN_DAYS} days, then deleted for good</span><span className="sd-sp" />
        {binned.length > 0 && <button className="sd-btn sm" onClick={() => setConfirm(binned.map(i => i.id))}><Trash2 size={14} /> Empty bin</button>}</div>
      {rows === null ? <div className="sd-loading"><Loader2 size={18} className="sd-spin" /> Loading…</div> : !binned.length ? <p className="sd-none">The Bin is empty.</p> : <div className="sd-binlist">
        {binned.map(i => { const left = Math.max(1, BIN_DAYS - Math.floor((Date.now() - Date.parse(i.r.binnedAt!)) / 864e5)); return (
          <div key={i.id} className="sd-binrow">
            <span className="th" style={{ aspectRatio: `${SIZES[i.r.format][0]} / ${SIZES[i.r.format][1]}` }}><Near><Thumb r={i.r} brand={P.brand} handle={P.handle} logo={P.logo} links={links} /></Near></span>
            <div className="nm"><b>{i.title}</b><span>{tplName(i.r)} · {left === 1 ? "deleted for good tomorrow" : `deleted for good in ${left} days`}</span></div>
            <button className="sd-btn sm" onClick={() => restore([i.id])}><RotateCcw size={14} /> Restore</button>
            <button className="sd-btn sm" onClick={() => setConfirm([i.id])}>Delete forever</button>
          </div>) })}
      </div>}
      {confirm && <div className="sd-scrim" onClick={() => setConfirm(null)}><div className="sd-modal" role="alertdialog" aria-label="Delete forever?" onClick={e => e.stopPropagation()}>
        <h3>Delete forever?</h3><p>This can't be undone.</p>
        <div className="sd-acts"><button className="sd-btn" onClick={() => setConfirm(null)}>Cancel</button><button className="sd-btn danger" autoFocus onClick={async () => { const ids = confirm; setConfirm(null); await eraseForGood(ids) }}>Delete forever</button></div>
      </div></div>}
    </main>
  )
  return (
    <main className="sd-page lib">
      <button className="sd-back" onClick={() => navigate(folder ? "/report?view=library" : "/report")}><ArrowLeft size={15} /> {folder ? "Library" : "Report and Design"}</button>
      <div className="sd-lbar">
        <h1 className="sd-h sm">{folder ? folder.name : "Library"}</h1><span className="sd-count">{folder ? `${inside(folder).length} pieces` : `${live.length} ${live.length === 1 ? "piece" : "pieces"} · ${board.groups.length} ${board.groups.length === 1 ? "folder" : "folders"}`}</span>
        <span className="sd-sp" />
        <label className="sd-lsearch"><Search size={14} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search the Library" />{q && <button className="sd-x" aria-label="Clear the search" onClick={() => setQ("")}><X size={13} /></button>}</label>
        {!folder && <button className="sd-btn sm" onClick={() => setNaming({ id: null, name: "" })}><FolderPlus size={14} /> New folder</button>}
        <button className={`sd-btn sm${picking ? " pri" : ""}`} onClick={() => (picking ? done() : setPicking(true))} disabled={!picking && !list.length && !folders.length}>{picking ? "Done" : "Select"}</button>
        <button className="sd-btn sm" onClick={() => navigate("/report?view=bin")}><Trash2 size={14} /> Bin{binned.length ? <span className="sd-n">{binned.length}</span> : null}</button>
      </div>
      {picking && <div className="sd-bulk" role="toolbar" aria-label="Selected">
        <b>{n} selected</b>
        <button className="sd-link" onClick={allIn}>Select all</button>
        <span className="sd-sp" />
        <span style={{ position: "relative" }}>
          <button className="sd-btn sm" disabled={!ticked.size} onClick={() => setMoveOpen(o => !o)}>Move to folder</button>
          {moveOpen && <div className="sd-pop right" onMouseLeave={() => setMoveOpen(false)}>
            {board.groups.filter(g => g.id !== P.folder).map(g => <button key={g.id} onClick={() => moveTo(g.id)}>{g.name}</button>)}
            {P.folder && <button onClick={() => moveTo(null)}>Not in a folder</button>}
            <button onClick={() => { setMoveOpen(false); setNaming({ id: null, name: "", then: [...ticked] }) }}><FolderPlus size={14} /> New folder</button>
          </div>}
        </span>
        <button className="sd-btn sm danger" disabled={!n} onClick={del}><Trash2 size={14} /> Delete</button>
        <button className="sd-btn sm" onClick={done}>Cancel</button>
      </div>}
      {picking && <p className="sd-hint">Click folders and pieces to select them. Delete moves them to the Bin for {BIN_DAYS} days.</p>}
      {rows === null ? <div className="sd-loading"><Loader2 size={18} className="sd-spin" /> Loading…</div> : <>
        {folders.length > 0 && <div className="sd-folds">{folders.map(pile)}</div>}
        {!folder && !qn && folders.length > 0 && <p className="sd-k grey" style={{ margin: "26px 0 14px" }}>Not in a folder · {loose.length}</p>}
        {list.length ? <div className="sd-lgrid">{list.map(card)}</div>
          : <p className="sd-none">{qn ? "Nothing matches. Try a player, a team or a template." : folder ? "This folder is empty. Select pieces in the Library and Move to folder." : live.length ? "Everything is in a folder." : "Nothing here yet. Start a match or a player from your studio."}</p>}
      </>}
      {naming && <div className="sd-scrim" onClick={() => setNaming(null)}><div className="sd-modal" role="dialog" aria-label={naming.id ? "Rename the folder" : "New folder"} onClick={e => e.stopPropagation()}>
        <h3>{naming.id ? "Rename the folder" : "New folder"}</h3>
        <input className="sd-inp" autoFocus value={naming.name} maxLength={40} placeholder="Season 26/27, Scouting, Drafts…" onChange={e => setNaming({ ...naming, name: e.target.value })} onKeyDown={e => { if (e.key === "Enter") nameFolder() }} />
        <div className="sd-acts"><button className="sd-btn" onClick={() => setNaming(null)}>Cancel</button><button className="sd-btn pri" onClick={nameFolder}>{naming.id ? "Rename" : "Make it"}</button></div>
      </div></div>}
    </main>
  )
}

const STUDIO_CSS = `
.sd { min-height: 100vh; background: ${NIGHT}; color: #f2f2ee; font-family: 'Inter', sans-serif; }
.sd *, .sd *::before, .sd *::after { box-sizing: border-box; }
.sd button { font-family: inherit; }
.sd h1, .sd h2, .sd h3, .sd p { text-wrap: balance; }
.sd-sp { flex: 1; }
.sd-spin { animation: sdspin 1s linear infinite; } @keyframes sdspin { to { transform: rotate(360deg); } }
.sd-top { display: flex; align-items: center; gap: 12px; height: 90px; padding: 0 56px; }
.sd-brand { display: flex; align-items: center; gap: 14px; border: none; background: none; color: inherit; cursor: pointer; padding: 0; }
.sd-ps { width: 36px; height: 36px; border-radius: 9px; background: ${LIME}; display: grid; place-items: center; color: ${NIGHT}; font: 800 17px/1 ${COND}; letter-spacing: .02em; }
.sd-brand b { font: 800 28px/1 ${COND}; letter-spacing: .005em; }
.sd-search { position: relative; width: 294px; height: 42px; display: flex; align-items: center; gap: 8px; padding: 0 14px; border: 1px solid #30333a; border-radius: 21px; background: #16181c; color: #9aa0aa; }
.sd-search:focus-within { border-color: ${LIME}; }
.sd-search input { flex: 1; min-width: 0; border: none; outline: none; background: none; color: #f2f2ee; font: 400 15px 'Inter', sans-serif; }
.sd-search input::placeholder { color: #8d929b; }
.sd-search kbd { font: 500 11px ${MONO}; color: #6f747d; border: 1px solid #30333a; border-radius: 5px; padding: 1px 5px; }
.sd-x { width: 24px; height: 24px; border: none; border-radius: 6px; background: none; color: #9aa0aa; display: grid; place-items: center; cursor: pointer; flex: none; }
.sd-x:hover { background: #22252b; color: #fff; }
.sd-found { position: absolute; z-index: 30; top: 50px; right: 0; width: 420px; background: #16181c; border: 1px solid #30333a; border-radius: 14px; padding: 6px; box-shadow: 0 24px 60px rgba(0,0,0,.55); }
.sd-found > button { width: 100%; display: flex; gap: 12px; align-items: center; padding: 8px; border: none; border-radius: 10px; background: none; color: inherit; cursor: pointer; text-align: left; }
.sd-found > button.on { background: rgba(216,243,74,.1); }
.sd-found .th { width: 40px; flex: none; border-radius: 4px; overflow: hidden; background: #22252b; }
.sd-found .tx { min-width: 0; } .sd-found .tx b { display: block; font: 600 14px 'Inter', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .sd-found .tx small { color: #9aa0aa; font-size: 12.5px; }
.sd-found .sd-all { justify-content: flex-start; font: 600 13.5px 'Inter', sans-serif; color: ${LIME}; padding: 10px 8px; border-top: 1px solid #262930; border-radius: 0 0 10px 10px; }
.sd-none { color: #9aa0aa; font-size: 14px; padding: 10px 8px; margin: 0; }
.sd-lib { height: 42px; padding: 0 16px; border-radius: 21px; border: 1px solid #30333a; background: none; color: #f2f2ee; font: 600 15px 'Inter', sans-serif; cursor: pointer; display: inline-flex; gap: 8px; align-items: center; }
.sd-lib span { color: #9aa0aa; font-weight: 500; } .sd-lib:hover { border-color: #4a4e57; }
.sd-me { width: 40px; height: 40px; border-radius: 50%; border: none; color: #fff; font: 800 18px ${COND}; cursor: pointer; }
.sd-loading { display: flex; gap: 10px; align-items: center; color: #9aa0aa; padding: 40px 64px; }
.sd-k { margin: 0; font: 500 13px ${MONO}; letter-spacing: .2em; text-transform: uppercase; color: ${LIME}; } .sd-k.grey { color: #9aa0aa; }
.sd-home { display: grid; grid-template-columns: minmax(0, 836fr) minmax(0, 436fr); gap: 40px; padding: 0 64px 40px; max-width: 1440px; margin: 0 auto; }
.sd-date { margin: 6px 0 0; font: 500 13px ${MONO}; letter-spacing: .2em; color: #9aa0aa; }
.sd-hi { margin: 6px 0 22px; font: 800 60px/1 ${COND}; text-transform: uppercase; letter-spacing: .002em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sd-err { color: #ffb4b4; font-size: 14px; margin: -8px 0 12px; } .sd-err button { border: none; background: none; color: ${LIME}; font-weight: 600; cursor: pointer; }
.sd-spot { position: relative; height: clamp(380px, calc(100vh - 450px), 450px); border-radius: 24px; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr);
  background: radial-gradient(70% 90% at 70% -10%, rgba(255,255,255,.075), rgba(255,255,255,0) 70%), linear-gradient(180deg, #1a1c21 0%, #131418 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,.05); }
.sd-spot-l { position: relative; padding: 40px 18px 40px 40px; display: flex; flex-direction: column; }
.sd-spot h2 { margin: 16px 0 0; font: 800 44px/0.92 ${COND}; max-width: 330px; }
.sd-sub { margin: 10px 0 0; font: 400 16px/1.4 'Inter', sans-serif; color: #a5a9b1; max-width: 300px; }
.sd-acts { display: flex; gap: 10px; margin-top: 26px; flex-wrap: wrap; }
.sd-btn { height: 46px; padding: 0 20px; border-radius: 23px; border: 1px solid #3a3d45; background: none; color: #f2f2ee; font: 600 16px 'Inter', sans-serif; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.sd-btn:hover { border-color: #5a5e67; } .sd-btn:disabled { opacity: .45; cursor: default; }
.sd-btn.pri { background: ${LIME}; border-color: ${LIME}; color: ${NIGHT}; } .sd-btn.pri:hover { filter: brightness(1.05); }
.sd-btn.sm { height: 36px; padding: 0 14px; font-size: 14px; border-radius: 18px; }
.sd-btn.danger { border-color: #ff8fa3; color: #ff8fa3; } .sd-btn.danger:hover { background: rgba(255,143,163,.1); }
.sd-n { margin-left: 2px; color: #9aa0aa; font-weight: 500; }
.sd-dots { position: absolute; left: 40px; bottom: 66px; display: flex; gap: 6px; align-items: center; }
.sd-dots button { width: 8px; height: 8px; border-radius: 4px; border: none; padding: 0; background: #4b4f58; cursor: pointer; transition: width .18s; }
.sd-dots button.on { width: 22px; background: ${LIME}; }
.sd-stage { position: relative; }
.sd-stage::after { content: ""; position: absolute; left: 6%; right: 18%; bottom: 22px; height: 30px; background: radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,.6), rgba(0,0,0,0)); z-index: 0; }
.sd-pw { position: absolute; z-index: 1; top: 34px; bottom: 36px; left: calc(50% - 29px); transform: translateX(-50%); }
.sd-piece { width: 100%; height: 100%; border-radius: 3px; overflow: hidden; box-shadow: 0 30px 60px rgba(0,0,0,.55), 0 2px 0 rgba(255,255,255,.04); }
.sd-ex { position: absolute; z-index: 2; top: -28px; left: 0; font: 500 12px ${MONO}; letter-spacing: .16em; text-transform: uppercase; color: ${LIME}; background: #0b0c0e; padding: 5px 8px; border-radius: 4px; }
.sd-arrow { position: absolute; z-index: 3; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; border-radius: 50%; border: none; background: rgba(40,42,48,.92); color: #fff; display: grid; place-items: center; cursor: pointer; }
.sd-arrow:hover { background: #3a3d45; } .sd-arrow.l { left: -16px; } .sd-arrow.r { right: 16px; }
.sd-latest { margin-top: 22px; }
.sd-row { display: flex; align-items: center; margin-bottom: 12px; }
.sd-open { border: none; background: none; color: #f2f2ee; font: 600 15px 'Inter', sans-serif; cursor: pointer; padding: 4px 0; } .sd-open:hover { color: ${LIME}; }
.sd-cards { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 18px; }
.sd-sc { display: flex; flex-direction: column; padding: 0; border-radius: 6px; border: none; background: ${PANEL}; overflow: hidden; cursor: pointer; color: inherit; text-align: left; outline: 2px solid transparent; outline-offset: 0; }
.sd-sc.on { outline: 4px solid ${LIME}; outline-offset: 2px; } .sd-sc:focus-visible { outline: 3px solid ${LIME}; }
.sd-sc .r { display: flex; justify-content: space-between; align-items: center; height: 32px; padding: 0 10px; font: 800 15px ${COND}; text-transform: uppercase; letter-spacing: .02em; gap: 6px; }
.sd-sc .r b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 800; } .sd-sc .r i { font-style: normal; flex: none; }
.sd-sc .m { padding: 10px 10px 12px; display: flex; flex-direction: column; gap: 4px; }
.sd-sc .m small { font: 500 11px ${MONO}; letter-spacing: .16em; text-transform: uppercase; color: ${LIME}; } .sd-sc .m em { font-style: normal; font-size: 13px; color: #9aa0aa; }
.sd-right { padding-top: 106px; display: flex; flex-direction: column; gap: 16px; }
.sd-right .sd-k { margin: 0 0 -6px; }
.sd-new { position: relative; height: clamp(262px, calc((100vh - 268px) / 2), 316px); border-radius: 18px; border: none; overflow: hidden; text-align: left; padding: 26px 28px; color: #fff; cursor: pointer; display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-start; }
.sd-new.match { background: linear-gradient(160deg, #8f0d42 0%, #6e0a33 100%); } .sd-new.player { background: linear-gradient(160deg, #2348a6 0%, #1a3684 100%); }
.sd-new:hover { filter: brightness(1.06); } .sd-new:focus-visible { outline: 3px solid ${LIME}; outline-offset: 3px; }
.sd-new > b { display: block; font: 800 56px/0.95 ${COND}; text-transform: uppercase; position: relative; z-index: 1; }
.sd-new > span:not(.peek) { display: block; margin-top: 12px; font: 400 15px 'Inter', sans-serif; color: rgba(255,255,255,.86); position: relative; z-index: 1; }
.sd-new .peek { position: absolute; left: 60px; right: 40px; bottom: -40px; height: 190px; }
.sd-new .pg { position: absolute; left: 6%; bottom: 0; width: 44%; transform: rotate(-5deg); border-radius: 3px; overflow: hidden; box-shadow: 0 14px 30px rgba(0,0,0,.45); }
.sd-new .cd { position: absolute; right: 8%; bottom: 14px; width: 40%; aspect-ratio: 5 / 7; transform: rotate(4deg); filter: drop-shadow(0 14px 22px rgba(0,0,0,.45)); }
.sd-ways { margin-top: 40px; } .sd-ways .ow-ways > span { color: #9aa0aa; }
.sd-ways .ow-chip { height: 40px; border-radius: 20px; background: none; border-color: #3a3d45; font-size: 15px; padding: 0 16px; } .sd-ways .ow-chip svg, .sd-ways .ow-chip small { display: none; }
.sd-page { padding: 6px 120px 60px; max-width: 1440px; margin: 0 auto; }
.sd-page.lib { padding: 6px 64px 60px; }
.sd-back { display: inline-flex; align-items: center; gap: 6px; border: none; background: none; color: #a5a9b1; font: 500 16px 'Inter', sans-serif; cursor: pointer; padding: 6px 0; margin-top: 0; } .sd-back:hover { color: #fff; }
.sd-h { margin: 6px 0 0; font: 800 64px/1 ${COND}; text-transform: uppercase; } .sd-h.sm { font-size: 44px; margin: 0; }
.sd-lede { margin: 22px 0 0; font: 400 17px 'Inter', sans-serif; color: #a5a9b1; }
.sd-page .sd-ways { margin-top: 16px; }
.sd-tiles { display: grid; margin-top: 40px; }
.sd-tiles.match { grid-template-columns: repeat(4, 180px); column-gap: 80px; row-gap: 26px; }
.sd-tiles.player { grid-template-columns: repeat(5, 216px); column-gap: 28px; row-gap: 26px; margin-top: 38px; }
.sd-tn + .sd-tl { margin-top: 6px; }
.sd-tile { display: block; padding: 0; border: none; background: none; cursor: pointer; border-radius: 10px; outline: 4px solid transparent; outline-offset: 4px; }
.sd-tile.on { outline-color: ${LIME}; } .sd-tile:focus-visible { outline-color: ${LIME}; }
.sd-tile .th { display: block; overflow: hidden; border-radius: 3px; background: #1a1c21; }
.sd-tiles.match .sd-tile .th { width: 180px; height: 225px; } .sd-tiles.player .sd-tile .th { width: 216px; height: 270px; }
.sd-tile .th.card { background: none; padding: 6px 23px; } .sd-tile.bare .th { background: none; }
.sd-tile .th.own { display: grid; place-items: center; background: #1a1c21; border-radius: 8px; } .sd-tile .th.dashed { background: none; border: 2px dashed #3a3d45; }
.sd-tile .plus { display: inline-flex; align-items: center; gap: 6px; color: #a5a9b1; font: 500 17px 'Inter', sans-serif; flex-direction: column; } .sd-tile .plus.big { color: #a5a9b1; }
.sd-tn { display: block; margin-top: 16px; font: 600 19px 'Inter', sans-serif; letter-spacing: -.005em; }
.sd-tl { display: block; margin-top: 6px; font: 400 14px/1.35 'Inter', sans-serif; color: #a5a9b1; max-width: 180px; text-wrap: balance; }
.sd-tiles.player .sd-tl { max-width: 190px; }
.sd-who { position: relative; width: 690px; margin-top: 22px; }
.sd-who-in { height: 58px; border-radius: 29px; border: 1px solid #3a3d45; background: #16181c; display: flex; align-items: center; padding: 0 6px 0 22px; gap: 6px; }
.sd-who-in:focus-within { border-color: ${LIME}; }
.sd-who-in input { flex: 0 1 auto; min-width: 60px; width: 100%; border: none; outline: none; background: none; color: #fff; font: 500 17px 'Inter', sans-serif; }
.sd-who-in input::placeholder { color: #8d929b; font-weight: 400; }
.sd-who-more { flex: none; color: #8d929b; font-size: 17px; white-space: nowrap; }
.sd-who-pic { flex: none; display: inline-flex; gap: 4px; align-items: center; font: 600 12.5px 'Inter', sans-serif; color: ${LIME}; margin-left: auto; }
.sd-photo { flex: none; margin-left: auto; height: 46px; padding: 0 16px; border-radius: 23px; border: none; background: #f2f2ee; color: ${NIGHT}; font: 600 15px 'Inter', sans-serif; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
.sd-who-pic + .sd-photo { margin-left: 8px; }
.sd-hints { position: absolute; z-index: 20; top: 64px; left: 0; right: 0; background: #16181c; border: 1px solid #30333a; border-radius: 14px; padding: 6px; box-shadow: 0 24px 60px rgba(0,0,0,.55); }
.sd-hints button { width: 100%; display: flex; justify-content: space-between; gap: 12px; padding: 10px 12px; border: none; border-radius: 9px; background: none; color: #fff; font: 500 15px 'Inter', sans-serif; cursor: pointer; text-align: left; }
.sd-hints button.on, .sd-hints button:hover { background: rgba(216,243,74,.1); } .sd-hints span { color: #9aa0aa; font-size: 13.5px; }
.sd-last { margin-top: 10px; border: none; background: none; color: ${LIME}; font: 600 14px 'Inter', sans-serif; cursor: pointer; display: inline-flex; gap: 6px; align-items: center; padding: 4px 0; }
.sd-lbar { display: flex; align-items: center; gap: 10px; margin: 12px 0 22px; flex-wrap: wrap; }
.sd-count { color: #9aa0aa; font-size: 14px; margin-left: 6px; }
.sd-lsearch { height: 36px; width: 220px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #30333a; border-radius: 18px; color: #9aa0aa; }
.sd-lsearch:focus-within { border-color: ${LIME}; } .sd-lsearch input { flex: 1; min-width: 0; border: none; outline: none; background: none; color: #fff; font: 400 14px 'Inter', sans-serif; }
.sd-bulk { position: sticky; top: 10px; z-index: 10; display: flex; align-items: center; gap: 10px; padding: 10px 12px 10px 18px; margin-bottom: 10px; border-radius: 14px; background: #1b1e23; border: 1px solid #30333a; box-shadow: 0 14px 30px rgba(0,0,0,.35); }
.sd-bulk b { font: 600 15px 'Inter', sans-serif; }
.sd-link { border: none; background: none; color: ${LIME}; font: 600 14px 'Inter', sans-serif; cursor: pointer; }
.sd-hint { color: #9aa0aa; font-size: 13.5px; margin: 0 0 14px; }
.sd-pop { position: absolute; z-index: 25; top: 40px; left: 0; min-width: 200px; background: #1b1e23; border: 1px solid #30333a; border-radius: 12px; padding: 6px; box-shadow: 0 20px 40px rgba(0,0,0,.5); display: flex; flex-direction: column; }
.sd-pop.right { left: auto; right: 0; }
.sd-pop button { display: flex; gap: 8px; align-items: center; text-align: left; padding: 9px 10px; border: none; border-radius: 8px; background: none; color: #f2f2ee; font: 500 14px 'Inter', sans-serif; cursor: pointer; white-space: nowrap; }
.sd-pop button:hover { background: #262930; } .sd-pop button.bad { color: #ff8fa3; }
.sd-folds { display: grid; grid-template-columns: repeat(auto-fill, 200px); gap: 26px 28px; }
.sd-fold { position: relative; }
.sd-fold .pile { position: relative; display: block; width: 200px; height: 186px; border: none; border-radius: 14px; background: #16181c; cursor: pointer; padding: 0; outline: 4px solid transparent; outline-offset: 2px; }
.sd-fold.on .pile { outline-color: ${LIME}; } .sd-fold .pile:focus-visible { outline-color: ${LIME}; }
.sd-fold .c { position: absolute; width: 120px; aspect-ratio: 4 / 5; border-radius: 3px; overflow: hidden; background: #22252b; box-shadow: 0 8px 18px rgba(0,0,0,.4); display: grid; place-items: center; }
.sd-fold .c em { color: #6f747d; font: 500 12px 'Inter', sans-serif; font-style: normal; }
.sd-fold .nm, .sd-lc .nm { display: flex; align-items: flex-start; gap: 6px; margin-top: 10px; } .sd-fold .nm b, .sd-lc .nm b { flex: 1; min-width: 0; font: 600 15px/1.3 'Inter', sans-serif; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-wrap: balance; }
.sd-fold small, .sd-lc small { color: #9aa0aa; font-size: 13px; }
.sd-lgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(176px, 1fr)); gap: 28px 24px; }
.sd-lc .th { position: relative; display: block; width: 100%; padding: 0; border: none; border-radius: 4px; overflow: hidden; background: #1a1c21; cursor: pointer; outline: 4px solid transparent; outline-offset: 2px; }
.sd-lc.on .th { outline-color: ${LIME}; } .sd-lc .th:focus-visible { outline-color: ${LIME}; }
.sd-lc .sd-x { opacity: 0; } .sd-lc:hover .sd-x, .sd-lc .sd-x:focus-visible { opacity: 1; }
.tk { position: absolute; top: 8px; right: 8px; width: 24px; height: 24px; border-radius: 50%; background: ${LIME}; color: ${NIGHT}; display: grid; place-items: center; z-index: 5; }
.sd-binlist { display: flex; flex-direction: column; gap: 8px; }
.sd-binrow { display: flex; align-items: center; gap: 14px; padding: 10px 12px; border-radius: 12px; background: #16181c; }
.sd-binrow .th { width: 48px; flex: none; border-radius: 3px; overflow: hidden; background: #22252b; }
.sd-binrow .nm { flex: 1; min-width: 0; } .sd-binrow .nm b { display: block; font: 600 15px 'Inter', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .sd-binrow .nm span { color: #9aa0aa; font-size: 13px; }
.sd-scrim { position: fixed; inset: 0; z-index: 80; background: rgba(5,6,8,.6); display: grid; place-items: center; }
.sd-modal { width: 400px; background: #1b1e23; border: 1px solid #30333a; border-radius: 18px; padding: 22px 22px 18px; box-shadow: 0 30px 70px rgba(0,0,0,.6); }
.sd-modal h3 { margin: 0; font: 800 30px/1 ${COND}; text-transform: uppercase; } .sd-modal p { margin: 10px 0 0; color: #a5a9b1; font-size: 15px; }
.sd-modal .sd-acts { justify-content: flex-end; margin-top: 20px; }
.sd-inp { width: 100%; height: 44px; margin-top: 14px; border-radius: 10px; border: 1px solid #3a3d45; background: #121418; color: #fff; padding: 0 12px; font: 400 15px 'Inter', sans-serif; outline: none; } .sd-inp:focus { border-color: ${LIME}; }
@media (max-width: 1360px) {
  .sd-top { padding: 0 40px; } .sd-home { padding: 0 40px 40px; gap: 32px; } .sd-page { padding: 6px 64px 60px; } .sd-page.lib { padding: 6px 40px 60px; }
  .sd-hi { font-size: 54px; } .sd-spot h2 { font-size: 40px; } .sd-new > b { font-size: 50px; }
  .sd-tiles.match { column-gap: 56px; } .sd-tiles.player { column-gap: 22px; grid-template-columns: repeat(5, 200px); } .sd-tiles.player .sd-tile .th { width: 200px; height: 250px; }
  .sd-new .peek { left: 40px; right: 24px; }
}
`
export { foil }
