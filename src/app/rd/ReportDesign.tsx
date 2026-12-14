import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { Editor, pieceTitle } from "./Editor"
import { Thumb } from "./Thumb"
import { Library, BIN_DAYS } from "./Library"
import { Gallery, GALLERY_CSS, TplCard, startDoc } from "./Gallery"
import { StartFrom, MyTemplates, START_CSS } from "./StartFrom"
import { BLANK_UI_CSS } from "./BlankUi"
import { PAGE_CSS } from "./page"
import { EDITOR_CSS, HOME_CSS } from "./studioCss"
import { TEMPLATES } from "./tpl"
import type { TplDef } from "./tpl/types"
import { cardFrom } from "./tpl/player"
import type { SavedBlock } from "./tpl/blank"
import { blankDoc, clone, plain, type Doc, type Door, type Fixture, type Squad, type TplId } from "./model"
import * as store from "./store"
import { FIXTURES, SQUADS, SHORT_TEAM, squadOf } from "./examples"
import { DOOR } from "./tokens"
import type { BrandLite } from "./ctx"

/* Report and Design ("/report"). The home has two states: returning users see what they were working on first (image 00),
   first-time users see the three doors first (image 01). Each door asks one question (Pick), then a template opens
   laid out with your match or player (Change), then one click posts it (Post). */

const uuid = () => (crypto as any).randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
export function ago(iso: string) {
  const s = (Date.now() - Date.parse(iso)) / 1000
  if (s < 60) return "just now"
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 172800) return "yesterday"
  return `${Math.floor(s / 86400)} d ago`
}

export type TplEntry = { id: TplId; mode?: string; page?: number; name: string; mins: string }
/* Every design is its own tile: 9 under A MATCH, 10 under A PLAYER, 7 under AN IDEA (26 in all). A design that is a mode
   of a template opens in that mode; a Player Analysis page opens the 4-page report on that page. */
export const DOORS: { id: Door; title: string; key: string; count: string; color: string; ink: string; ask: string; tpls: TplEntry[] }[] = [
  { id: "match", title: "A MATCH", key: "Report and break down", count: "Nine templates, or your own", color: DOOR.match, ink: "#fff", ask: "Which game?",
    tpls: [
      { id: "gameReport", name: "Game Report", mins: "~15 min" },
      { id: "micro", mode: "one", name: "Micro Breakdown 1", mins: "~5 min" },
      { id: "micro", mode: "two", name: "Micro Breakdown 2", mins: "~5 min" },
      { id: "micro", mode: "A", name: "Micro Breakdown 3 · Layout A", mins: "~5 min" },
      { id: "micro", mode: "B", name: "Micro Breakdown 3 · Layout B", mins: "~5 min" },
      { id: "micro", mode: "C", name: "Micro Breakdown 3 · Layout C", mins: "~5 min" },
      { id: "journal", name: "Matchday Journal", mins: "~10 min" },
      { id: "twoState", mode: "formations", name: "Two-State · Formations", mins: "~5 min" },
      { id: "twoState", mode: "withWithout", name: "Two-State · With and without", mins: "~5 min" },
    ] },
  { id: "player", title: "A PLAYER", key: "Scout and compare", count: "Ten templates, or your own", color: DOOR.player, ink: "#fff", ask: "Which player?",
    tpls: [
      { id: "playerAnalysis", page: 0, name: "Player Analysis 1 · Cover", mins: "4 pages" },
      { id: "playerAnalysis", page: 1, name: "Player Analysis 2 · Strengths and weaknesses", mins: "4 pages" },
      { id: "playerAnalysis", page: 2, name: "Player Analysis 3 · On the pitch", mins: "4 pages" },
      { id: "playerAnalysis", page: 3, name: "Player Analysis 4 · The verdict", mins: "4 pages" },
      { id: "playerReport", name: "Player Report", mins: "~15 min" },
      { id: "playerCard", name: "Player Card", mins: "one click" },
      { id: "compared", name: "Compared with", mins: "~10 min" },
      { id: "top", mode: "top5", name: "Top 5", mins: "~1 min" },
      { id: "top", mode: "top10", name: "Top 10", mins: "~2 min" },
      { id: "phaseWheel", name: "Phase Wheel", mins: "~5 min" },
    ] },
  { id: "idea", title: "AN IDEA", key: "Visualize and create", count: "Seven templates, or your own", color: DOOR.idea, ink: "#0e0f12", ask: "What do you want to show?",
    tpls: [
      { id: "matrix", mode: "pills", name: "Matrix · Player pills", mins: "~10 min" },
      { id: "matrix", mode: "bullets", name: "Matrix · Bullets", mins: "~10 min" },
      { id: "iconGrid", name: "Icon Grid", mins: "~10 min" },
      { id: "venn", name: "Venn", mins: "~5 min" },
      { id: "article", mode: "shots", name: "Article · Game Shots", mins: "~10 min" },
      { id: "article", mode: "callout", name: "Article · Callout", mins: "~10 min" },
      { id: "zones", name: "Zones Grid", mins: "~10 min" },
    ] },
]
const INTENTS: { label: string; tpl: TplId }[] = [
  { label: "Compare two things", tpl: "matrix" }, { label: "Name the parts", tpl: "iconGrid" }, { label: "Show the overlap", tpl: "venn" },
  { label: "Explain with pictures", tpl: "article" }, { label: "Map strong and open zones", tpl: "zones" },
]
const built = (id: TplId) => !!TEMPLATES[id]

type Live = store.Row & { title: string }

export default function ReportDesign() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [me, setMe] = useState<store.Me | null>(null)
  const [rows, setRows] = useState<store.Row[] | null>(null)
  const [old, setOld] = useState(0)
  const [board, setBoardState] = useState<store.Board>({})
  const [mine, setMine] = useState<Doc[]>([])
  const [err, setErr] = useState(false)
  const [toast, setToast] = useState("")
  const say = useCallback((t: string) => { setToast(t); setTimeout(() => setToast(x => (x === t ? "" : x)), 3200) }, [])

  const load = useCallback(async () => {
    try {
      const m = await store.me()
      if (!m) return
      setMe(m)
      const [{ rows, old }, b] = await Promise.all([store.listDocs(m.uid), store.getBoard(m.uid)])
      // the Bin keeps pieces 30 days, then they go for good
      const expired = rows.filter(r => r.doc.binnedAt && Date.now() - Date.parse(r.doc.binnedAt) > BIN_DAYS * 864e5).map(r => r.id)
      if (expired.length) store.deleteDocs(m.uid, expired).catch(() => {})
      setRows(rows.filter(r => !expired.includes(r.id))); setOld(old); setBoardState(b.board); setMine(b.templates); setErr(false)
    } catch { setErr(true); setRows([]) }
  }, [])
  useEffect(() => { void load() }, [load])

  const saveBoard = useCallback(async (b: store.Board) => { setBoardState(b); if (me) await store.setBoard(me.uid, b).catch(() => say("Couldn't save that. Check your connection.")) }, [me, say])

  const openId = params.get("open"), view = params.get("view"), door = params.get("new") as Door | null
  const from = (["notes", "shot"] as const).find(k => params.get("from") === k) ?? null
  const live: Live[] = useMemo(() => (rows ?? []).filter(r => !r.doc.binnedAt).map(r => ({ ...r, title: pieceTitle(r.doc) })), [rows])
  const binned = useMemo(() => (rows ?? []).filter(r => r.doc.binnedAt), [rows])

  const create = useCallback(async (doc: Doc) => {
    if (!me) return
    const id = uuid()
    await store.saveDoc(me.uid, id, pieceTitle(doc), doc).catch(() => say("Couldn't save. Check your connection."))
    setRows(r => [{ id, title: pieceTitle(doc), updated_at: new Date().toISOString(), doc }, ...(r ?? [])])
    navigate(`/report?open=${id}`)
  }, [me, navigate, say])

  const saveTemplate = useCallback(async (d: Doc) => {
    if (!me) return
    const copy = clone(d); copy.binnedAt = null; copy.meta.myTpl = true; copy.meta.example = false
    const next = [...mine, copy].slice(-40)
    await store.setTemplates(me.uid, next).catch(e => { say("Couldn't save your template. Check your connection."); throw e })
    setMine(next)
  }, [me, mine, say])
  const removeTemplate = async (i: number) => {
    if (!me) return
    const next = mine.filter((_, j) => j !== i)
    setMine(next)
    await store.setTemplates(me.uid, next).catch(() => say("Couldn't remove that. Check your connection."))
  }
  const useTemplate = (d: Doc) => { const c = clone(d); c.binnedAt = null; c.meta.myTpl = false; void create(c) }
  const saved = board.saved ?? []

  const toBin = async (ids: string[]) => {
    if (!me) return
    const at = new Date().toISOString()
    const next = (rows ?? []).map(r => (ids.includes(r.id) ? { ...r, doc: { ...r.doc, binnedAt: at } } : r))
    setRows(next)
    await Promise.all(next.filter(r => ids.includes(r.id)).map(r => store.saveDoc(me.uid, r.id, pieceTitle(r.doc), r.doc))).catch(() => say("Couldn't move that to the Bin."))
    say(ids.length === 1 ? "Moved to the Bin. Restore it there within 30 days." : `${ids.length} moved to the Bin. Restore them there within 30 days.`)
  }
  const restore = async (ids: string[]) => {
    if (!me) return
    const next = (rows ?? []).map(r => (ids.includes(r.id) ? { ...r, doc: { ...r.doc, binnedAt: null } } : r))
    setRows(next)
    await Promise.all(next.filter(r => ids.includes(r.id)).map(r => store.saveDoc(me.uid, r.id, pieceTitle(r.doc), r.doc))).catch(() => say("Couldn't restore that."))
    say(ids.length === 1 ? "Restored." : `${ids.length} restored.`)
  }
  const eraseForGood = async (ids: string[]) => {
    if (!me) return
    await store.deleteDocs(me.uid, ids).catch(() => say("Couldn't delete that."))
    setRows(r => (r ?? []).filter(x => !ids.includes(x.id)))
    await saveBoard({ ...board, groups: (board.groups ?? []).map(g => ({ ...g, ids: g.ids.filter(i => !ids.includes(i)) })) })
  }

  const css = <style>{PAGE_CSS + EDITOR_CSS + HOME_CSS + GALLERY_CSS + START_CSS + BLANK_UI_CSS}</style>
  if (!me || rows === null) return <div className="rdh">{css}<div className="rdh-loading" /></div>

  if (openId) {
    const row = rows.find(r => r.id === openId)
    if (!row) return <div className="rdh">{css}<Top me={me} live={live} count={live.length} /><div className="rdh-wrap"><p className="rdh-sub">That piece isn't here. It may have been deleted, or made in the old Match Report.</p><button className="rdh-btn" onClick={() => navigate("/report")}>Back to Report and Design</button></div></div>
    const squads = squadsFor(row.doc)
    return <>{css}<Editor key={row.id} me={me} id={row.id} initial={row.doc} squads={squads} tipsSeen={board.tips ?? []}
      onTipSeen={t => void saveBoard({ ...board, tips: [...new Set([...(board.tips ?? []), t])] })}
      onBack={() => { void load(); navigate("/report") }}
      onSaveTemplate={saveTemplate} savedBlocks={saved}
      onSaveBlock={sb => void saveBoard({ ...board, saved: [...saved, sb].slice(-40) })}
      onDeleteSaved={i => void saveBoard({ ...board, saved: saved.filter((_, j) => j !== i) })}
      onMake={d => { const m = TEMPLATES[d.tpl]?.makes; if (m) void create(m.from(d)) }} /></>
  }

  return (
    <div className="rdh">
      {css}
      <Top me={me} live={live} count={live.length} />
      {view === "templates" ? <Gallery doors={DOORS} me={me} onStart={create} />
        : view === "mine" ? <MyTemplates me={me} list={mine} onUse={useTemplate} onRemove={i => void removeTemplate(i)} onBack={() => navigate("/report")} />
        : view === "library" || view === "bin"
        ? <Library me={me} live={live} binned={binned} board={board} saveBoard={saveBoard} toBin={toBin} restore={restore} eraseForGood={eraseForGood} bin={view === "bin"} folder={params.get("folder")} q={params.get("q") ?? ""} old={old} say={say} />
        : door ? <Pick door={door} me={me} live={live} onCreate={create} />
        : <Home me={me} live={live} err={err} retry={load} onCreate={create} />}
      {from && <StartFrom kind={from} me={me} onClose={() => navigate("/report")} onCreate={create} />}
      {toast && <div className="rdh-toast">{toast}</div>}
    </div>
  )
}

/** The two teams of a piece, ours first (example squads until real data is on) */
function squadsFor(doc: Doc): Squad[] {
  if (doc.meta.squads?.length) return doc.meta.squads
  const a = doc.meta.us ? squadOf(doc.meta.us) : undefined, b = doc.meta.them ? squadOf(doc.meta.them) : undefined
  return [a, b].filter(Boolean) as Squad[]
}

/* ── the top bar: logo, search, Library, you ── */
function Top({ me, live, count }: { me: store.Me; live: Live[]; count: number }) {
  const navigate = useNavigate()
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const inp = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); inp.current?.focus(); setOpen(true) } }
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on)
  }, [])
  const hits = q.trim() ? live.filter(r => norm(`${r.title} ${TEMPLATES[r.doc.tpl]?.name ?? ""} ${plain(r.doc.f.score)} ${r.doc.meta.subject ?? ""}`).includes(norm(q))).slice(0, 6) : live.slice(0, 5)
  const go = (r?: Live) => { setOpen(false); setQ(""); inp.current?.blur(); if (r) navigate(`/report?open=${r.id}`) }
  return (
    <header className="rdh-top">
      <button className="logo" onClick={() => navigate("/")} aria-label="PitchStudio home"><i>PS</i><b>Report and Design</b></button>
      <div className="grow" />
      <div className="rdh-search">
        <input ref={inp} value={q} placeholder="Search your work" aria-label="Search your work" onChange={e => { setQ(e.target.value); setOpen(true); setHi(0) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={e => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHi(h => Math.min(hits.length, h + 1)) }
            if (e.key === "ArrowUp") { e.preventDefault(); setHi(h => Math.max(0, h - 1)) }
            if (e.key === "Enter") { if (hi < hits.length) go(hits[hi]); else { navigate(`/report?view=library&q=${encodeURIComponent(q)}`); go() } }
            if (e.key === "Escape") go()
          }} />
        {!q && <span className="kbd">⌘K</span>}
        {open && (
          <div className="drop" onMouseDown={e => e.preventDefault()}>
            {hits.length ? hits.map((r, i) => (
              <button key={r.id} className={`r${i === hi ? " on" : ""}`} onMouseEnter={() => setHi(i)} onClick={() => go(r)}>
                <span className="th"><Thumb doc={r.doc} w={40} h={50} handle={me.handle} brand={me.brand} /></span>
                <span className="tx"><b>{r.title}</b><span>{TEMPLATES[r.doc.tpl]?.name} · {ago(r.updated_at)}</span></span>
              </button>
            )) : <div className="none">{q.trim() ? "Nothing matches. Try a player, a team or a template." : "Nothing made yet."}</div>}
            <button className={`all${hi === hits.length ? " on" : ""}`} onClick={() => { navigate(`/report?view=library${q ? `&q=${encodeURIComponent(q)}` : ""}`); go() }}>See all in Library →</button>
          </div>
        )}
      </div>
      <button className="rdh-lib" onClick={() => navigate("/report?view=templates")}>All templates</button>
      <button className="rdh-lib" onClick={() => navigate("/report?view=library")}>Library<span>{count}</span></button>
      <button className="rdh-av" style={{ background: me.brand.color }} onClick={() => navigate("/profile")} aria-label="Your Creator Profile">{me.brand.initial}</button>
    </header>
  )
}

/* ── home ── */
function greet(now = new Date()) { const h = now.getHours(); return h < 12 ? "GOOD MORNING" : h < 18 ? "GOOD AFTERNOON" : "GOOD EVENING" }
const today = () => new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).replace(",", "").toUpperCase()

function Home({ me, live, err, retry, onCreate }: { me: store.Me; live: Live[]; err: boolean; retry: () => void; onCreate: (d: Doc) => void }) {
  const navigate = useNavigate()
  const latest = live.slice(0, 5)
  const [i, setI] = useState(0)
  const cur = latest[Math.min(i, latest.length - 1)]
  useEffect(() => {
    if (!latest.length) return
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea, [contenteditable]")) return
      if (e.key === "ArrowRight") setI(x => (x + 1) % latest.length)
      if (e.key === "ArrowLeft") setI(x => (x - 1 + latest.length) % latest.length)
    }
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on)
  }, [latest.length])
  const startExample = (d: Door) => { const t = DOOR_THUMBS[d].find(x => built(x.id)); if (t) onCreate(TEMPLATES[t.id].example(t.mode ?? "")) }

  if (!latest.length) return (
    <div className="rdh-wrap">
      <div className="rdh-date">{today()}</div>
      <h1 className="rdh-hi">WELCOME, {me.handle.toUpperCase()}</h1>
      <div className="rdh-subrow"><p className="rdh-sub">Pick what you want to make. Each one opens on a finished example you change.</p><button className="rdh-alltpl" onClick={() => navigate("/report?view=templates")}>See all 26 templates →</button></div>
      {err && <p className="rdh-err">Your work didn't load. <button onClick={retry}>Try again</button></p>}
      <div className="rdh-doors3">
        {DOORS.map(d => (
          <div key={d.id} role="button" tabIndex={0} className={`rdh-door big ${d.id}`} style={{ background: d.color, color: d.ink }} onClick={() => navigate(`/report?new=${d.id}`)} onKeyDown={e => { if (e.key === "Enter") navigate(`/report?new=${d.id}`) }}>
            <h3>{d.title}</h3><b>{d.key}</b><span className="c">{d.count}</span>
            <span className="ex">EXAMPLE</span>
            <DoorThumbs d={d.id} me={me} big />
            {DOOR_THUMBS[d.id].some(t => built(t.id)) && <button className="rdh-btn go2" onClick={e => { e.stopPropagation(); startExample(d.id) }}>Start from this</button>}
          </div>
        ))}
      </div>
      <div className="rdh-or">
        <span>OR START FROM</span>
        <button className="rdh-chip" onClick={() => navigate("/report?from=notes")}>Paste your notes</button>
        <button className="rdh-chip" onClick={() => navigate("/report?from=shot")}>A Game Shot</button>
        <button className="rdh-chip" onClick={() => navigate("/report?view=mine")}>My templates</button>
        <button className="rdh-chip" onClick={() => onCreate(blankDoc("blank", "x"))}>Blank page</button>
        <HowItWorks />
      </div>
    </div>
  )

  const series = cur ? plain(cur.doc.f.series) : ""
  const meta = cur ? `${series ? titleCase(series) : TEMPLATES[cur.doc.tpl]?.name} · edited ${ago(cur.updated_at)}` : ""
  return (
    <div className="rdh-wrap">
      <div className="rdh-date">{today()}</div>
      <h1 className="rdh-hi">{greet()}, {me.handle.toUpperCase()}</h1>
      {err && <p className="rdh-err">Your work didn't load. <button onClick={retry}>Try again</button></p>}
      <div className="rdh-grid">
        <div>
          <div className="rdh-spot">
            <div className="txt">
              <div className="k">PICK UP WHERE YOU LEFT OFF</div>
              <h2>{cur ? spotTitle(cur) : ""}</h2>
              <div className="meta">{meta}</div>
              <div className="acts">
                <button className="rdh-btn" onClick={() => navigate(`/report?open=${cur.id}`)}>Continue</button>
                <button className="rdh-btn ghost" onClick={() => { const d = clone(cur.doc); d.binnedAt = null; onCreate(d) }}>Duplicate</button>
              </div>
            </div>
            {latest.length > 1 && <button className="arr" style={{ left: 426 }} aria-label="Previous" onClick={() => setI(x => (x - 1 + latest.length) % latest.length)}>‹</button>}
            <div className="stage">{cur && <div onClick={() => navigate(`/report?open=${cur.id}`)}><SpotPage doc={cur.doc} me={me} /></div>}</div>
            {latest.length > 1 && <button className="arr" style={{ right: 56 }} aria-label="Next" onClick={() => setI(x => (x + 1) % latest.length)}>›</button>}
            {latest.length > 1 && <div className="dots">{latest.map((r, j) => <button key={r.id} className={j === i ? "on" : ""} aria-label={`Show ${r.title}`} onClick={() => setI(j)} />)}</div>}
          </div>
          <div className="rdh-l5h"><span>YOUR LATEST {latest.length}</span><button onClick={() => navigate("/report?view=library")}>Open library →</button></div>
          <div className="rdh-l5">
            {latest.map((r, j) => <LatestCard key={r.id} r={r} on={j === i} onClick={() => setI(j)} onOpen={() => navigate(`/report?open=${r.id}`)} />)}
            {Array.from({ length: 5 - latest.length }, (_, k) => <div key={"e" + k} />)}
          </div>
        </div>
        <div>
          <div className="rdh-start"><span>START NEW</span><span className="links"><button className="rdh-alltpl ghost" onClick={() => onCreate(blankDoc("blank", "x"))}>Blank page</button><button className="rdh-alltpl" onClick={() => navigate("/report?view=templates")}>All 26 templates →</button></span></div>
          <div className="rdh-doors">
            {DOORS.map(d => (
              <div key={d.id} role="button" tabIndex={0} className={`rdh-door ${d.id}`} style={{ background: d.color, color: d.ink }} onClick={() => navigate(`/report?new=${d.id}`)} onKeyDown={e => { if (e.key === "Enter") navigate(`/report?new=${d.id}`) }}>
                <h3>{d.title}</h3><b>{d.key}</b><span className="c">{d.count}</span>
                <span className="go">→</span>
                <DoorThumbs d={d.id} me={me} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s|·\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bNº\b/i, "Nº")
function spotTitle(r: Live) { const h = plain(r.doc.f.head); if (!h) return r.title; return h.charAt(0) + h.slice(1).toLowerCase() }

function SpotPage({ doc, me }: { doc: Doc; me: store.Me }) {
  const def = TEMPLATES[doc.tpl]
  if (!def) return null
  return <Thumb doc={doc} w={300} handle={me.handle} brand={me.brand} />
}

/** "Your latest 5": two title stripes in the piece's colours, its type and when */
function LatestCard({ r, on, onClick, onOpen }: { r: Live; on: boolean; onClick: () => void; onOpen: () => void }) {
  const d = r.doc, def = TEMPLATES[d.tpl]
  const m = d.meta.match
  let rows: [string, string, string, string, string?][]
  if (m) {
    const a = squadOf(m.home), b = squadOf(m.away)
    const ink = (c?: string) => (c && ["#6cabdd", "#f4f4f4", "#4f8fcb"].includes(c) ? "#0e0f12" : "#fff")
    rows = [[SHORT_TEAM(m.home), m.hs != null ? String(m.hs) : "", a?.colour ?? "#a50044", ink(a?.colour)], [SHORT_TEAM(m.away), m.as != null ? String(m.as) : "", b?.colour ?? "#1d4ed8", ink(b?.colour)]]
  } else {
    const t = (d.meta.subject || r.title).toUpperCase().split(" ")
    const half = Math.ceil(t.length / 2)
    rows = [[t.slice(0, half).join(" "), "", "#a50044", "#fff"], [t.slice(half).join(" ") || " ", "", "#1d4ed8", "#fff"]]
  }
  return (
    <button className={`rdh-card${on ? " on" : ""}`} onClick={onClick} onDoubleClick={onOpen} title={`${r.title}: double-click to open`}>
      {rows.map(([t, v, bg, fg], i) => <div key={i} className="st" style={{ background: bg, color: fg }}><span>{t}</span><span>{v}</span></div>)}
      <div className="ty">{def?.name ?? "Report"}</div>
      <div className="ago">{ago(r.updated_at)}</div>
    </button>
  )
}

/** Each door's two example thumbnails */
const DOOR_THUMBS: Record<Door, { id: TplId; mode?: string }[]> = {
  match: [{ id: "gameReport" }, { id: "journal" }],
  player: [{ id: "playerReport" }, { id: "playerCard" }],
  idea: [{ id: "venn" }, { id: "zones" }],
}
function DoorThumbs({ d, me, big }: { d: Door; me: store.Me; big?: boolean }) {
  const pics = DOOR_THUMBS[d].filter(t => built(t.id))
  const w = big ? 172 : 112
  const docs = useMemo(() => pics.map(t => TEMPLATES[t.id].example(t.mode ?? "")), [d]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!docs.length) return <div className="th soon"><span>Templates arrive in the next preview</span></div>
  return (
    <div className="th">
      {docs.slice(0, 2).reverse().map((doc, k, arr) => {
        const front = k === arr.length - 1
        return <div key={k} style={{ left: front ? 0 : big ? 56 : 46, top: front ? (big ? 14 : 10) : 0, transform: `rotate(${front ? -3 : 4}deg)`, zIndex: front ? 2 : 1 }}>
          <Thumb doc={doc} w={w} h={w * 1.32} handle={me.handle} brand={me.brand} />
        </div>
      })}
    </div>
  )
}

function HowItWorks() {
  const [open, setOpen] = useState(false)
  return <>
    <button className="rdh-how" onClick={() => setOpen(true)}><i>▶</i>How it works · 30 sec</button>
    {open && <div className="rde-modal" onClick={() => setOpen(false)}><div className="box" onClick={e => e.stopPropagation()}>
      <div className="bh"><b>How it works</b><button onClick={() => setOpen(false)}>Close</button></div>
      <div className="rdh-video">Your 30-second video goes here once the tools are final.</div>
    </div></div>}
  </>
}

/* ── Pick: one question per door, then a template ── */
function Pick({ door, me, live, onCreate }: { door: Door; me: store.Me; live: Live[]; onCreate: (d: Doc) => void }) {
  const navigate = useNavigate()
  const D = DOORS.find(d => d.id === door)!
  const [q, setQ] = useState(door === "match" ? (me.club ?? "") : "")
  const [fx, setFx] = useState<Fixture | null>(null)
  const [real, setReal] = useState<{ fixtures: Fixture[]; squads: Squad[]; team?: string } | null>(null)
  const [intent, setIntent] = useState<TplId | null>(null)
  const [player, setPlayer] = useState<{ name: string; club: string; pos: string; age?: string; num?: string } | null>(null)
  // real fixtures once football-data.org is switched on
  useEffect(() => {
    if (door !== "match" || q.trim().length < 3) return
    const t = setTimeout(() => { store.fixtures(q.trim()).then(setReal) }, 350)
    return () => clearTimeout(t)
  }, [q, door])
  const fixtures = (real?.fixtures?.length ? real.fixtures : FIXTURES).filter(f => !q.trim() || norm(`${f.home} ${f.away} ${SHORT_TEAM(f.home)} ${SHORT_TEAM(f.away)}`).includes(norm(q)))
  const allSquads = [...(real?.squads ?? []), ...SQUADS]
  const issue = live.filter(r => r.doc.tpl === "gameReport").length + 1
  const usTeam = (f: Fixture) => real?.team && (f.home === real.team || f.away === real.team) ? real.team : (norm(q) && norm(`${f.away} ${SHORT_TEAM(f.away)}`).includes(norm(q)) && !norm(`${f.home} ${SHORT_TEAM(f.home)}`).includes(norm(q)) ? f.away : f.home)
  const players = useMemo(() => {
    const out: { name: string; club: string; pos: string; num?: string }[] = []
    for (const s of allSquads) for (const m of s.men) out.push({ name: m.name, club: s.team, pos: ({ GK: "Goalkeeper", DF: "Defender", MF: "Midfielder", FW: "Forward" } as const)[m.pos], num: m.num })
    return out
  }, [real]) // eslint-disable-line react-hooks/exhaustive-deps
  const pHits = door === "player" && q.trim() ? players.filter(p => norm(`${p.name} ${p.club}`).includes(norm(q))).slice(0, 6) : []

  const open = (t: TplEntry) => {
    const def = TEMPLATES[t.id] as TplDef | undefined
    if (!def) return
    if (door === "match" && fx && def.pick) {
      const us = usTeam(fx), them = us === fx.home ? fx.away : fx.home
      const usS = allSquads.find(s => s.team === us), themS = allSquads.find(s => s.team === them)
      const d = def.pick({ fixture: fx, us: usS, them: themS, issue }, t.mode ?? "")
      d.mode = d.mode || (t.mode ?? def.modes?.[0]?.id ?? "")
      d.meta.match = { home: fx.home, away: fx.away, hs: fx.hs, as: fx.as }
      d.meta.us = us; d.meta.them = them
      if (real && usS) d.meta.squads = [usS, themS].filter(Boolean) as Squad[]
      onCreate(d); return
    }
    // the Player Card is made from his latest Player Report when there is one
    if (t.id === "playerCard" && player) { const rep = live.find(r => r.doc.tpl === "playerReport" && norm(r.doc.meta.subject ?? "") === norm(player.name)); if (rep) { onCreate(cardFrom(rep.doc)); return } }
    if (door === "player" && player && def.pick) { const d = def.pick({ player, issue }, t.mode ?? ""); d.meta.subject = player.name; if (t.page) d.f = { ...d.f, _open: String(t.page) }; onCreate(d); return }
    const d = startDoc(t)
    if (d) onCreate(d)
  }
  const tiles = door === "idea" && intent ? D.tpls.filter(t => t.id === intent) : D.tpls
  const chosen = door === "match" ? !!fx : door === "player" ? !!player : !!intent
  const what = door === "match" ? (fx ? `${SHORT_TEAM(fx.home)} ${fx.status === "played" ? `${fx.hs}–${fx.as}` : "v"} ${SHORT_TEAM(fx.away)}` : "") : door === "player" ? (player?.name ?? "") : ""
  return (
    <div className="rdp">
      <button className="sd-back" onClick={() => navigate("/report")}>← Report and Design</button>
      <header className="rdp-head">
        <span className="tag" style={{ background: D.color, color: D.ink }}>{D.title}</span>
        <b>{D.key}</b>
      </header>

      <section className="rdp-step">
        <div className="stepl"><i>1</i>{D.ask}</div>
        <div className="rdp-ask">
          {door !== "idea" && <input className="find" autoFocus value={q} onChange={e => { setQ(e.target.value); setFx(null); setPlayer(null) }} placeholder={door === "match" ? "Search a team" : "Search a player"} />}
          {door === "match" && <div className="rdp-fx">{fixtures.slice(0, 4).map(f => (
            <button key={f.id} className={fx?.id === f.id ? "on" : ""} onClick={() => setFx(fx?.id === f.id ? null : f)}>
              <b>{SHORT_TEAM(f.home)} {f.status === "played" ? `${f.hs}–${f.as}` : "v"} {SHORT_TEAM(f.away)}</b>
              <span>{f.comp} · {when(f)}<em className={f.status === "next" ? "next" : ""}>{f.status === "played" ? "PLAYED" : "NEXT"}</em></span>
            </button>))}
            {!fixtures.length && <p className="rdp-note">No games match. Try the team's name.</p>}
          </div>}
          {door === "player" && <div className="rdp-fx">{(player ? [player] : pHits).map(p => (
            <button key={p.name + p.club} className={player?.name === p.name ? "on" : ""} onClick={() => setPlayer(player?.name === p.name ? null : p)}>
              <b>{p.name}</b><span>{p.club} · {p.pos}{p.num ? ` · Nº ${p.num}` : ""}</span>
            </button>))}
            {!q.trim() && <p className="rdp-note">Type a name: it fills club, position, number and a photo spot.</p>}
          </div>}
          {door === "idea" && <div className="rdp-intent">{INTENTS.map(i => <button key={i.tpl} className={intent === i.tpl ? "on" : ""} onClick={() => setIntent(intent === i.tpl ? null : i.tpl)}>{i.label}<span>{TEMPLATES[i.tpl]?.name}</span></button>)}</div>}
        </div>
        {door === "match" && <p className="rdp-note">{real ? "Fixtures and squads: football-data.org." : "Example games from your reports. Real fixtures arrive once match data is switched on."}</p>}
      </section>

      <section className="rdp-step">
        <div className="stepl"><i>2</i>{chosen && what ? <>Pick a template for <em>{what}</em></> : "Pick a template"}<span className="n">{tiles.length} {tiles.length === 1 ? "template" : "templates"}</span></div>
        {!chosen && door !== "idea" && <p className="hint">Or open any of them now on its finished example.</p>}
        <div className="tg-grid">
          {tiles.map(t => <TplCard key={t.id + (t.mode ?? "") + (t.page ?? "")} e={t} color={D.color} me={me} hint={chosen ? "Make this" : "Start from this"} onPick={() => open(t)} />)}
          {!(door === "idea" && intent) && <div className="tg-card tg-own">
            <div className="pv" role="button" tabIndex={0} onClick={() => onCreate(blankDoc("blank", "x"))} onKeyDown={e => { if (e.key === "Enter") onCreate(blankDoc("blank", "x")) }}><span className="plus">+</span>Start from a blank page</div>
            <div className="nm"><b>Your own</b><span>your pace</span></div>
          </div>}
        </div>
      </section>
    </div>
  )
}
const when = (f: Fixture) => {
  const d = new Date(f.date + "T12:00:00"), days = Math.round((d.getTime() - Date.now()) / 864e5)
  if (f.status === "next" && days >= 0 && days <= 7) return days <= 1 ? "tomorrow" : d.getDay() === 0 || d.getDay() === 6 ? "this weekend" : d.toLocaleDateString("en-GB", { weekday: "long" })
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

export type { ReactNode, BrandLite }
