import { useEffect, useRef, useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { useLocation, useNavigate } from "react-router"
import { exportStarted, reportError, toolOpened } from "../lib/telemetry"
import { Activity, ArrowRight, BarChart3, Circle as CircleIcon, Copy, Download, FolderOpen, Gauge, Hash, Heading1, ImagePlus, Lightbulb, ListOrdered, Loader2, Maximize, MousePointer2, MoveUpRight, Plus, Redo2, Spline, Square, Type, Undo2, UserPlus, UserRound, X, ZoomIn, ZoomOut, MapPin, LayoutTemplate , PanelLeft} from "lucide-react"
import { supabase } from "../lib/supabase"
import { stripHandleSuffix } from "../lib/account"
import { relTime } from "../lib/time"
import { pieceName, isAutoName, listName } from "../lib/names"
import { Mark as PSMark } from "../brand/Mark"
import { DEFAULT_BRAND, cardColours, logoToDataUrl, readBrand, type Brand } from "../brand/brand"
import { Canvas, clampCrop, moveBlock, type Mode, type PitchTool, type Sel } from "../report/Canvas"
import { Panel, PITCH_HINTS } from "../report/Panel"
import { ReportView, blockBox } from "../report/Draw"
import { BLANK_GAME, MAX_MINE, SAMPLES_AS_OF, SAMPLES_BY, TEMPLATES, asTemplate, fromMine, makeTemplate, nextGameFrom, type MyTemplate, type TemplateId } from "../report/templates"
import { OwnStart } from "../report/OwnStart"
import { applyLook, stackBox, stackPlace } from "../report/own"
import { FillForm } from "../report/FillForm"
import { Dock, STAGE_CSS, type DockItem } from "../board/Stage"
import { Library } from "../report/Library"
import { PasteNotes } from "../report/PasteNotes"
import { Studio, type StudioView } from "../report/Studio"
import { ShotThumb, loadLibrary } from "../report/Side"
import { myStats, lastPic as lastPicOf, latestPlayerReport, playerHints, watchedRows, type Hint, type Saved } from "../report/players"
import type { PlayerCtx } from "../report/PlayerForms"
import { jsPDF } from "jspdf"
import { Side, shotFile, type LibItem } from "../report/Side"
import { boardPitch } from "../report/fromBoard"
import { applyFill, journalToGame, lockEdited, reflow, unlock as unlockSection, SECTION_SLOTS } from "../report/fill"
import { peekIssue, takeIssue } from "../lib/issues"
import { DEFAULT_TEAMS, FORMATS, MAX_BLOCKS, MAX_MARKS, SIZES, mediaOf, newId, pitchBox, projector, readReport, type Block, type Fill, type Mark, type Pic, type PhotoBlock, type PitchBlock, type PlayerInfo, type Pt, type Report, type Shape, type Team } from "../report/model"
import { setXIs } from "../report/templates"
import { applyLineup, formationOf, lineupOf, lineupText, placeFormation, type Squad } from "../report/team"
import { downloadMedia, mediaLinks, preparePhoto, removeFolder, svgToCanvas, tidyFolder, uploadMedia } from "../report/media"
import { TEXT_MUTED, TEXT_PRIMARY, SURFACE_BASE, SURFACE_1, SURFACE_2, DS_BORDER, DS_BORDER_STRONG, DS_ERROR, ACCENT_SOLID, ACCENT_INK, ACCENT_SOFT, ACCENT_TEXT, SCRIM } from "../theme"

/* Match Report ("/report"): one picture built from blocks you place freely (headline, text, a pitch, key stats, the story, photos),
   in Night or Bright, told in your colour, signed with your seal. Saved to your account as you go; every save carries a revision,
   so two tabs can never quietly overwrite each other. "/report?open=ID" opens a saved one. */

type Row = { id: string; title: string; updated_at: string; data: unknown }
type AddKind = "title" | "text" | "pitch" | "stats" | "story" | "photo" | "series" | "timeline" | "idea" | "dial" | "chips" | "did"
const ADD: { id: AddKind; name: string; icon: ReactNode }[] = [
  { id: "title", name: "Headline", icon: <Heading1 size={18} /> }, { id: "text", name: "Text", icon: <Type size={18} /> },
  { id: "pitch", name: "Pitch", icon: <Square size={18} /> }, { id: "stats", name: "Key stats", icon: <BarChart3 size={18} /> },
  { id: "story", name: "Story", icon: <ListOrdered size={18} /> }, { id: "photo", name: "Photo", icon: <ImagePlus size={18} /> },
  { id: "series", name: "Series line", icon: <Hash size={18} /> }, { id: "timeline", name: "Timeline", icon: <Activity size={18} /> },
  { id: "idea", name: "The idea", icon: <Lightbulb size={18} /> }, { id: "dial", name: "Balance dial", icon: <Gauge size={18} /> },
  { id: "chips", name: "Shape chips", icon: <Plus size={18} /> }, { id: "did", name: "What it did", icon: <ArrowRight size={18} /> },
]
const TOOLS: { id: PitchTool; name: string; key: string; icon: ReactNode }[] = [
  { id: "select", name: "Select", key: "V", icon: <MousePointer2 size={18} /> }, { id: "player", name: "Player", key: "P", icon: <UserPlus size={18} /> },
  { id: "opp", name: "Opponent", key: "O", icon: <UserRound size={18} /> }, { id: "pass", name: "Pass", key: "A", icon: <MoveUpRight size={18} /> },
  { id: "run", name: "Run", key: "R", icon: <Spline size={18} /> }, { id: "pin", name: "Pin", key: "N", icon: <MapPin size={18} /> },
  { id: "zone", name: "Zone", key: "Z", icon: <Square size={18} /> }, { id: "ball", name: "Ball", key: "B", icon: <CircleIcon size={18} /> },
]
// the Add dock: words, then the pitch and pictures, then numbers
const ADD_GROUPS: AddKind[][] = [["title", "text", "story", "idea"], ["pitch", "photo"], ["stats", "series", "timeline", "dial"], ["chips", "did"]]
/** The player templates (Player Card, Top 5, Top 10, VS, Player Report): their Add menu leaves out the match blocks */
const PLAYER_TPL = ["card", "top", "vs", "player"]
const MATCH_ONLY: AddKind[] = ["chips", "did", "timeline", "dial"]

/** The blocks of the section being filled, outlined on the card. Measured from the drawn card itself, so it follows any layout. */
function SectionGlow({ section, name, report }: { section: string | null; name: string; report: Report }) {
  const box = useRef<HTMLDivElement>(null)
  const [r, setR] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  useEffect(() => {
    const wrap = box.current?.parentElement
    if (!section || !wrap) { setR(null); return }
    const measure = () => {
      const slots = new Set(SECTION_SLOTS[section] ?? []), ids = report.blocks.filter(b => b.slot && slots.has(b.slot)).map(b => b.id)
      const at = wrap.getBoundingClientRect(), rects = ids.map(id => wrap.querySelector(`[data-bid="${CSS.escape(id)}"]`)?.getBoundingClientRect()).filter((x): x is DOMRect => !!x && x.width > 0)
      if (!rects.length) { setR(null); return }
      const x0 = Math.min(...rects.map(q => q.left)), y0 = Math.min(...rects.map(q => q.top)), x1 = Math.max(...rects.map(q => q.right)), y1 = Math.max(...rects.map(q => q.bottom))
      setR({ x: x0 - at.left - 6, y: y0 - at.top - 6, w: x1 - x0 + 12, h: y1 - y0 + 12 })
    }
    const f = requestAnimationFrame(measure)
    window.addEventListener("resize", measure)
    return () => { cancelAnimationFrame(f); window.removeEventListener("resize", measure) }
  }, [section, report])
  return <div ref={box} aria-hidden="true">{r && <div className="rp-glow" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}><span>{name}</span></div>}</div>
}

const TOOL_KEYS: Record<string, PitchTool> = { v: "select", p: "player", o: "opp", a: "pass", r: "run", n: "pin", z: "zone", b: "ball" }
const EMPTY: Report = { v: 2, format: "1:1", mode: "night", paper: null, story: null, glow: false, seal: "br", blocks: [] }

/** Every block made bigger or smaller by s and moved by (ox, oy): used when the page changes size */
function scaleBlock(b: Block, s: number, ox: number, oy: number): Block {
  const x = ox + b.x * s, y = oy + b.y * s
  switch (b.kind) {
    case "text": return { ...b, x, y, w: b.w * s, size: b.size * s }
    case "pitch": return { ...b, x, y, w: b.w * s }
    case "stats": case "story": case "timeline": case "idea": case "dial": case "cards": case "lines": return { ...b, x, y, w: b.w * s, s: b.s * s }
    case "photo": return { ...b, x, y, w: b.w * s, h: b.h * s, ix: b.ix * s, iy: b.iy * s, iw: b.iw * s }
    case "series": return { ...b, x, y, w: b.w * s, size: b.size * s }
    case "spine": case "shape": return { ...b, x, y, w: b.w * s, h: b.h * s, ...(b.kind === "shape" ? { size: b.size * s } : {}) }
    case "arc": case "badge": return { ...b, x, y, w: b.w * s }
    case "frame": return { ...b, x, y, w: b.w * s, h: b.h * s }
    case "facts": case "verdict": case "pillars": case "archetype": case "fit": case "phases": case "watched": case "ranks": case "chips": case "sits": return { ...b, x, y, w: b.w * s, s: b.s * s }
  }
}
const withNewIds = (b: Block): Block => (b.kind === "pitch" ? { ...b, id: newId(), marks: b.marks.map(m => ({ ...m, id: newId() })) } : { ...b, id: newId() })

/** A report's headline, which names it until you give it a name: its biggest title text, first line */
const headlineOf = (r: Report) => {
  const f = r.fill
  if (f?.template === "card" || f?.template === "player") return f.p.name.trim()
  if (f?.template === "top") return f.title.trim()
  if (f?.template === "vs") return [f.a.name, f.b.name].map(x => x.trim()).filter(Boolean).join(" v ")
  const t = (r.blocks as any[]).filter(b => b.kind === "text" && b.style === "title").sort((a, b) => b.size - a.size)[0]
  return t ? String(t.text).split(String.fromCharCode(10))[0] : ""
}

/** Draws a picture only when it comes near the screen: the start page shows many report pictures, and a phone sees one or two */
function OnScreen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current?.parentElement // the wrapper has no box of its own (display: contents), so watch its frame
    if (!el || near) return
    if (typeof IntersectionObserver === "undefined") { setNear(true); return }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setNear(true); io.disconnect() } }, { rootMargin: "300px" })
    io.observe(el)
    return () => io.disconnect()
  }, [near])
  return <div ref={ref} style={{ display: "contents" }}>{near ? children : null}</div>
}

export default function ReportPage() {
  useEffect(() => { toolOpened("report") }, [])
  const navigate = useNavigate()
  const loc = useLocation()
  const params = new URLSearchParams(loc.search)
  const openId = params.get("open")
  const nw = params.get("new"), vw = params.get("view")
  const studioView: StudioView = nw === "match" ? "match" : nw === "player" ? "player" : nw === "own" ? "own" : vw === "library" ? "library" : vw === "bin" ? "bin" : "home"
  const [display, setDisplay] = useState("")
  const [scoreDefault, setScoreDefault] = useState<string | null>(null) // your score's name, once you've renamed it (report_board.scoreName)
  const [saved, setSaved] = useState<Saved[]>([]) // your pieces, for WATCHED, REPORTS, your last photo of a player
  const [hints, setHints] = useState<Hint[]>([])
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null)
  const [shotFor, setShotFor] = useState<number | null>(null) // Player Report: picking a Game Shot for slot 0 or 1
  const [shots, setShots] = useState<LibItem[] | null>(null)
  const otherRef = useRef<SVGSVGElement>(null) // the other page of a two-page piece, drawn out of sight for the export
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [phase, setPhase] = useState<"loading" | "start" | "ready" | "missing">("loading")
  const [rid] = useState(() => openId ?? newId())
  const [title, setTitle] = useState("") // the name you gave it ("" = none: it's named after its headline, or its day)
  const made = useRef<string | null>(null) // when it was started: an unnamed report with no headline is called after that day
  const titleRef = useRef(title); titleRef.current = title
  const [report, setReportState] = useState<Report>(EMPTY)
  const repRef = useRef<Report>(EMPTY)
  const [media, setMedia] = useState<Record<string, string>>({})
  const [uploads, setUploads] = useState<Record<string, "up" | "fail">>({})
  const blobs = useRef(new Map<string, Blob>())
  const [sel, setSelState] = useState<Sel>({ bid: null, mid: null })
  const [mode, setModeState] = useState<Mode>({ kind: "page" })
  const [tool, setTool] = useState<PitchTool>("select")
  const [zoom, setZoom] = useState(1)
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error" | "offline" | "conflict">("idle")
  const [toast, setToast] = useState("")
  const [list, setList] = useState<Row[] | null>(null)
  const [more, setMore] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [busy, setBusy] = useState("")
  const [brand, setBrand] = useState<Brand>(DEFAULT_BRAND)
  const [club, setClub] = useState("") // your club, from your profile: "Your team" in a new report
  const [handle, setHandle] = useState("")
  const [logo, setLogo] = useState<string | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const fileFor = useRef<string | null>(null) // the photo block a picked file goes into (null: a new photo)
  const clip = useRef<Block | null>(null), clipTag = useRef("")
  const catcher = useRef<HTMLTextAreaElement>(null) // Ctrl V lands here, so a paste arrives in every browser
  const [links, setLinks] = useState<Record<string, string>>({})
  const savedJson = useRef(""), rev = useRef<number | null>(null)
  const saving = useRef(false), again = useRef(false)
  const [, force] = useState(0)
  const [view, setView] = useState<"fill" | "design">("design") // a report with a form opens on Fill
  const [fillStep, setFillStep] = useState<string | null>(null) // the section being filled
  const [allOpen, setAllOpen] = useState(false) // every template and shape, from Start new
  const viewRef = useRef(view); viewRef.current = view
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.("(max-width: 700px)").matches)
  useEffect(() => { const mq = window.matchMedia?.("(max-width: 700px)"); if (!mq) return; const on = () => setPhone(mq.matches); mq.addEventListener?.("change", on); return () => mq.removeEventListener?.("change", on) }, [])
  const [nextIssue, setNextIssue] = useState<number | null>(null) // the number this report's series line would take at its first export
  const [lastGame, setLastGame] = useState<Report | null>(null) // your most recent Game Report, to start the next match from

  const setReport = (r: Report) => { repRef.current = r; setReportState(r) }
  // in Design, a block that grows pushes what's under it down, and a form's block you edit by hand stops following the form
  const apply = (fn: (r: Report) => Report) => {
    const before = repRef.current
    let next = fn(before)
    if (viewRef.current === "design" && next !== before) { next = reflow(next, before); if (next.fill) next = lockEdited(next, before) }
    setReport(next)
  }
  const say = (t: string) => setToast(t)
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3400); return () => clearTimeout(t) }, [toast])
  const setSel = (s: Sel) => setSelState(s)
  const setMode = (m: Mode) => { setModeState(m); if (m.kind === "pitch") { setTool("select"); setSelState({ bid: m.bid, mid: null }) } }

  /* ── open: who you are, your seal, and the report in the address (if any) ── */
  useEffect(() => {
    let off = false
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const u = session?.user
      if (!u) { navigate("/", { replace: true }); return }
      setUser({ id: u.id, email: u.email ?? "" })
      ;(supabase as any).from("profiles").select("handle, display_name, brand, favorite_club, report_templates, report_board").eq("id", u.id).maybeSingle().then(({ data }: { data: any }) => {
        if (off) return
        const raw: unknown[] = Array.isArray(data?.report_templates) ? data.report_templates : []
        setMine(raw.flatMap((t: any) => t && typeof t.id === "string" && t.data ? [{ id: t.id, name: String(t.name || "My template").slice(0, 40), at: String(t.at || ""), data: readReport(t.data, u.id) }] : []).slice(0, MAX_MINE))
        const h: string = (data as any)?.handle || ""
        setHandle(h && stripHandleSuffix(h, u.id, u.email) === h ? h : "")
        setBrand(readBrand((data as any)?.brand))
        setClub(String((data as any)?.favorite_club ?? "").trim().slice(0, 30))
        setDisplay(String((data as any)?.display_name ?? "").trim())
        const sn = (data as any)?.report_board?.scoreName
        setScoreDefault(typeof sn === "string" && sn.trim() ? sn.trim().slice(0, 20) : null)
        playerHints(String((data as any)?.favorite_club ?? "")).then(h => { if (!off) setHints(h) })
      })
      // your pieces (not the Bin's): what the player templates count, and where your last photos are
      supabase.from("reports").select("id, title, updated_at, data").eq("user_id", u.id).order("updated_at", { ascending: false }).limit(500).then(({ data }) => {
        if (off) return
        setSaved(((data as any[] | null) ?? []).map(x => ({ id: x.id, title: x.title, updated_at: x.updated_at, r: readReport(x.data, u.id) })).filter(x => !x.r.binnedAt))
      })
      peekIssue(u.id).then(n => { if (!off) setNextIssue(n) })
      if (!openId) {
        setPhase("start")
        // your last Game Report, if you have one: the next match can start from it
        supabase.from("reports").select("data").eq("user_id", u.id).order("updated_at", { ascending: false }).limit(30).then(({ data }) => {
          if (off) return
          const g = ((data as any[] | null) ?? []).map(x => readReport(x.data, u.id)).find(x => x.fill?.template === "game" && !x.binnedAt)
          if (g) setLastGame(g)
        })
        return
      }
      const { data, error } = await supabase.from("reports").select("id, title, data, rev, created_at").eq("id", openId).eq("user_id", u.id).maybeSingle()
      if (off) return
      if (error || !data) { setPhase("missing"); return }
      const r = readReport((data as any).data, u.id), saved: string = (data as any).title || ""
      made.current = (data as any).created_at ?? null
      // a name the app made (from the headline or the day) stays automatic; only a name you typed is kept as yours
      const t = isAutoName(saved) || saved === pieceName("Report", "", headlineOf(r), made.current) ? "" : saved
      setTitle(t); titleRef.current = t; setReport(r); rev.current = (data as any).rev ?? 1
      if (r.fill) setView("fill")
      savedJson.current = payload(t, r); setStatus("saved"); setPhase("ready")
      const paths = mediaOf(r)
      for (const pth of paths) downloadMedia(pth).then(d => { if (!off) setMedia(x => ({ ...x, [pth]: d ?? "" })) })
      tidyFolder(u.id, rid, paths) // photos removed in an earlier visit leave no files behind
    })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    let off = false
    setLogo(null)
    if (brand.logo) logoToDataUrl(brand.logo).then(d => { if (!off) setLogo(d) })
    return () => { off = true }
  }, [brand.logo])
  const start = (id: TemplateId | "next") => {
    startWith(id === "next" && lastGame ? nextGameFrom(lastGame, handle) : makeTemplate(id === "next" ? "game" : id, handle), id)
  }
  // a template isn't saved until you change something: leave without editing and nothing new appears in My reports
  function startWith(tpl: Report, id: string) {
    setAllOpen(false); setNotesOpen(false)
    setView(tpl.fill ? "fill" : "design")
    made.current = new Date().toISOString(); setTitle(""); titleRef.current = ""
    savedJson.current = payload("", { ...tpl, tpl: tpl.tpl ?? id }); setStatus("idle")
    setReport({ ...tpl, tpl: tpl.tpl ?? id }); setPhase("ready"); setSel({ bid: null, mid: null })
    ;(window as any).posthog?.capture("report_started", { template: id })
  }
  const [notesOpen, setNotesOpen] = useState(false)
  const [known, setKnown] = useState<string[]>([])
  const [mine, setMine] = useState<MyTemplate[]>([])
  const mineRef = useRef(mine); mineRef.current = mine
  const [sideOpen, setSideOpen] = useState(() => { try { return localStorage.getItem("ps-report-side-open") !== "0" } catch { return true } })
  useEffect(() => { try { localStorage.setItem("ps-report-side-open", sideOpen ? "1" : "0") } catch { /* fine */ } }, [sideOpen])
  /** your templates are kept on your profile, newest first */
  const storeMine = async (next: MyTemplate[], before: MyTemplate[], done: string) => {
    if (!user) return
    setMine(next)
    const { error } = await (supabase as any).from("profiles").update({ report_templates: next }).eq("id", user.id)
    if (error) { reportError(error, "report_templates"); setMine(before); say("That didn't save. Try again."); return }
    say(done)
  }
  const saveAsTemplate = () => {
    const head = headlineOf(repRef.current), prompt = !head || /^your headline$/i.test(head.trim())
    const name = (titleRef.current.trim() || (prompt ? `My template ${mineRef.current.length + 1}` : head)).slice(0, 40)
    const before = mineRef.current
    storeMine([{ id: newId(), name, at: new Date().toISOString(), data: asTemplate(repRef.current) }, ...before].slice(0, MAX_MINE), before, `Saved as “${name}”. It's in Start new.`)
    ;(window as any).posthog?.capture("report_template_saved", { blocks: repRef.current.blocks.length })
  }
  const dropMine = (t: MyTemplate) => { const before = mineRef.current; storeMine(before.filter(x => x.id !== t.id), before, `Removed “${t.name}” from your templates.`) }

  /* ── saving: a moment after every change. A photo is saved once its file has arrived. ── */
  function payload(t: string, r: Report) {
    const up = uploadsRef.current
    return JSON.stringify({ title: pieceName("Report", t, headlineOf(r), made.current), data: { ...r, blocks: r.blocks.filter(b => !(b.kind === "photo" && b.src && up[b.src])) } })
  }
  const uploadsRef = useRef(uploads); uploadsRef.current = uploads
  const save = async (): Promise<void> => {
    if (!user) return
    if (saving.current) { again.current = true; return }
    const json = payload(titleRef.current, repRef.current)
    if (json === savedJson.current) { setStatus(Object.values(uploadsRef.current).includes("fail") ? "error" : "saved"); return }
    saving.current = true; setStatus("saving")
    const p = JSON.parse(json)
    let newRev: number | null = null, failed = false
    try {
      if (rev.current === null) {
        const { data, error } = await (supabase as any).from("reports").insert({ id: rid, user_id: user.id, title: p.title, data: p.data }).select("rev").single()
        if (error && (error as any).code === "23505") {
          // it was made already (an answer lost on the way back): carry on from the saved revision
          const cur = await supabase.from("reports").select("rev").eq("id", rid).maybeSingle()
          if (cur.data) { rev.current = (cur.data as any).rev; saving.current = false; return save() }
        }
        if (error && String((error as any).message).includes("report limit")) say("You have 500 reports. Delete a few in My reports to save this one.")
        if (error) failed = true; else newRev = (data as any)?.rev ?? 1
      } else {
        const { data, error } = await (supabase as any).from("reports").update({ title: p.title, data: p.data }).eq("id", rid).eq("rev", rev.current).select("rev")
        if (error) failed = true
        else if (!data || !(data as any[]).length) { saving.current = false; setStatus("conflict"); return } // changed somewhere else since
        else newRev = (data as any[])[0].rev
      }
    } catch { failed = true }
    saving.current = false
    if (failed || newRev === null) { setStatus(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "error"); return }
    rev.current = newRev; savedJson.current = json
    if (!window.location.search.includes(rid)) window.history.replaceState(null, "", `/report?open=${rid}`)
    if (again.current) { again.current = false; return save() }
    setStatus(payload(titleRef.current, repRef.current) === json ? (Object.values(uploadsRef.current).includes("fail") ? "error" : "saved") : "saving")
  }
  useEffect(() => {
    if (phase !== "ready" || !user || status === "conflict") return
    if (payload(title, report) === savedJson.current) return
    setStatus("saving")
    const t = setTimeout(save, 900)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, report, phase, user, uploads])
  useEffect(() => {
    const back = () => { if (status === "offline" || status === "error") save() }
    window.addEventListener("online", back)
    return () => window.removeEventListener("online", back)
  })
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (status === "saving" || status === "conflict" || Object.keys(uploads).length) { e.preventDefault(); e.returnValue = "" } }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [status, uploads])
  const keepMine = async () => {
    const { data } = await supabase.from("reports").select("rev").eq("id", rid).maybeSingle()
    rev.current = data ? (data as any).rev : null // gone elsewhere: it is made again
    savedJson.current = ""; setStatus("saving"); save()
  }

  /* ── undo and redo ── */
  const past = useRef<string[]>([]), future = useRef<string[]>([]), pending = useRef<string | null>(null)
  const snap = () => JSON.stringify(repRef.current)
  const begin = () => { if (pending.current === null) pending.current = snap() }
  const end = () => {
    const p = pending.current
    pending.current = null
    if (p !== null && p !== snap()) { past.current.push(p); if (past.current.length > 200) past.current.shift(); future.current = []; force(n => n + 1) }
  }
  const undo = () => { end(); const prev = past.current.pop(); if (prev === undefined) return; future.current.push(snap()); setReport(JSON.parse(prev)); force(n => n + 1) }
  const redo = () => { end(); const next = future.current.pop(); if (next === undefined) return; past.current.push(snap()); setReport(JSON.parse(next)); force(n => n + 1) }
  const change = (fn: (r: Report) => Report) => { begin(); apply(fn); end() }

  /* ── the selection ── */
  const [W, H] = SIZES[report.format]
  const block = sel.bid ? report.blocks.find(b => b.id === sel.bid) ?? null : null
  const pitch = mode.kind === "pitch" ? (report.blocks.find(b => b.id === mode.bid && b.kind === "pitch") as PitchBlock | undefined) ?? null : null
  const mark = pitch && sel.mid ? pitch.marks.find(m => m.id === sel.mid) ?? null : null
  useEffect(() => { if (mode.kind !== "page" && !report.blocks.some(b => b.id === mode.bid)) setModeState({ kind: "page" }) }, [report, mode])
  const setBlock = (patch: Partial<Block>, live?: boolean) => {
    if (!block) return
    if (!live) begin()
    apply(r => ({ ...r, blocks: r.blocks.map(b => (b.id === block.id ? ({ ...b, ...patch } as Block) : b)) }))
    if (!live) end()
  }
  const setMark = (patch: Partial<Mark>, live?: boolean) => {
    if (!pitch || !mark) return
    if (!live) begin()
    apply(r => ({ ...r, blocks: r.blocks.map(b => (b.id === pitch.id && b.kind === "pitch" ? { ...b, marks: b.marks.map(m => (m.id === mark.id ? ({ ...m, ...patch } as Mark) : m)) } : b)) }))
    if (!live) end()
  }
  const [focusReq, setFocusReq] = useState<"text" | "name" | null>(null)
  useEffect(() => {
    if (!focusReq) return
    const el = focusReq === "name" ? nameRef.current : textRef.current
    el?.focus(); el?.select()
    setFocusReq(null)
  }, [focusReq])
  const lastPart = useRef("") // the part of a card last pressed in Design
  const onEditText = (bid: string, mid?: string) => {
    // a card's part, double-clicked in Design: its field in Fill
    const b = repRef.current.blocks.find(x => x.id === bid)
    if (!mid && b?.slot && repRef.current.fill && PLAYER_TPL.includes(repRef.current.fill.template)) {
      const id = fieldFor(b.slot, lastPart.current || "name")
      if (id) { setView("fill"); setModeState({ kind: "page" }); setSel({ bid: null, mid: null }); setFocus({ id, n: Date.now() }); return }
    }
    setSel({ bid, mid: mid ?? null }); setFocusReq(mid ? "name" : "text")
  }

  /* ── adding blocks ── */
  const addBlock = (b: Block, focus = false) => {
    if (repRef.current.blocks.length >= MAX_BLOCKS) { say(`A report holds ${MAX_BLOCKS} blocks.`); return }
    change(r => ({ ...r, blocks: [...r.blocks, b] }))
    setModeState({ kind: "page" }); setSel({ bid: b.id, mid: null })
    if (focus) setFocusReq("text")
  }
  /** a board, freeze-frame or note from your Library, placed where it was dropped (or in the middle) */
  const addItem = async (it: LibItem, at: Pt = [W / 2, H / 2]) => {
    if (it.type === "board") { addBlock(boardPitch(it.row, at, W)); return }
    if (it.type === "note") {
      const k = W / 1600, w = Math.min(W - 160 * k, 760 * k), first = it.text.split(String.fromCharCode(10))[0].trim()
      const words = it.text && first !== it.name ? `${it.name}${String.fromCharCode(10)}${it.text}` : it.text || it.name
      addBlock({ id: newId(), kind: "text", x: Math.max(0, Math.min(W - w, at[0] - w / 2)), y: Math.max(0, at[1] - 40 * k), w, rot: 0, text: words.slice(0, 600), style: "text", size: 30 * k, align: "left", color: "ink", plate: null })
      return
    }
    say("Bringing in the freeze-frame…")
    const f = await shotFile(it)
    if (!f) { say("That freeze-frame didn't load. Try again."); return }
    const slot = repRef.current.blocks.find(b => b.kind === "photo" && !b.src && at[0] >= b.x && at[0] <= b.x + (b as PhotoBlock).w && at[1] >= b.y && at[1] <= b.y + (b as PhotoBlock).h)
    addPhotos([f], at, slot?.id ?? null)
  }
  /** A new block of a kind. On a stacking page it's as wide as the words column (a pitch and the dial a little narrower, centred). */
  const blockFor = (kind: AddKind): Block | null => {
    const k = W / 1600, m = 80 * k, cw = W - 2 * m
    const b = makeBlock(kind)
    if (!b || !repRef.current.stack) return b
    if (b.kind === "pitch") { const w = Math.min(cw, 1100 * k); return { ...b, x: (W - w) / 2, w } }
    if (b.kind === "dial") { const w = Math.min(cw, 700 * k); return { ...b, x: (W - w) / 2, w } }
    return "w" in b ? ({ ...b, x: m, w: cw } as Block) : b
  }
  const FOCUS_ON: AddKind[] = ["title", "text", "story"]
  /** Add a block: dropped at a point, or (clicked) after the last block on a stacking page and in the middle on a free one */
  const addKind = (kind: AddKind, at?: Pt) => {
    if (kind === "photo") { fileFor.current = null; fileRef.current?.click(); return }
    const b = blockFor(kind)
    if (!b) return
    const r = repRef.current
    if (r.blocks.length >= MAX_BLOCKS) { say(`A report holds ${MAX_BLOCKS} blocks.`); return }
    if (!r.stack) {
      const B = blockBox(b)
      addBlock(at ? moveBlock(b, at[0] - (B.x + B.w / 2), at[1] - (B.y + B.h / 2)) : b, FOCUS_ON.includes(kind))
      return
    }
    // stacking: the block takes the spot nearest where it was dropped, and everything under it in its column moves down to make room
    const spot = stackPlace(r, b, at ? at[1] : null), nb = moveBlock(b, 0, spot.y - blockBox(b).y)
    change(x => ({ ...x, blocks: [...x.blocks.map(o => (spot.push && spot.col(o) && stackBox(o).y >= spot.top - 1 ? moveBlock(o, 0, spot.push) : o)), nb] }))
    setModeState({ kind: "page" }); setSel({ bid: nb.id, mid: null })
    if (FOCUS_ON.includes(kind)) setFocusReq("text")
    const low = Math.max(...repRef.current.blocks.map(o => { const q = blockBox(o); return q.y + q.h }))
    if (low > H - 60 * (W / 1600)) say("The page is full: the last block runs off the bottom. Make something smaller, remove a block, or pick a taller shape.")
  }
  /** Where a block dragged in from Add would land, while it's dragged (a stacking page only) */
  const landingFor = (kind: string, at: Pt) => {
    if (!repRef.current.stack) return null
    const b = blockFor(kind as AddKind)
    if (!b) return null
    const B = blockBox(b), { line } = stackPlace(repRef.current, b, at[1])
    return { y: line, x1: B.x, x2: B.x + B.w }
  }
  const add = (kind: AddKind) => addKind(kind)
  /** The block itself, where a free page puts it */
  const makeBlock = (kind: AddKind): Block | null => {
    const k = W / 1600
    if (kind === "photo") return null
    if (kind === "title") return { id: newId(), kind: "text", x: W * 0.1, y: H * 0.42, w: W * 0.8, rot: 0, text: "YOUR HEADLINE", style: "title", size: 110 * k, align: "center", color: report.mode === "bright" ? "story" : "ink", plate: null }
    if (kind === "text") return { id: newId(), kind: "text", x: W * 0.25, y: H * 0.46, w: W * 0.5, rot: 0, text: "Write what happened.", style: "text", size: 24 * k, align: "left", color: "ink", plate: null }
    if (kind === "stats") return { id: newId(), kind: "stats", x: W * 0.15, y: H * 0.42, w: W * 0.7, s: k, type: "team", player: "", num: "", rows: [{ value: "", label: "Possession" }, { value: "", label: "xG" }, { value: "", label: "Shots" }] }
    if (kind === "story") return { id: newId(), kind: "story", x: W * 0.3, y: H * 0.36, w: 420 * k, s: k, title: "The story", points: ["Your first point.", "Your second point."] }
    if (kind === "series") return { id: newId(), kind: "series", x: W * 0.07, y: H * 0.05, w: W * 0.86, size: 21 * k, color: report.palette ? "b" : "muted", text: `${handle ? "@" + handle : "@HANDLE"} · SERIES · Nº {n}` }
    if (kind === "timeline") return { id: newId(), kind: "timeline", x: W * 0.07, y: H * 0.4, w: W * 0.86, s: k, events: [{ min: 7, label: "Your moment", kind: "goal" }] }
    if (kind === "idea") return { id: newId(), kind: "idea", x: W * 0.55, y: H * 0.25, w: 620 * k, s: 0.85 * k, title: "The idea", sections: [{ heading: "On-ball structure", body: "How you had the ball." }, { heading: "Off-ball structure", body: "How you won it back." }], situations: [{ tag: "Moment · 7'", text: "What happened.", pin: true }], pod: "", podLine: "" }
    if (kind === "chips") return { id: newId(), kind: "chips", x: W * 0.07, y: H * 0.45, w: W * 0.86, s: 1.4 * k, items: ["3 first line", "1 pivot", "6 high"], arrows: false }
    if (kind === "did") return { id: newId(), kind: "chips", x: W * 0.07, y: H * 0.5, w: W * 0.86, s: 1.4 * k, items: ["Szoboszlai drops", "extra man in the first line", "full-backs stretch", "inside players receive"], arrows: true }
    if (kind === "dial") return { id: newId(), kind: "dial", x: W * 0.55, y: H * 0.6, w: 620 * k, s: 0.9 * k, value: 2, left: "CHAOS", right: "CONTROL", line: "" }
    const w = Math.min(W * 0.62, H * 0.62 * (68 / 52.5))
    return { id: newId(), kind: "pitch", x: (W - w) / 2, y: (H - w * (52.5 / 68)) / 2, w, view: "half", dir: "up", look: "flat", teams: DEFAULT_TEAMS(), marks: [], crest: true, ms: 1, legend: false }
  }

  /* ── photos: picked, pasted or dropped; into an empty slot, or as a new photo ── */
  const upload = async (path: string) => {
    const blob = blobs.current.get(path)
    if (!blob) return
    setUploads(x => ({ ...x, [path]: "up" }))
    try {
      await uploadMedia(path, blob)
      blobs.current.delete(path)
      setUploads(x => { const n = { ...x }; delete n[path]; return n })
    } catch { setUploads(x => ({ ...x, [path]: "fail" })); setStatus("error") }
  }
  const addPhotos = async (files: File[], at?: Pt, into?: string | null) => {
    if (!user) return
    const imgs = files.filter(f => f.type.startsWith("image/")).slice(0, 6)
    if (!imgs.length) { say("That isn't a picture. Use a PNG, JPG or WebP."); return }
    for (const f of imgs) {
      let prep
      try { prep = await preparePhoto(f) } catch (e) { say((e as Error).message === "too big" ? "That picture is over 25 MB." : "That picture couldn't be opened. Try a PNG or JPG."); continue }
      const path = `${user.id}/${rid}/${newId()}.${prep.ext}`
      blobs.current.set(path, prep.blob)
      setMedia(x => ({ ...x, [path]: prep.data }))
      setUploads(x => ({ ...x, [path]: "up" }))
      const slot = into ? (repRef.current.blocks.find(b => b.id === into && b.kind === "photo") as PhotoBlock | undefined) : undefined
      if (slot) {
        // the slot is only a place to start: the picture keeps all of itself, in its own proportions, as large as fits there. A cut-out stands on the bottom of the slot, a photo sits in the middle. Nothing is cropped; size it however you like after.
        const f = Math.min(slot.w / prep.w, slot.h / prep.h), w = prep.w * f, h = prep.h * f
        const next: PhotoBlock = { ...slot, src: path, nw: prep.w, nh: prep.h, x: slot.x + (slot.w - w) / 2, y: prep.ext === "png" ? slot.y + slot.h - h : slot.y + (slot.h - h) / 2, w, h, ix: 0, iy: 0, iw: w }
        change(r => ({ ...r, blocks: r.blocks.map(b => (b.id === slot.id ? next : b)) }))
        setSel({ bid: slot.id, mid: null })
        into = null // a second picture becomes its own photo
      } else {
        const w = Math.min(W * 0.4, (H * 0.5 * prep.w) / prep.h), h = w * (prep.h / prep.w)
        const cx = at ? at[0] : W / 2, cy = at ? at[1] : H / 2
        addBlock({ id: newId(), kind: "photo", x: Math.min(W - w, Math.max(0, cx - w / 2)), y: Math.min(H - h, Math.max(0, cy - h / 2)), w, h, rot: 0, src: path, nw: prep.w, nh: prep.h, ix: 0, iy: 0, iw: w,
          shape: "rect", edge: "hard", border: "none", shadow: false, flip: false })
      }
      ;(window as any).posthog?.capture("report_photo_added", { cutout: prep.ext === "png" })
      upload(path)
    }
  }
  const retry = () => { for (const [pth, st] of Object.entries(uploads)) if (st === "fail") upload(pth); save() }

  /* ── arranging ── */
  const act = (what: string, arg?: string) => {
    const b = block
    if (what === "done") { setModeState({ kind: "page" }); return }
    if (what === "pitch" && b?.kind === "pitch") { setMode({ kind: "pitch", bid: b.id }); return }
    if (what === "crop" && b?.kind === "photo" && b.src) { setModeState({ kind: "crop", bid: b.id }); return }
    if (what === "photo" && b) { fileFor.current = b.id; fileRef.current?.click(); return }
    if (what === "delmark" && pitch && mark) { change(r => ({ ...r, blocks: r.blocks.map(x => (x.id === pitch.id && x.kind === "pitch" ? { ...x, marks: x.marks.filter(m => m.id !== mark.id) } : x)) })); setSel({ bid: pitch.id, mid: null }); return }
    if (!b) return
    if (what === "dup") { const c = moveBlock(withNewIds(b), 40 * (W / 1600), 40 * (W / 1600)); addBlock(c); return }
    if (what === "del") { change(r => ({ ...r, blocks: r.blocks.filter(x => x.id !== b.id) })); setSel({ bid: null, mid: null }); setModeState({ kind: "page" }); return }
    if (what === "front" || what === "back") { change(r => { const rest = r.blocks.filter(x => x.id !== b.id); return { ...r, blocks: what === "front" ? [...rest, b] : [b, ...rest] } }); return }
    const B = blockBox(b)
    if (what === "centre") { setBlock({ x: b.x + (W - B.w) / 2 - B.x }); return }
    if (what === "middle") { setBlock({ y: b.y + (H - B.h) / 2 - B.y }); return }
    if (what === "fitphoto" && b.kind === "photo") { const h = b.w * (b.nh / b.nw); setBlock({ h, iw: b.w, ix: 0, iy: 0, y: b.y + (b.h - h) / 2 }); return }
    if (b.kind === "pitch" && (what === "view" || what === "look" || what === "dir")) {
      // the pitch turns or changes view where it stands, and its marks keep their place on the pitch
      const before = pitchBox(b), c: Pt = [b.x + before.w / 2, b.y + before.h / 2]
      let n: PitchBlock = { ...b }, back = false
      if (what === "view" && arg !== b.view) {
        const f = arg === "half" ? 2 : 0.5
        const mv = (q: Pt): Pt => [q[0], q[1] * f]
        n = { ...n, view: arg as PitchBlock["view"], marks: b.marks.map(m => (m.kind === "pass" ? { ...m, a: mv(m.a), b: mv(m.b), c: m.c ? mv(m.c) : null } : m.kind === "zone" ? { ...m, p: mv(m.p), r: [m.r[0], m.r[1] * f] } : { ...m, p: mv(m.p) })) }
        // back to half: exactly the half pitch it was before it opened (size and way round), on the same spot
        if (arg === "half" && b.half) { n = { ...n, w: b.w * b.half.k, dir: b.half.dir }; delete n.half; back = true }
        if (arg === "half") delete n.half
      }
      if (what === "dir") n = { ...n, dir: arg as PitchBlock["dir"] }
      if (what === "look") n = { ...n, look: arg as PitchBlock["look"], w: arg === b.look || (arg !== "stadium" && b.look !== "stadium") ? b.w : arg === "stadium" ? b.w * 1.6 : b.w / 1.6 }
      // opening a half pitch to the full field (or back): it lies whichever way keeps it biggest in the space it had,
      // so a full field in a template's half-pitch spot comes out sideways at the same width instead of shrinking to half
      if (what === "view" && arg !== b.view && n.look !== "stadium" && !back) {
        const fit = (d: PitchBlock["dir"]) => { const one = pitchBox({ ...n, dir: d, w: 1 }); return Math.min(before.w / one.w, before.h / one.h) }
        const other: PitchBlock["dir"] = n.dir === "up" ? "right" : "up"
        if (fit(other) > fit(n.dir) * 1.1) n = { ...n, dir: other }
      }
      // a flat pitch that changes shape fits inside the space the old one had, so nothing else on the page moves
      if (n.look !== "stadium" && b.look !== "stadium" && what !== "look" && !back) { const one = pitchBox({ ...n, w: 1 }); n = { ...n, w: Math.min(before.w / one.w, before.h / one.h) } }
      if (what === "view" && arg === "full" && b.view !== "full") n = { ...n, half: { k: b.w / n.w, dir: b.dir } }
      const after = pitchBox(n)
      n = { ...n, x: c[0] - after.w / 2, y: c[1] - after.h / 2 }
      change(r => ({ ...r, blocks: r.blocks.map(x => (x.id === b.id ? n : x)) }))
    }
  }
  /* ── teams on the pitch that is selected (or being edited): formation, kit, names ── */
  const tp = pitch ?? (block?.kind === "pitch" ? block : null)
  const patchPitch = (fn: (b: PitchBlock) => PitchBlock, live = false) => {
    if (!tp) return
    const run = (r: Report): Report => ({ ...r, blocks: r.blocks.map(x => (x.id === tp.id && x.kind === "pitch" ? fn(x) : x)) })
    if (live) apply(run); else change(run)
  }
  const setTeam = (i: 0 | 1, patch: Partial<Team>, live = false) => patchPitch(x => ({ ...x, teams: (i === 0 ? [{ ...x.teams[0], ...patch }, x.teams[1]] : [x.teams[0], { ...x.teams[1], ...patch }]) as [Team, Team] }), live)
  const placeTeam = (i: 0 | 1, formation: string, shape?: Shape) => {
    if (!tp) return
    const sh = shape ?? tp.teams[i].shape
    const T = tp.teams[i], prev = T.formation && formationOf(T.formation) ? { name: T.formation, shape: T.shape } : null
    const marks = placeFormation(tp.marks, i, formation, sh, tp.view, prev)
    if (marks.length > MAX_MARKS) { say("This pitch is full."); return }
    patchPitch(x => ({ ...x, marks, teams: (i === 0 ? [{ ...x.teams[0], formation, shape: sh }, x.teams[1]] : [x.teams[0], { ...x.teams[1], formation, shape: sh }]) as [Team, Team] }))
  }
  /** Who has the ball: both teams that have a formation move into their shape for that moment */
  const setMoment = (m: "base" | "me" | "them") => {
    if (!tp) return
    const shapes: [Shape, Shape] = m === "me" ? ["in", "out"] : m === "them" ? ["out", "in"] : ["base", "base"]
    let marks = tp.marks
    for (const i of [0, 1] as const) {
      const T = tp.teams[i]
      if (T.formation && formationOf(T.formation)) marks = placeFormation(marks, i, T.formation, shapes[i], tp.view, { name: T.formation, shape: T.shape })
    }
    patchPitch(x => ({ ...x, marks, teams: x.teams.map((t, i) => (t.formation && formationOf(t.formation) ? { ...t, shape: shapes[i] } : t)) as [Team, Team] }))
  }
  const countTeam = (i: 0 | 1) => (tp ? tp.marks.filter(m => m.kind === "player" && m.team === i).length : 0)
  const teamNames = (i: 0 | 1) => (tp ? lineupText(tp.marks, i, tp.teams[i].formation, tp.teams[i].shape, tp.view) : "")
  const teamRoster = (i: 0 | 1) => (tp ? lineupOf(tp.marks, i, tp.teams[i].formation, tp.teams[i].shape, tp.view).map(({ m, pos, num }) => ({ name: m ? m.name : pos, num: m ? m.num : num })) : [])
  const teamLineup = (i: 0 | 1, entries: { name: string; num?: string }[], squad?: Squad) => {
    if (!tp || !entries.length) return
    const T = tp.teams[i]
    patchPitch(x => ({
      ...x, marks: applyLineup(x.marks, i, entries, T.formation, T.shape, x.view),
      teams: (squad ? x.teams.map((t, j) => (j === i ? { ...t, name: squad.teamName || t.name, color: squad.kit.c1, pat: squad.kit.pat, c2: squad.kit.c2, num: squad.kit.num } : t)) : x.teams) as [Team, Team],
    }))
  }
  const reformat = (f: Report["format"]) => { if (PLAYER_TPL.includes(repRef.current.fill?.template ?? "") && f !== repRef.current.format) { say("The player templates stay 4:5, so every card keeps its shape."); return }
    if (f === report.format) return
    const [W1, H1] = SIZES[report.format], [W2, H2] = SIZES[f], s = Math.min(W2 / W1, H2 / H1), ox = (W2 - W1 * s) / 2, oy = (H2 - H1 * s) / 2
    change(r => ({ ...r, format: f, blocks: r.blocks.map(b => scaleBlock(b, s, ox, oy)) }))
  }

  /* ── keys, copy and paste ── */
  useEffect(() => {
    const typing = (t: EventTarget | null) => { const e = t as HTMLElement | null; return !!e && e !== catcher.current && (e.tagName === "INPUT" || e.tagName === "TEXTAREA" || e.tagName === "SELECT" || e.isContentEditable) }
    const copy = (b: Block) => {
      clip.current = JSON.parse(JSON.stringify(b)); clipTag.current = `PitchStudio block ${newId()}`
      navigator.clipboard?.writeText(clipTag.current).catch(() => {}) // so a later copy from elsewhere wins the next paste
    }
    const down = (e: KeyboardEvent) => {
      if (typing(e.target)) { if (e.key === "Escape" || (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT")) (e.target as HTMLElement).blur(); return }
      if (listOpen) { if (e.key === "Escape") setListOpen(false); return }
      if (phase !== "ready") return
      const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase()
      if (mod && key === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
      if (mod && key === "y") { e.preventDefault(); redo(); return }
      if (mod && key === "d") { e.preventDefault(); if (mode.kind === "pitch" && mark && pitch) { const c: Mark = mark.kind === "pass" ? { ...mark, id: newId(), a: [mark.a[0] + 0.03, mark.a[1] + 0.03], b: [mark.b[0] + 0.03, mark.b[1] + 0.03], c: mark.c ? [mark.c[0] + 0.03, mark.c[1] + 0.03] : null } : { ...mark, id: newId(), p: [mark.p[0] + 0.03, mark.p[1] + 0.03] } as Mark; change(r => ({ ...r, blocks: r.blocks.map(b => (b.id === pitch.id && b.kind === "pitch" ? { ...b, marks: [...b.marks, c] } : b)) })); setSel({ bid: pitch.id, mid: c.id }) } else act("dup"); return }
      if (mod && key === "c" && block && mode.kind === "page") { copy(block); say("Copied. Ctrl V pastes it."); return }
      if (mod && key === "x" && block && mode.kind === "page") { e.preventDefault(); copy(block); act("del"); return }
      if (mod && key === "v") { const c = catcher.current; if (c) { c.value = ""; c.focus({ preventScroll: true }); setTimeout(() => { if (document.activeElement === c) c.blur() }, 120) } return }
      if (mod && key === "a") { e.preventDefault(); return }
      if (mod || e.altKey) return
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); if (mode.kind === "pitch") { if (mark) act("delmark") } else if (block) act("del"); return }
      if (e.key === "Escape") {
        if (exportOpen) setExportOpen(false)
        else if (mode.kind === "pitch" && sel.mid) setSel({ bid: sel.bid, mid: null })
        else if (mode.kind !== "page") setModeState({ kind: "page" })
        else setSel({ bid: null, mid: null })
        return
      }
      if (e.key === "Enter" && block && mode.kind === "page") { e.preventDefault(); if (block.kind === "pitch") act("pitch"); else if (block.kind === "photo") act(block.src ? "crop" : "photo"); else onEditText(block.id); return }
      if (e.key.startsWith("Arrow")) {
        const st = (e.shiftKey ? 20 : 2) * (W / 1600)
        const [dx, dy] = e.key === "ArrowLeft" ? [-st, 0] : e.key === "ArrowRight" ? [st, 0] : e.key === "ArrowUp" ? [0, -st] : [0, st]
        if (mode.kind === "pitch" && pitch && mark) {
          e.preventDefault(); begin()
          const pr = projector(pitch), mv = (q: Pt): Pt => { const s = pr.fwd(q[0], q[1]); return pr.inv(s[0] + dx, s[1] + dy) }
          apply(r => ({ ...r, blocks: r.blocks.map(b => (b.id === pitch.id && b.kind === "pitch" ? { ...b, marks: b.marks.map(m => (m.id !== mark.id ? m : m.kind === "pass" ? { ...m, a: mv(m.a), b: mv(m.b), c: m.c ? mv(m.c) : null } : { ...m, p: mv(m.p) })) } : b)) }))
          return
        }
        if (block && mode.kind === "page") { e.preventDefault(); begin(); apply(r => ({ ...r, blocks: r.blocks.map(b => (b.id === block.id ? moveBlock(b, dx, dy) : b)) })) }
        return
      }
      if (e.key === "+" || e.key === "=") { setZoom(z => Math.min(4, z * 1.2)); return }
      if (e.key === "-" || e.key === "_") { setZoom(z => Math.max(0.5, z / 1.2)); return }
      if (e.key === "0") { setZoom(1); return }
      if (mode.kind === "pitch" && TOOL_KEYS[key]) { setTool(TOOL_KEYS[key]); return }
    }
    const up = (e: KeyboardEvent) => { if (e.key.startsWith("Arrow")) end() }
    const paste = (e: ClipboardEvent) => {
      if (e.target === catcher.current) { e.preventDefault(); catcher.current?.blur() }
      if (typing(e.target) || phase !== "ready") return
      const files = [...(e.clipboardData?.files ?? [])].filter(f => f.type.startsWith("image/"))
      if (files.length) {
        // into the selected empty slot; with nothing else chosen, into the first empty slot; otherwise a new photo
        e.preventDefault()
        const empty = repRef.current.blocks.find(b => b.kind === "photo" && !b.src)
        addPhotos(files, undefined, block?.kind === "photo" ? (block.src ? null : block.id) : empty?.id ?? null)
        return
      }
      const text = (e.clipboardData?.getData("text/plain") ?? "").trim()
      if (clip.current && (!text || text === clipTag.current)) { e.preventDefault(); const c = moveBlock(withNewIds(clip.current), 40 * (W / 1600), 40 * (W / 1600)); clip.current = c; addBlock(c); return }
      if (text && mode.kind === "page") {
        // pasted words become a text block: a short line a headline, anything longer body text
        e.preventDefault()
        const k = W / 1600, short = text.length <= 42 && !text.includes(String.fromCharCode(10))
        addBlock(short ? { id: newId(), kind: "text", x: W * 0.1, y: H * 0.42, w: W * 0.8, rot: 0, text: text.toUpperCase(), style: "title", size: 104 * k, align: "center", color: "ink", plate: null }
          : { id: newId(), kind: "text", x: W * 0.25, y: H * 0.4, w: W * 0.5, rot: 0, text: text.slice(0, 600), style: "text", size: 24 * k, align: "left", color: "ink", plate: null })
      }
    }
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("paste", paste)
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("paste", paste) }
  })
  useEffect(() => {
    if (!exportOpen) return
    const away = (e: PointerEvent) => { if (!(e.target as HTMLElement)?.closest?.("[data-export]")) setExportOpen(false) }
    window.addEventListener("pointerdown", away)
    return () => window.removeEventListener("pointerdown", away)
  }, [exportOpen])

  /* ── export: the page at full size, with your seal ── */
  const fileBase = (title.trim() || headlineOf(report) || "Report").normalize("NFD").replace(/[\u0300-\u036f]/g, "").split("").filter(ch => /[A-Za-z0-9 _.()-]/.test(ch)).join("").trim().slice(0, 60) || "Report"
  const doExport = async (what: "png" | "jpg" | "copy" | "pdf") => {
    setExportOpen(false)
    const svg = svgRef.current
    if (!svg || busy) return
    if (mediaOf(report).some(pth => !media[pth])) { say("A photo is still loading. Try again in a moment."); return }
    setBusy("Exporting…")
    exportStarted("report", what)
    try {
      // a report with a series line takes its number from your series at its first export, and keeps it
      const wantsNo = report.blocks.some(b => b.kind === "series" && b.text.includes("{n}"))
      if (wantsNo && !report.issue && user) {
        const n = await takeIssue(user.id)
        if (n) { flushSync(() => change(r => ({ ...r, issue: n }))); setNextIssue(n + 1) }
        else say("Couldn't get your next number. This one exports without it, and tries again next time.")
      }
      await document.fonts?.ready
      const down = (blob: Blob, name: string) => { const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000) }
      if (repRef.current.other) {
        // a two-page piece: page 1 (the front), then page 2 (the back)
        await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))
        const other = otherRef.current
        if (!other) throw new Error("draw")
        const pages = repRef.current.page === 1 ? [other, svg] : [svg, other]
        const canvases = [] as HTMLCanvasElement[]
        for (const s of pages) canvases.push(await svgToCanvas(s, W, H, what !== "png"))
        if (what === "pdf") {
          const pdf = new jsPDF({ orientation: "portrait", unit: "px", format: [W, H], hotfixes: ["px_scaling"] })
          canvases.forEach((cv, i) => { if (i) pdf.addPage([W, H], "portrait"); pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, W, H) })
          down(pdf.output("blob"), `${fileBase}.pdf`)
        } else for (let i = 0; i < canvases.length; i++) {
          const blob = await new Promise<Blob | null>(ok => canvases[i].toBlob(ok, what === "jpg" ? "image/jpeg" : "image/png", 0.92))
          if (!blob) throw new Error("draw")
          down(blob, `${fileBase}-${i + 1}${repRef.current.fill?.template === "card" ? (i ? "-back" : "-front") : ""}.${what === "jpg" ? "jpg" : "png"}`)
          await new Promise(ok => setTimeout(ok, 350)) // browsers take a second download better with a moment between
        }
      } else {
      const cv = await svgToCanvas(svg, W, H, what === "jpg")
      const blob = await new Promise<Blob | null>(ok => cv.toBlob(ok, what === "jpg" ? "image/jpeg" : "image/png", 0.92))
      if (!blob) throw new Error("draw")
      if (what === "copy") { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); say("Copied. Paste it into your post.") }
      else down(blob, `${fileBase}.${what}`)
      }
      ;(window as any).posthog?.capture("report_exported", { format: what, size: report.format, mode: report.mode })
    } catch (e) { console.error(e); say(what === "copy" ? "Couldn't copy here. Download the PNG instead." : "Couldn't make the picture. Try again.") } finally { setBusy("") }
  }

  /* ── my reports ── */
  const PAGE = 36
  const fetchList = async (from: number): Promise<Row[]> => {
    if (!user) return []
    const { data, error } = await supabase.from("reports").select("id, title, updated_at, data").eq("user_id", user.id).order("updated_at", { ascending: false }).range(from, from + PAGE - 1)
    const rows = error ? [] : ((data as Row[] | null) ?? [])
    setMore(rows.length === PAGE)
    const want = rows.filter(r => r.id !== rid).flatMap(r => mediaOf(readReport(r.data, user.id))).filter(pth => !links[pth])
    if (want.length) mediaLinks(want).then(m => setLinks(x => ({ ...x, ...m })))
    return rows
  }
  const openList = async () => { setListOpen(true); setList(null); setMore(false); setList(await fetchList(0)) }
  const loadMore = async () => { const cur = list ?? []; const rows = await fetchList(cur.length); setList([...cur, ...rows.filter(r => !cur.some(c => c.id === r.id))]) }
  const deleteReport = async (r: Row) => {
    if (!user) return
    const { error } = await supabase.from("reports").delete().eq("id", r.id).eq("user_id", user.id)
    if (error) { say("Couldn't delete it. Try again."); return }
    removeFolder(user.id, r.id)
    setList(l => (l ?? []).filter(x => x.id !== r.id)); setConfirmDel(null)
    if (r.id === rid) { setListOpen(false); navigate("/report", { replace: true }) }
  }

  const failed = Object.values(uploads).includes("fail")
  const upCount = Object.values(uploads).filter(v => v === "up").length
  const hint = mode.kind === "pitch" ? PITCH_HINTS[tool] : mode.kind === "crop" ? "Drag the photo inside its frame. Scroll to zoom. Esc when you're done."
    : block?.kind === "pitch" ? "Double-click the pitch to add players, passes and pins." : block ? "" : "Click anything to change it. Double-click to go inside. Drag to move."

  /* ── Fill: the form's answers, written onto the card ── */
  const setFill = (f: Fill, live = false) => { if (!live) begin(); apply(r => applyFill(r, f)); if (!live) end() }

  /* ── the player templates: photos, your own numbers, click-to-field, a Game Shot ── */
  const scoreName = scoreDefault ?? (handle.toLowerCase() === "bbenditlike" ? "Titan Score" : "Score")
  /** a picture for a card: picked (PNG, JPG or WebP), made ready and uploaded into this piece's folder before it's used */
  const uploadPic = async (file: File): Promise<Pic | null> => {
    if (!user) return null
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { say("Use a PNG, JPG or WebP."); return null }
    let prep
    try { prep = await preparePhoto(file) } catch (e) { say((e as Error).message === "too big" ? "That picture is over 25 MB." : "That picture couldn't be opened. Try a PNG or JPG."); return null }
    const path = `${user.id}/${rid}/${newId()}.${prep.ext}`
    setMedia(x => ({ ...x, [path]: prep.data }))
    setBusy("Adding the photo…")
    try { await uploadMedia(path, prep.blob) } catch { say("The photo didn't upload. Try again."); return null } finally { setBusy("") }
    const cut = prep.ext === "png"
    return { src: path, cut, nw: prep.w, nh: prep.h, px: 0, py: 0, pz: cut ? 0.86 : 1 }
  }
  const pickFile = () => new Promise<File | null>(ok => {
    const input = document.createElement("input")
    input.type = "file"; input.accept = "image/png,image/jpeg,image/webp"
    input.onchange = () => ok(input.files?.[0] ?? null)
    input.addEventListener("cancel", () => ok(null))
    input.click()
  })
  const pickPhoto = async () => { const f = await pickFile(); return f ? uploadPic(f) : null }
  const usePic = (pic: Pic) => { if (pic.src && !media[pic.src]) downloadMedia(pic.src).then(d => setMedia(x => ({ ...x, [pic.src]: d ?? "" }))) }
  const renameScore = (v: string) => {
    // the first rename becomes your default for the reports you make next
    const t = v.trim()
    if (!user || scoreDefault !== null || !t || t === scoreName) return
    setScoreDefault(t)
    ;(supabase as any).from("profiles").select("report_board").eq("id", user.id).maybeSingle().then(({ data }: { data: any }) => {
      const b = data?.report_board && typeof data.report_board === "object" ? data.report_board : { v: 1, groups: [] }
      ;(supabase as any).from("profiles").update({ report_board: { ...b, scoreName: t.slice(0, 20) } }).eq("id", user.id).then(() => {})
    })
  }
  const ctx: PlayerCtx = {
    pickPhoto, usePic, hints, scoreName: renameScore,
    lastPic: name => lastPicOf(name, saved, rid),
    stats: (name, grade = "", selfCounts = true) => myStats(name, saved, rid, grade, selfCounts),
    fromReport: name => { const pr = latestPlayerReport(name, saved, rid), f = pr?.r.fill?.template === "player" ? pr.r.fill : null; return f ? { pillars: f.pillars, scoreName: f.scoreName, chip: f.chip, closest: f.closest, verdict: f.verdict } : null },
    watched: name => watchedRows(name, saved),
    shots: slot => { setShotFor(slot); if (!shots && user) loadLibrary(user.id, say).then(x => setShots(x)).catch(() => setShots([])) },
  }
  const setShot = (slot: number, src: string) => {
    const f = repRef.current.fill
    if (f?.template !== "player") return
    const list = [...f.shots]
    while (list.length <= slot) list.push({ src: "", caption: "" })
    list[slot] = { src, caption: list[slot].caption }
    setFill({ ...f, shots: list.filter((x, i) => x.src || i < slot) })
  }
  const shotPicked = async (file: File | null) => {
    const slot = shotFor
    setShotFor(null)
    if (!file || slot === null) return
    const pic = await uploadPic(file)
    if (pic) setShot(slot, pic.src)
  }
  /** which field of the form a part of a card belongs to */
  const fieldFor = (slot: string, part: string): string | null => {
    const f = repRef.current.fill
    if (!f) return null
    const who = (pre: string) => (part === "photo" ? `${pre}.pic` : part === "stats" ? null : part === "spine" ? `${pre}.num` : `${pre}.name`)
    if (f.template === "card") return ["pillars", "scoreName", "chip", "closest", "verdict"].includes(part) ? part : part === "stats" ? "mine.watched" : who("p")
    if (f.template === "top") { const i = /^c(\d)$/.exec(slot)?.[1]; if (i) return part === "stats" ? `mine.${i}.watched` : who(`players.${i}`); return slot === "ranks" ? "players.0.name" : slot }
    if (f.template === "vs") return slot === "ca" ? who("a") : slot === "cb" ? who("b") : slot === "badge" ? null : slot
    if (f.template === "player") return ({ frame: "p.pic", facts: "p.name", title2: "p.name", verdict: "verdict", pillars: "pillars", archetype: "chip", fit: "team", pitch2: "caption", caption: "caption", phases: "phases",
      shot0: "shots.0", cap0: "shots.0.caption", shot1: "shots.1", cap1: "shots.1.caption", watched: "matches." } as Record<string, string>)[slot] ?? null
    return null
  }
  /** the player of a card's slot, and how to change him */
  const playerAt = (slot: string): { p: PlayerInfo; put: (p: PlayerInfo) => Fill } | null => {
    const f = repRef.current.fill
    if (!f) return null
    if ((f.template === "card" && (slot === "front" || slot === "back")) || (f.template === "player" && slot === "frame")) return { p: f.p, put: p => ({ ...f, p }) as Fill }
    if (f.template === "vs" && (slot === "ca" || slot === "cb")) return { p: slot === "ca" ? f.a : f.b, put: p => ({ ...f, [slot === "ca" ? "a" : "b"]: p }) as Fill }
    const i = f.template === "top" ? Number(/^c(\d)$/.exec(slot)?.[1] ?? NaN) : NaN
    if (f.template === "top" && Number.isFinite(i)) return { p: f.players[i], put: p => ({ ...f, players: f.players.map((x, j) => (j === i ? p : x)) }) }
    return null
  }
  const drag = useRef<{ x: number; y: number; slot: string; pic: Pic; pw: number; ph: number; k: number; moved: boolean } | null>(null)
  const onCardDown = (e: React.PointerEvent) => {
    const t = e.target as Element, bid = t.closest("[data-bid]")?.getAttribute("data-bid"), part = t.closest("[data-part]")?.getAttribute("data-part") ?? ""
    const b = bid ? repRef.current.blocks.find(x => x.id === bid) : null
    if (!b?.slot) return
    const svg = (e.currentTarget as HTMLElement).querySelector("svg"), k = svg ? svg.getBoundingClientRect().width / W : 1
    const at = part === "photo" ? playerAt(b.slot) : null
    if (at && at.p.pic.src) {
      // a photo is dragged where it sits in its panel
      const pw = b.kind === "arc" ? 328 * (b.w / 400) : b.kind === "frame" ? b.w * 0.95 : b.w, ph = b.kind === "arc" ? (b.compact ? 430 : 330) * (b.w / 400) : b.kind === "frame" ? b.h * 0.96 : 1
      drag.current = { x: e.clientX, y: e.clientY, slot: b.slot, pic: at.p.pic, pw, ph, k, moved: false }
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      return
    }
    if (at && !at.p.pic.src) { pickPhoto().then(pic => { const a = playerAt(b.slot!); if (pic && a) setFill(a.put({ ...a.p, pic })) }); return }
    const id = fieldFor(b.slot, part)
    if (id) setFocus({ id, n: Date.now() })
  }
  const onCardMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.x) / d.k, dy = (e.clientY - d.y) / d.k
    if (!d.moved && Math.hypot(dx, dy) * d.k < 4) return
    if (!d.moved) begin()
    d.moved = true
    const a = playerAt(d.slot)
    if (a) setFill(a.put({ ...a.p, pic: { ...d.pic, px: Math.max(-1, Math.min(1, d.pic.px + dx / d.pw)), py: Math.max(-1, Math.min(1, d.pic.py + dy / d.ph)) } }), true)
  }
  const onCardUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (d.moved) { end(); return }
    const id = fieldFor(d.slot, "photo")
    if (id) setFocus({ id, n: Date.now() })
  }
  /** a two-page piece: show the other page */
  const flipPage = () => change(r => (r.other ? { ...r, blocks: r.other, other: r.blocks, page: r.page === 1 ? 0 : 1 } : r))
  const pageNo = report.other ? (report.page === 1 ? 2 : 1) : 0
  const toGame = async () => {
    const j = report.fill
    if (!user || j?.template !== "journal") return
    const g = makeTemplate("game", handle), base = { ...BLANK_GAME, lineup: j.xi.map(x => x.name), shape: (["4-2-3-1", "4-3-3", "4-4-2", "3-5-2"].includes(j.shape) ? j.shape : "4-2-3-1") as typeof BLANK_GAME.shape }
    const next = applyFill(g, journalToGame(j, base), false), id = newId()
    setBusy("Making your Game Report…")
    const { error } = await (supabase as any).from("reports").insert({ id, user_id: user.id, title: pieceName("Report", "", headlineOf(next), new Date().toISOString()), data: next })
    setBusy("")
    if (error) { say("Couldn't make it. Try again."); return }
    window.location.assign(`/report?open=${id}`)
  }
  const shownIssue = report.issue ?? nextIssue

  if (phase === "loading") return <div className="rp-page" role="status" style={{ minHeight: "100vh", background: SURFACE_BASE, color: TEXT_MUTED, display: "grid", placeItems: "center", fontSize: 14 }}>Opening your report…</div>

  const picker = (
        <div className="rp-start">
            <h1>Start a match report</h1>
            <p>Make your own, or start from one of ours. Every word, block and colour can be changed after.</p>
            <OwnStart userId={user?.id ?? null} brand={brand} handle={handle} logo={logo} say={say} mine={mine.length}
              onStart={(r, how) => startWith(r, how)} onNotes={() => setNotesOpen(true)}
              onMine={() => { const el = document.querySelector("[data-mine-list]"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); else say("Save any report as a template (right panel, This layout) and it shows here.") }}
              onShot={async (r, slotId, it) => {
                startWith(r, "shot")
                say("Bringing in the freeze-frame…")
                const f = await shotFile(it)
                if (!f) { say("That freeze-frame didn't load. Try again."); return }
                addPhotos([f], undefined, slotId)
              }} />
            {lastGame && <div className="rp-startbtns" style={{ marginTop: 22 }}><button className="rp-btn" onClick={() => start("next")}><Plus size={15} /> Start from your last Game Report</button></div>}
            {mine.length > 0 && <>
              <p className="rp-cap" data-mine-list style={{ marginBottom: 12, marginTop: 28 }}>YOUR TEMPLATES · {mine.length}</p>
              <div className="rp-tpls small" style={{ marginBottom: 28 }}>
                {mine.map(t => (
                  <div key={t.id} className="rp-mine">
                    <button className="rp-tpl" data-mine={t.id} onClick={() => startWith(fromMine(t), "mine")}>
                      <div className="th"><OnScreen><ReportView report={t.data} brand={brand} handle={handle} logo={logo} media={{}} issue={nextIssue} /></OnScreen></div>
                      <b>{t.name}</b><span>Your layout · {t.data.blocks.length} blocks</span>
                    </button>
                    <button className="rp-icon sm rp-mine-x" aria-label={`Remove ${t.name} from your templates`} title="Remove" onClick={() => dropMine(t)}><X size={14} /></button>
                  </div>
                ))}
              </div>
            </>}
            <p className="rp-cap" style={{ marginBottom: 12, marginTop: 34 }}>OR START FROM OURS · PITCHSTUDIO TEMPLATES · {TEMPLATES.filter(t => t.id !== "blank").length}</p>
            <div className="rp-tpls">
              {TEMPLATES.filter(t => t.id !== "blank").map(t => { const tr = makeTemplate(t.id, handle), [tw, th] = SIZES[tr.format]; return (
                <button key={t.id} className="rp-tpl" data-template={t.id} onClick={() => start(t.id)}>
                  <div className="th" style={{ aspectRatio: `${tw} / ${th}` }}><OnScreen><ReportView report={tr} brand={brand} handle={handle} logo={logo} media={{}} issue={nextIssue} /></OnScreen></div>
                  <b>{t.name} <i className="rp-def">Default</i></b><span>{t.note}</span><small className="rp-by">Example by @{SAMPLES_BY} · {SAMPLES_AS_OF}</small>
                </button>
              ) })}
            </div>
          </div>
  )
  return (
    <main className={`rp-page${phase === "start" && user ? " rp-studio" : ""}`}>
      <style>{`
        .rp-page { height: 100vh; display: grid; grid-template-rows: 56px 1fr; background: ${SURFACE_BASE}; color: ${TEXT_PRIMARY}; font-family: 'Inter', sans-serif; overflow: hidden; }
        .rp-page * { box-sizing: border-box; }
        .rp-top { position: relative; display: flex; align-items: center; gap: 8px; padding: 0 14px; border-bottom: 1px solid ${DS_BORDER}; min-width: 0; }
        .rp-name { display: flex; flex-direction: column; justify-content: center; min-width: 0; flex: 0 1 320px; }
        .rp-name .rp-title { flex: none; width: 100%; height: 26px; padding: 0 6px; }
        .rp-name .rp-status { padding: 0 7px; min-height: 18px; }
        .rp-dot { width: 7px; height: 7px; border-radius: 50%; background: ${TEXT_MUTED}; flex-shrink: 0; } .rp-dot.ok { background: #3fb950; } .rp-dot.busy { background: #e3b341; } .rp-dot.bad { background: ${DS_ERROR}; }
        .rp-link { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border: none; border-radius: 10px; background: none; color: ${TEXT_MUTED}; font: 500 14px 'Inter', sans-serif; cursor: pointer; white-space: nowrap; }
        .rp-link:hover { color: ${TEXT_PRIMARY}; background: ${SURFACE_1}; }
        .rp-show-sm { display: none; }
        .rp-icon.ghost { border-color: transparent; background: none; }
        @media (min-width: 1100px) { .rp-fd { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0 !important; } }
        .rp-dock { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 6; }
        .rp-phone-rail { display: none !important; }
        .rp-sizes { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 4; }
        .rp-dock-t { font: 600 13px 'Inter', sans-serif; padding: 0 6px; white-space: nowrap; }
        .rp-sizes .st-btn { width: auto; padding: 0 8px; }
        .rp-dock .st-btn:has(.rp-dock-t) { width: auto; padding: 0 8px; }
        .rp-page.rp-studio { display: block; height: auto; min-height: 100vh; overflow: visible; background: #0e0f12; }
        .rp-clicky { cursor: pointer; } .rp-clicky [data-part="photo"] { cursor: grab; }
        .rp-pages { margin-left: 8px; }
        .rp-glow { position: absolute; border: 2px solid ${ACCENT_SOLID}; border-radius: 4px; pointer-events: none; transition: all .18s cubic-bezier(.2,.8,.2,1); box-shadow: 0 0 0 9999px rgba(10,11,14,.18); }
        .rp-glow span { position: absolute; left: -2px; top: -24px; background: ${ACCENT_SOLID}; color: ${ACCENT_INK}; font: 500 12px 'JetBrains Mono', ui-monospace, monospace; letter-spacing: .14em; text-transform: uppercase; padding: 3px 7px; border-radius: 5px; white-space: nowrap; }
        .rp-bh { display: flex; align-items: center; gap: 12px; margin: 0 0 18px; }
        .rp-bico { width: 44px; height: 44px; border-radius: 12px; background: ${SURFACE_2}; display: grid; place-items: center; color: ${TEXT_PRIMARY}; flex-shrink: 0; }
        .rp-big { margin: 4px 0 0; font: 400 26px/1.05 'Anton', 'Bebas Neue', sans-serif; letter-spacing: .01em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rp-acts2 { display: grid; gap: 8px; margin-top: 18px; }
        .rp-acts2 .rp-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .rp-act { height: 42px; border-radius: 10px; border: 1px solid ${DS_BORDER_STRONG}; background: none; color: ${TEXT_PRIMARY}; font: 600 13.5px 'Inter', sans-serif; display: flex; align-items: center; justify-content: center; gap: 7px; cursor: pointer; }
        .rp-act:hover { background: ${SURFACE_1}; } .rp-act.bad { color: ${DS_ERROR}; }
        .rp-startrow { display: flex; gap: 14px; }
        .rp-st { flex-shrink: 0; width: 118px; padding: 0; border: none; background: none; color: ${TEXT_PRIMARY}; text-align: left; cursor: pointer; }
        .rp-st .th, .rp-st .ico { display: grid; place-items: center; width: 118px; height: 84px; border-radius: 10px; overflow: hidden; background: #0f1114; }
        .rp-st .th svg { width: 100%; height: auto; align-self: start; }
        .rp-st .ico { border: 1.5px dashed ${DS_BORDER_STRONG}; background: none; }
        .rp-st .ico.lime { border-color: rgba(215,255,60,.6); color: ${ACCENT_SOLID}; }
        .rp-st .ico.own { border: 2px solid ${ACCENT_SOLID}; color: ${ACCENT_SOLID}; background: rgba(215,255,60,.08); }
        .rp-looks { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
        .rp-look { height: 64px; border-radius: 10px; border: 2px solid transparent; padding: 7px 10px; display: flex; flex-direction: column; justify-content: space-between; text-align: left; cursor: pointer; font: 600 11.5px 'Inter', sans-serif; box-shadow: inset 0 0 0 1px rgba(255,255,255,.1); }
        .rp-look b { font: 400 20px/1 Anton, 'Bebas Neue', sans-serif; text-transform: uppercase; }
        .rp-look.on { border-color: ${ACCENT_SOLID}; box-shadow: 0 0 0 3px rgba(215,255,60,.25); }
        .rp-look:focus-visible { outline: 2px solid ${ACCENT_SOLID}; outline-offset: 2px; }
        .rp-st b { display: block; margin-top: 7px; font: 600 12.5px 'Inter', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rp-st:hover .th, .rp-st:hover .ico { outline: 2px solid ${DS_BORDER_STRONG}; outline-offset: 2px; }
        .rp-st:focus-visible { outline: 2px solid ${ACCENT_SOLID}; outline-offset: 4px; border-radius: 10px; }
        .rp-st.more { height: 84px; border: 1px solid ${DS_BORDER}; border-radius: 10px; display: grid; place-items: center; } .rp-st.more b { margin: 0; color: ${TEXT_MUTED}; }
        .rp-all { width: min(1180px, calc(100vw - 32px)); max-height: calc(100vh - 48px); display: flex; flex-direction: column; }
        @media (max-width: 860px) { .lb-body { height: calc(100dvh - 64px); } }
        ${STAGE_CSS}
        .rp-home { background: none; border: none; padding: 4px; cursor: pointer; display: flex; border-radius: 8px; }
        .rp-title { flex: 0 1 300px; min-width: 80px; height: 36px; background: transparent; border: 1px solid transparent; border-radius: 8px; color: ${TEXT_PRIMARY}; font: 600 15px 'Inter', sans-serif; padding: 0 10px; }
        .rp-title:hover { border-color: ${DS_BORDER}; } .rp-title:focus { outline: none; border-color: ${ACCENT_SOLID}; background: ${SURFACE_1}; }
        .rp-status { font-size: 12px; color: ${TEXT_MUTED}; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; }
        .rp-status.bad { color: ${DS_ERROR}; }
        .rp-status button { background: none; border: 1px solid currentColor; color: inherit; border-radius: 999px; padding: 3px 10px; font: 600 12px 'Inter', sans-serif; cursor: pointer; }
        .rp-sp { flex: 1; }
        .rp-icon { width: 36px; height: 36px; display: inline-grid; place-items: center; border-radius: 10px; border: 1px solid ${DS_BORDER}; background: ${SURFACE_1}; color: ${TEXT_PRIMARY}; cursor: pointer; flex-shrink: 0; padding: 0; }
        .rp-icon.sm { width: 30px; height: 30px; border-radius: 8px; }
        .rp-icon:disabled { opacity: .4; cursor: default; } .rp-icon.bad { color: ${DS_ERROR}; }
        .rp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid ${DS_BORDER}; background: ${SURFACE_1}; color: ${TEXT_PRIMARY}; font: 600 13px 'Inter', sans-serif; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
        .rp-btn.sm { height: 30px; padding: 0 11px; font-size: 12.5px; }
        .rp-btn.wide { width: 100%; margin-bottom: 6px; }
        .rp-btn.pri { background: ${ACCENT_SOLID}; color: ${ACCENT_INK}; border-color: ${ACCENT_SOLID}; }
        .rp-btn:disabled { opacity: .45; cursor: default; }
        .rp-menu { position: absolute; right: 0; top: 42px; z-index: 30; background: ${SURFACE_1}; border: 1px solid ${DS_BORDER_STRONG}; border-radius: 12px; padding: 6px; min-width: 230px; box-shadow: 0 14px 40px rgba(0,0,0,.35); }
        .rp-menu button { display: flex; width: 100%; align-items: center; gap: 10px; background: none; border: none; color: ${TEXT_PRIMARY}; font: 500 13px 'Inter', sans-serif; padding: 9px 10px; border-radius: 8px; cursor: pointer; text-align: left; }
        .rp-menu button:hover { background: ${SURFACE_2}; } .rp-menu small { color: ${TEXT_MUTED}; margin-left: auto; }
        .rp-body { display: grid; grid-template-columns: 1fr 320px; min-height: 0; }
        .rp-body.side { grid-template-columns: 272px minmax(0, 1fr) 320px; }
        .rp-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
        .rp-sidebtn { width: 36px; height: 36px; border: 0; border-radius: 10px; background: none; color: ${TEXT_MUTED}; display: grid; place-items: center; cursor: pointer; flex: none; }
        .rp-sidebtn:hover, .rp-sidebtn[aria-pressed="true"] { color: ${TEXT_PRIMARY}; background: ${SURFACE_1}; }
        .rp-bbar { position: absolute; z-index: 7; }
        .rp-pbar { display: flex; align-items: center; gap: 2px; padding: 6px; border-radius: 14px; background: rgba(24,26,31,.94); border: 1px solid ${DS_BORDER_STRONG}; box-shadow: 0 10px 30px rgba(0,0,0,.45); white-space: nowrap; }
        .rp-pbar button { height: 36px; min-width: 36px; padding: 0 8px; border: 0; border-radius: 9px; background: none; color: ${TEXT_PRIMARY}; display: grid; place-items: center; cursor: pointer; font: 600 13.5px 'Inter', sans-serif; }
        .rp-pbar button:hover { background: ${SURFACE_2}; }
        .rp-pbar .rp-pbar-go { color: ${ACCENT_TEXT}; padding: 0 10px; }
        .rp-pbar-sep { width: 1px; height: 22px; background: ${DS_BORDER_STRONG}; margin: 0 4px; }
        .rp-sum { margin: 0 0 12px; font-size: 14px; color: ${TEXT_PRIMARY}; }
        .rp-layout { margin-top: 22px; padding-top: 16px; border-top: 1px solid ${DS_BORDER}; }
        .rp-btn.rp-line { border-color: ${ACCENT_SOLID}; color: ${ACCENT_TEXT}; background: transparent; }
        .rp-rail { border-right: 1px solid ${DS_BORDER}; padding: 10px 8px; display: flex; flex-direction: column; gap: 4px; overflow-y: auto; }
        .rp-rail-cap { font: 700 12px 'Inter', sans-serif; letter-spacing: .16em; color: ${TEXT_MUTED}; text-align: center; margin: 4px 0 4px; }
        .rp-tool { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 8px 2px 7px; border-radius: 10px; border: 1px solid transparent; background: none; color: ${TEXT_MUTED}; font: 600 12px 'Inter', sans-serif; cursor: pointer; position: relative; }
        .rp-tool:hover { color: ${TEXT_PRIMARY}; background: ${SURFACE_1}; }
        .rp-tool.on { color: ${ACCENT_INK}; background: ${ACCENT_SOLID}; }
        .rp-tool kbd { position: absolute; top: 3px; right: 5px; font: 600 12px 'Inter', sans-serif; opacity: .6; }
        .rp-mid { position: relative; display: grid; grid-template-rows: 1fr auto; min-width: 0; min-height: 0; background: #101114; }
        .rp-view { position: relative; min-width: 0; min-height: 0; display: flex; padding: 28px; }
        .rp-wrap { position: relative; margin: auto; flex-shrink: 0; box-shadow: 0 12px 48px rgba(0,0,0,.5); }
        .rp-hint { position: absolute; left: 50%; top: -22px; transform: translate(-50%, -50%); background: rgba(12,14,18,.86); color: #f5f5f7; font: 500 12.5px 'Inter', sans-serif; padding: 6px 12px; border-radius: 999px; pointer-events: none; white-space: nowrap; max-width: 92%; overflow: hidden; text-overflow: ellipsis; }
        .rp-zoom { display: flex; align-items: center; gap: 6px; justify-content: flex-end; padding: 6px 12px; color: #c9ccd2; font: 500 12px 'Inter', sans-serif; }
        .rp-zoom button { width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.06); color: #f5f5f7; display: grid; place-items: center; cursor: pointer; }
        .rp-insp { border-left: 1px solid ${DS_BORDER}; padding: 16px; overflow-y: auto; min-height: 0; }
        .rp-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; } .rp-head .rp-cap { margin: 0; }
        .rp-cap { font: 500 12px 'JetBrains Mono', ui-monospace, monospace; letter-spacing: .16em; text-transform: uppercase; color: ${TEXT_MUTED}; margin: 0 0 12px; }
        .rp-row { display: flex; flex-direction: column; gap: 7px; margin-bottom: 14px; min-width: 0; }
        .rp-lab { font-size: 12px; color: ${TEXT_MUTED}; }
        .rp-two { display: grid; grid-template-columns: 76px 1fr; gap: 10px; }
        .rp-line { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 14px; }
        .rp-line select { width: auto; flex: 1; min-width: 80px; }
        .rp-inp { width: 100%; background: ${SURFACE_1}; border: 1px solid ${DS_BORDER}; border-radius: 10px; color: ${TEXT_PRIMARY}; font: 500 14px 'Inter', sans-serif; padding: 9px 11px; resize: vertical; }
        .rp-inp:focus { outline: none; border-color: ${ACCENT_SOLID}; box-shadow: 0 0 0 3px ${ACCENT_SOFT}; }
        .rp-statrow { display: flex; gap: 6px; align-items: flex-start; margin-bottom: 8px; }
        .rp-statrow .rp-inp:first-child { width: 86px; flex: none; } .rp-statrow .rp-inp { padding: 7px 9px; font-size: 13px; }
        .rp-num { width: 24px; height: 24px; flex: none; border-radius: 50%; background: ${ACCENT_SOLID}; color: ${ACCENT_INK}; font: 800 12px 'Inter', sans-serif; display: grid; place-items: center; margin-top: 6px; }
        .rp-cols { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
        .rp-sw { width: 26px; height: 26px; border-radius: 50%; border: 2px solid rgba(128,128,128,.4); cursor: pointer; padding: 0; font: 800 12px 'Inter', sans-serif; color: #111; }
        .rp-sw.rp-paper { border-radius: 7px; border: 1px solid rgba(128,128,128,.45); }
        .rp-sw.on { outline: 2px solid ${ACCENT_SOLID}; outline-offset: 2px; }
        .rp-any { background: none; overflow: hidden; }
        .rp-chip { border: 1px solid ${DS_BORDER}; background: ${SURFACE_1}; color: ${TEXT_PRIMARY}; font: 600 12px 'Inter', sans-serif; padding: 6px 10px; border-radius: 999px; cursor: pointer; }
        .rp-chip.on { border-color: ${ACCENT_SOLID}; box-shadow: 0 0 0 2px ${ACCENT_SOFT}; }
        .rp-seg { display: inline-flex; background: ${SURFACE_2}; border-radius: 10px; padding: 3px; gap: 2px; flex-wrap: wrap; }
        .rp-seg button { border: none; background: none; color: ${TEXT_MUTED}; font: 500 12.5px 'Inter', sans-serif; padding: 6px 10px; border-radius: 8px; cursor: pointer; }
        .rp-seg button.on { background: ${SURFACE_1}; color: ${TEXT_PRIMARY}; font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.2); }
        .rp-toggle { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 10px; background: none; border: none; color: ${TEXT_PRIMARY}; font: 500 13px 'Inter', sans-serif; padding: 6px 0; margin-bottom: 10px; cursor: pointer; text-align: left; }
        .rp-toggle i { width: 36px; height: 20px; border-radius: 999px; background: ${SURFACE_2}; border: 1px solid ${DS_BORDER}; position: relative; flex: none; transition: background .15s; }
        .rp-toggle i:after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: ${TEXT_MUTED}; transition: transform .15s, background .15s; }
        .rp-toggle.on i { background: ${ACCENT_SOLID}; border-color: ${ACCENT_SOLID}; } .rp-toggle.on i:after { transform: translateX(16px); background: ${ACCENT_INK}; }
        .rp-slide { display: flex; align-items: center; gap: 10px; } .rp-slide input { flex: 1; accent-color: ${ACCENT_TEXT}; } .rp-slide span { font-size: 12px; color: ${TEXT_MUTED}; width: 40px; text-align: right; }
        .rp-note { font-size: 12px; color: ${TEXT_MUTED}; line-height: 1.5; margin: 0 0 12px; }
        .rp-acts { display: flex; gap: 6px; margin-top: 18px; padding-top: 14px; border-top: 1px solid ${DS_BORDER}; }
        .rp-keysbtn { margin-top: 22px; display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px 0 6px; border-radius: 999px; border: 1px solid ${DS_BORDER}; background: none; color: ${TEXT_MUTED}; font: 600 12px 'Inter', sans-serif; cursor: pointer; }
        .rp-keysbtn span { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; background: ${SURFACE_2}; color: ${TEXT_PRIMARY}; font-weight: 700; }
        .rp-keysbtn:hover, .rp-keysbtn[aria-expanded="true"] { color: ${TEXT_PRIMARY}; border-color: ${TEXT_MUTED}; }
        .rp-keysbtn + .rp-keys { margin-top: 12px; }
        .rp-keys { display: grid; grid-template-columns: 1fr; gap: 6px; font-size: 12px; color: ${TEXT_MUTED}; }
        .rp-keys div { display: flex; align-items: center; gap: 8px; } .rp-keys kbd { font: 600 12px 'Inter', sans-serif; color: ${TEXT_PRIMARY}; background: ${SURFACE_2}; border: 1px solid ${DS_BORDER}; border-radius: 5px; padding: 2px 6px; white-space: nowrap; min-width: 86px; text-align: center; }
        .tm-tabs { display: flex; gap: 4px; background: ${SURFACE_2}; border-radius: 10px; padding: 3px; margin-bottom: 14px; }
        .tm-tabs button { flex: 1; border: none; background: none; color: ${TEXT_MUTED}; font: 600 12.5px 'Inter', sans-serif; padding: 7px 8px; border-radius: 8px; cursor: pointer; }
        .tm-tabs button.on { background: ${SURFACE_1}; color: ${TEXT_PRIMARY}; box-shadow: 0 1px 3px rgba(0,0,0,.2); }
        .tm-wrap { margin-bottom: 6px; }
        .tm-lab { font-size: 12px; color: ${TEXT_MUTED}; margin: 14px 0 7px; }
        .tm { border: 1px solid ${DS_BORDER}; border-radius: 14px; margin-bottom: 10px; background: ${SURFACE_BASE}; overflow: hidden; }
        .tm.open { border-color: ${DS_BORDER_STRONG}; }
        .tm-head { display: flex; align-items: center; gap: 10px; width: 100%; background: none; border: none; padding: 10px 12px; color: ${TEXT_PRIMARY}; cursor: pointer; text-align: left; font-family: 'Inter', sans-serif; }
        .tm-name { flex: 1; min-width: 0; display: flex; flex-direction: column; } .tm-name b { font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .tm-name small { font-size: 12px; color: ${TEXT_MUTED}; }
        .tm-chev { color: ${TEXT_MUTED}; transition: transform .15s; flex: none; } .tm.open .tm-chev { transform: rotate(180deg); }
        .tm-body { padding: 2px 12px 12px; }
        .tm-forms { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
        .tm-form { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 7px 4px 6px; border-radius: 10px; border: 1px solid ${DS_BORDER}; background: ${SURFACE_1}; color: ${TEXT_MUTED}; font: 600 12px 'Inter', sans-serif; cursor: pointer; }
        .tm-form:hover { color: ${TEXT_PRIMARY}; } .tm-form.on { border-color: ${ACCENT_SOLID}; color: ${TEXT_PRIMARY}; box-shadow: 0 0 0 2px ${ACCENT_SOFT}; }
        .tm-kits { display: flex; flex-wrap: wrap; gap: 3px; }
        .tm-kit { padding: 2px; border-radius: 50%; border: 2px solid transparent; background: none; cursor: pointer; } .tm-kit.on { border-color: ${ACCENT_SOLID}; } .tm-kit:hover { transform: scale(1.1); }
        .tm-links { display: flex; align-items: center; gap: 7px; margin-top: 8px; color: ${TEXT_MUTED}; font-size: 12px; }
        .tm-link { background: none; border: none; padding: 0; margin-top: 8px; color: ${TEXT_MUTED}; font: 600 12px 'Inter', sans-serif; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; } .tm-link:hover { color: ${TEXT_PRIMARY}; }
        .tm-links .tm-link { margin-top: 0; }
        .tm-own { margin-top: 10px; display: flex; flex-direction: column; gap: 10px; }
        .tm-cols { display: flex; gap: 14px; } .tm-cols label { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: ${TEXT_MUTED}; }
        .tm-cols input { width: 44px; height: 30px; padding: 0; border: 1px solid ${DS_BORDER}; border-radius: 8px; background: none; cursor: pointer; }
        .tm-acts { display: flex; margin-top: 12px; }
        .tm-names { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; align-items: flex-start; } .tm-names .rp-inp { font-size: 13px; }
        .tm-squad { display: flex; gap: 6px; align-items: center; width: 100%; } .tm-squad select { flex: 1; }
        .rp-fd { margin-left: 4px; } .rp-fd button { padding: 6px 14px; font-weight: 600; }
        .rp-fill { display: grid; grid-template-columns: 440px minmax(0, 1fr); min-height: 0; }
        .rp-fill-form { overflow-y: auto; padding: 16px 18px 40px; border-right: 1px solid ${DS_BORDER}; min-height: 0; }
        .rp-fill-card { position: relative; display: flex; padding: 40px 24px 84px; background: #101114; min-width: 0; min-height: 0; overflow: auto; } .rp-fill-card .rp-wrap { margin: auto; }
        .rp-box { border: 1px solid ${DS_BORDER}; border-radius: 12px; padding: 10px 10px 2px; margin-bottom: 10px; }
        .rp-tpls.small { grid-template-columns: repeat(auto-fill, minmax(170px, 210px)); }
        .rp-start { overflow-y: auto; padding: 40px 32px; }
        .rp-start h1 { font-size: 30px; letter-spacing: -.03em; margin: 0 0 6px; } .rp-start > p { color: ${TEXT_MUTED}; margin: 0 0 26px; }
        .rp-tpls { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 18px; max-width: 1180px; }
        .rp-tpl { background: ${SURFACE_1}; border: 1px solid ${DS_BORDER}; border-radius: 16px; padding: 10px; cursor: pointer; text-align: left; color: ${TEXT_PRIMARY}; font-family: 'Inter', sans-serif; transition: transform .15s, border-color .15s; }
        .rp-tpl:hover, .rp-tpl:focus-visible { transform: translateY(-3px); border-color: ${ACCENT_SOLID}; outline: none; }
        .rp-tpl { position: relative; }
        .rp-def { display: inline-block; vertical-align: 2px; margin-left: 6px; font: 700 12px 'JetBrains Mono', monospace; font-style: normal; letter-spacing: .14em; text-transform: uppercase; padding: 3px 7px; border-radius: 999px; border: 1px solid ${DS_BORDER}; color: ${TEXT_MUTED}; }
        .rp-own { margin-top: 40px; padding: 24px; max-width: 1180px; border-radius: 20px; border: 2px dashed var(--ps-bd2, ${DS_BORDER}); }
        .rp-own h2 { margin: 0 0 6px; font-size: 26px; letter-spacing: -.01em; }
        .rp-own > p { margin: 0 0 18px; color: ${TEXT_MUTED}; font-size: 15px; max-width: 640px; line-height: 1.5; }
        .rp-tpl .th { aspect-ratio: 1; border-radius: 10px; overflow: hidden; background: #0f1114; display: grid; align-items: center;  }
        .rp-tpl .rp-by { display: block; margin: 0 4px 8px; font: 500 12px 'JetBrains Mono', monospace; letter-spacing: .04em; color: ${TEXT_MUTED}; }
        .rp-tpl b { display: block; font-size: 15px; margin: 12px 4px 4px; } .rp-tpl span { display: block; font-size: 12.5px; color: ${TEXT_MUTED}; margin: 0 4px 6px; line-height: 1.45; }
        .rp-banner { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); z-index: 20; background: ${SURFACE_1}; border: 1px solid ${DS_ERROR}; border-radius: 12px; padding: 10px 12px; display: flex; gap: 10px; align-items: center; font-size: 13px; box-shadow: 0 10px 30px rgba(0,0,0,.4); max-width: calc(100% - 24px); }
        .rp-mine { position: relative; }
        .rp-mine .rp-tpl { width: 100%; }
        .rp-mine-x { position: absolute; top: 8px; right: 8px; background: rgba(12,14,18,.8) !important; }
        .rp-startbtns { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 22px; }
        .rp-scrim { position: fixed; inset: 0; background: ${SCRIM}; z-index: 50; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding: 20px; }
        .rp-modal { background: ${SURFACE_1}; border: 1px solid ${DS_BORDER_STRONG}; border-radius: 18px; width: min(860px, 100%); max-height: 82vh; display: flex; flex-direction: column; }
        .rp-modal header { display: flex; align-items: center; gap: 10px; padding: 16px 18px; border-bottom: 1px solid ${DS_BORDER}; font-weight: 700; }
        .rp-list { overflow-y: auto; padding: 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px; }
        .rp-card { border: 1px solid ${DS_BORDER}; border-radius: 12px; overflow: hidden; background: ${SURFACE_BASE}; display: flex; flex-direction: column; }
        .rp-card .th { aspect-ratio: 1; cursor: pointer; background: #0f1114; display: grid; place-items: center; overflow: hidden; }
        .rp-card .meta { padding: 9px 10px; display: flex; align-items: center; gap: 6px; } .rp-card .t { font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .rp-card .d { font-size: 12px; color: ${TEXT_MUTED}; }
        .rp-toast { position: fixed; left: 50%; bottom: 40px; transform: translateX(-50%); background: ${TEXT_PRIMARY}; color: ${SURFACE_BASE}; font: 500 13px 'Inter', sans-serif; padding: 10px 16px; border-radius: 999px; z-index: 60; box-shadow: 0 8px 24px rgba(0,0,0,.3); max-width: calc(100vw - 32px); }
        .rp-busy { position: fixed; inset: 0; background: rgba(0,0,0,.35); z-index: 55; display: grid; place-items: center; color: #fff; font: 600 14px 'Inter', sans-serif; }
        .rp-spin { animation: rpSpin 1s linear infinite; } @keyframes rpSpin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .rp-spin { animation: none; } .rp-tpl { transition: none; } }
        @media (max-width: 1100px) { .rp-body, .rp-body.side { grid-template-columns: 1fr 280px; } .rp-body .sd, .rp-sidebtn { display: none; } .rp-hide-md { display: none; } }
        @media (max-width: 700px) {
          .rp-fill-form { padding: 0; }
          .rp-top .rp-icon, .rp-top .rp-home { width: 42px; height: 42px; } .rp-top .rp-btn { min-height: 42px; } .rp-fd button { min-height: 38px; }
          .rp-chip { min-height: 40px; padding: 8px 14px; } .ff-prev .rp-btn { min-height: 40px; }
          .rp-page input, .rp-page textarea, .rp-page select { font-size: 16px; }
        }
        @media (max-width: 860px) {
          .rp-page { height: auto; min-height: 100vh; overflow: visible; grid-template-rows: auto auto; }
          .rp-top { flex-wrap: wrap; padding: 8px 12px; row-gap: 8px; } .rp-title { flex: 1 1 0; min-width: 0; } .rp-top .rp-sp { flex: 0 0 100%; height: 0; }
          .rp-dock { display: none; } .rp-phone-rail { display: flex !important; } .rp-show-sm { display: inline; } .rp-link { padding: 0 10px; } .rp-name { flex: 1 1 0; }
          .rp-bbar { display: none; }
          .rp-body, .rp-body.side { grid-template-columns: 1fr; } .rp-rail { flex-direction: row; border-right: none; border-bottom: 1px solid ${DS_BORDER}; overflow-x: auto; } .rp-tool { min-width: 64px; } .rp-rail-cap { display: none; }
          .rp-mid { height: 92vw; max-height: 72vh; } .rp-insp { border-left: none; border-top: 1px solid ${DS_BORDER}; } .rp-hide-sm { display: none; }
          .rp-fill { grid-template-columns: 1fr; } .rp-fill-form { border-right: none; }
        }
        @media (pointer: coarse) { .rp-tool kbd { display: none; } }
      `}</style>

      {!(phase === "start" && user) && <header className="rp-top">
        {phase === "ready" && view === "design" && <button className="rp-sidebtn" aria-label={sideOpen ? "Hide blocks and Library" : "Show blocks and Library"} aria-pressed={sideOpen} title="Blocks and Library" onClick={() => setSideOpen(v => !v)}><PanelLeft size={18} /></button>}
        <button className="rp-home" aria-label="Home" title="Home" onClick={() => navigate("/")}><PSMark size={28} color={ACCENT_SOLID} /></button>
        <div className="rp-name">
        <input className="rp-title" aria-label="Report title" value={title} maxLength={80} placeholder={pieceName("Report", "", headlineOf(report), made.current)} onChange={e => setTitle(e.target.value)} />
        <span className={`rp-status${failed || status === "error" || status === "conflict" || status === "offline" ? " bad" : ""}`} aria-live="polite">
          <i className={`rp-dot${failed || status === "error" || status === "conflict" || status === "offline" ? " bad" : upCount || status === "saving" ? " busy" : status === "saved" ? " ok" : ""}`} aria-hidden="true" />
          {status === "conflict" ? "Changed in another tab"
            : status === "offline" ? <>Offline: kept here <button onClick={() => save()}>Retry</button></>
              : failed || status === "error" ? <>Not saved <button onClick={retry}>Retry</button></>
                : upCount ? <><Loader2 size={13} className="rp-spin" /> Uploading {upCount === 1 ? "photo" : `${upCount} photos`}…</>
                  : status === "saving" ? "Saving…" : status === "saved" ? "Saved" : phase === "start" ? "Not saved yet" : "Saved"}
        </span>
        </div>
        {phase === "ready" && report.fill && <div className="rp-seg rp-fd" role="group" aria-label="Fill or design">
          <button className={view === "fill" ? "on" : ""} aria-pressed={view === "fill"} onClick={() => { setView("fill"); setModeState({ kind: "page" }); setSel({ bid: null, mid: null }) }}>Fill</button>
          <button className={view === "design" ? "on" : ""} aria-pressed={view === "design"} onClick={() => setView("design")}>Design</button>
        </div>}
        {phase === "ready" && report.other && <div className="rp-seg rp-pages" role="group" aria-label="Page">
          <button className={pageNo === 1 ? "on" : ""} aria-pressed={pageNo === 1} onClick={() => { if (pageNo !== 1) flipPage() }}>Page 1</button>
          <button className={pageNo === 2 ? "on" : ""} aria-pressed={pageNo === 2} onClick={() => { if (pageNo !== 2) flipPage() }}>Page 2</button>
        </div>}
        <span className="rp-sp" />
        <button className="rp-link" onClick={() => navigate("/report")} aria-label="My reports"><FolderOpen size={15} className="rp-show-sm" /><span className="rp-hide-sm">My reports</span></button>
        <button className="rp-link" onClick={() => navigate("/report")} aria-label="New report"><Plus size={15} className="rp-show-sm" /><span className="rp-hide-sm">New</span></button>
        {phase === "ready" && <>
          <button className="rp-icon ghost" onClick={undo} disabled={!past.current.length} aria-label="Undo" title="Undo (Ctrl Z)"><Undo2 size={16} /></button>
          <button className="rp-icon ghost" onClick={redo} disabled={!future.current.length} aria-label="Redo" title="Redo (Ctrl Shift Z)"><Redo2 size={16} /></button>
        </>}
        <div style={{ position: "relative" }} data-export>
          {phase === "ready" && <button className="rp-btn pri" disabled={!!busy} onClick={() => setExportOpen(o => !o)} aria-expanded={exportOpen}><Download size={15} /> Export</button>}
          {exportOpen && (
            <div className="rp-menu" role="menu">
              {report.other ? <>
                <button role="menuitem" onClick={() => doExport("png")}>2 PNGs<small>{report.fill?.template === "card" ? "front, then back" : "page 1, then page 2"} · {W} × {H}</small></button>
                {report.fill?.template === "player" && <button role="menuitem" onClick={() => doExport("pdf")}>PDF<small>2 pages, to print</small></button>}
                <button role="menuitem" onClick={() => doExport("jpg")}>2 JPGs<small>smaller files</small></button>
              </> : <>
                <button role="menuitem" onClick={() => doExport("png")}>PNG<small>{W} × {H}</small></button>
                <button role="menuitem" onClick={() => doExport("jpg")}>JPG<small>smaller file</small></button>
                <button role="menuitem" onClick={() => doExport("copy")}><Copy size={14} /> Copy image</button>
              </>}
            </div>
          )}
        </div>
      </header>}

      {phase === "missing" ? (
        <div style={{ display: "grid", placeItems: "center", textAlign: "center", padding: 30 }}>
          <div>
            <h2 style={{ margin: "0 0 8px" }}>That report isn't here</h2>
            <p style={{ color: TEXT_MUTED, margin: "0 0 18px" }}>It may have been deleted, or it belongs to another account.</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button className="rp-btn pri" onClick={() => navigate("/report", { replace: true })}><Plus size={15} /> New report</button>
              <button className="rp-btn" onClick={openList}><FolderOpen size={15} /> My reports</button>
            </div>
          </div>
        </div>
      ) : phase === "start" ? (
        user ? <Studio userId={user.id} handle={handle} display={display} brand={brand} logo={logo} say={say} view={studioView} folder={params.get("folder")} q={params.get("q") ?? ""}
          scoreName={scoreName} hints={hints} pickPhoto={pickPhoto} onMedia={m => setMedia(x => ({ ...m, ...x }))}
          onTemplate={id => start(id)} onReport={(r, how) => startWith(r, how)}
          ways={<OwnStart part="ways" userId={user.id} brand={brand} handle={handle} logo={logo} say={say} mine={mine.length} onStart={(r, how) => startWith(r, how)} onNotes={() => setNotesOpen(true)}
            onMine={() => { const el = document.querySelector("[data-mine-list]"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); else say("Save any report as a template (right panel, This layout) and it shows here.") }}
            onShot={async (r, slotId, it) => { startWith(r, "shot"); say("Bringing in the freeze-frame…"); const f = await shotFile(it); if (!f) { say("That freeze-frame didn't load. Try again."); return } addPhotos([f], undefined, slotId) }} />}
          own={<OwnStart userId={user.id} brand={brand} handle={handle} logo={logo} say={say} mine={mine.length} onStart={(r, how) => startWith(r, how)} onNotes={() => setNotesOpen(true)}
            onMine={() => navigate("/report?new=match")}
            onShot={async (r, slotId, it) => { startWith(r, "shot"); say("Bringing in the freeze-frame…"); const f = await shotFile(it); if (!f) { say("That freeze-frame didn't load. Try again."); return } addPhotos([f], undefined, slotId) }} />}
          mine={mine.length > 0 ? <div className="sd-mine">
            <p className="sd-k grey" data-mine-list style={{ margin: "30px 0 14px" }}>Your templates · {mine.length}</p>
            <div className="rp-tpls small">{mine.map(t => (
              <div key={t.id} className="rp-mine">
                <button className="rp-tpl" data-mine={t.id} onClick={() => startWith(fromMine(t), "mine")}>
                  <div className="th"><OnScreen><ReportView report={t.data} brand={brand} handle={handle} logo={logo} media={{}} issue={nextIssue} /></OnScreen></div>
                  <b>{t.name}</b><span>Your layout · {t.data.blocks.length} blocks</span>
                </button>
                <button className="rp-icon sm rp-mine-x" aria-label={`Remove ${t.name} from your templates`} title="Remove" onClick={() => dropMine(t)}><X size={14} /></button>
              </div>))}</div></div> : null} />
          : picker
      ) : view === "fill" && report.fill ? (
        <div className="rp-fill">
          <div className="rp-fill-form">
            <FillForm club={club} report={report} fill={report.fill} set={setFill} begin={begin} end={end} unlock={sec => change(r => unlockSection(r, sec))} phone={phone} title={title} ctx={ctx} focus={focus}
              onXIs={report.fill.template === "formation" ? n => change(r => setXIs(r, n)) : undefined}
              preview={<ReportView report={report} brand={brand} handle={handle} logo={logo} media={media} issue={shownIssue} />}
              full={<ReportView report={report} brand={brand} handle={handle} logo={logo} media={media} issue={shownIssue} />}
              onDesign={() => setView("design")} onToGame={report.fill.template === "journal" ? toGame : undefined} onStep={setFillStep} />
          </div>
          {!phone && <div className="rp-fill-card">
            <div className={`rp-wrap${report.fill && ["card", "top", "vs", "player"].includes(report.fill.template) ? " rp-clicky" : ""}`} style={{ width: `min(100%, calc((100vh - 170px) * ${W / H}))`, position: "relative" }}
              onPointerDown={onCardDown} onPointerMove={onCardMove} onPointerUp={onCardUp} onPointerCancel={onCardUp}>
              <ReportView report={report} brand={brand} handle={handle} logo={logo} media={media} issue={shownIssue} svgRef={svgRef} editing />
              <SectionGlow section={fillStep} report={report} name={fillStep ? (({ match: "The match", headline: "Headline", state: "Game state", shape: "Shape and players", idea: "The idea", situations: "Key situations", balance: "Balance", report: "The report",
                cplayer: "The player", cmine: "Your numbers", cback: "The back", ttitle: "Title", tlist: "Your list", tnote: "Note", vtitle: "The duel", va: "Left", vb: "Right", vwin: "Who won it?",
                pwho: "The player", pverdict: "Verdict", ppillars: "Good enough?", pkind: "What kind?", pfit: "Does he fit?", pplays: "How he plays", pshots: "From your Live Analysis", pwatched: "Matches watched" } as Record<string, string>)[fillStep] ?? "") : ""} />
            </div>
            {!PLAYER_TPL.includes(report.fill?.template ?? "") && <div className="rp-sizes"><Dock groups={[FORMATS.map((f): DockItem => ({ id: f.id, icon: <span className="rp-dock-t">{f.name}</span>, label: `Page size: ${f.name}`, pressed: report.format === f.id, onClick: () => reformat(f.id) }))]} /></div>}
          </div>}
          {phone && <div style={{ position: "fixed", left: -99999, top: 0, width: 400 }} aria-hidden="true"><ReportView report={report} brand={brand} handle={handle} logo={logo} media={media} issue={shownIssue} svgRef={svgRef} /></div>}
        </div>
      ) : (
        <div className={`rp-body${sideOpen ? " side" : ""}`}>
          <h1 className="rp-sr">Match report editor</h1>
          <nav className="rp-rail rp-phone-rail" aria-label={mode.kind === "pitch" ? "Pitch tools" : "Add"}>
            {mode.kind === "pitch" ? <>
              <div className="rp-rail-cap">PITCH</div>
              {TOOLS.map(t => (
                <button key={t.id} className={`rp-tool${tool === t.id ? " on" : ""}`} aria-pressed={tool === t.id} title={`${t.name} (${t.key})`} onClick={() => { setTool(t.id); if (t.id !== "select") setSel({ bid: sel.bid, mid: null }) }}>
                  <kbd>{t.key}</kbd>{t.icon}{t.name}
                </button>
              ))}
            </> : <>
              <div className="rp-rail-cap">ADD</div>
              {ADD.filter(a => !(PLAYER_TPL.includes(report.fill?.template ?? "") && MATCH_ONLY.includes(a.id))).map(a => <button key={a.id} className="rp-tool" data-add={a.id} onClick={() => add(a.id)} title={`Add ${a.name.toLowerCase()}`}>{a.icon}{a.name}</button>)}
              <span className="rp-sp" />
              <button className="rp-tool" onClick={() => navigate("/report")} title="A new report from a template (this one stays in My reports)"><LayoutTemplate size={18} />New</button>
            </>}
          </nav>
          {sideOpen && <Side userId={user?.id ?? null} report={report} selId={sel.bid} brand={brand} say={say}
            onSelect={bid => { setModeState({ kind: "page" }); setSel({ bid, mid: null }) }} onAdd={it => addItem(it)} onAddKind={k => addKind(k as AddKind)} />}
          <div className="rp-mid">
            {status === "conflict" && (
              <div className="rp-banner" role="alert">
                This report was changed in another tab or device.
                <button className="rp-btn sm" onClick={() => window.location.reload()}>Load that version</button>
                <button className="rp-btn sm pri" onClick={keepMine}>Keep mine</button>
              </div>
            )}
            <div style={{ display: "contents" }} onPointerDownCapture={e => { lastPart.current = (e.target as Element).closest?.("[data-part]")?.getAttribute("data-part") ?? "" }}>
            <Canvas report={report} brand={brand} handle={handle} logo={logo} media={media} sel={sel} setSel={setSel} mode={mode} setMode={setMode} tool={tool}
              apply={apply} begin={begin} end={end} zoom={zoom} setZoom={setZoom} svgRef={svgRef} onEditText={onEditText}
              onPickPhoto={bid => { fileFor.current = bid; fileRef.current?.click() }} onDropFiles={(files, at) => {
                const slot = report.blocks.find(b => b.kind === "photo" && !b.src && at[0] >= b.x && at[0] <= b.x + (b as PhotoBlock).w && at[1] >= b.y && at[1] <= b.y + (b as PhotoBlock).h)
                addPhotos(files, at, slot?.id ?? null)
              }} onDropItem={(json, at) => { try { addItem(JSON.parse(json) as LibItem, at) } catch { /* not ours */ } }}
              onDropAdd={(k, at) => { if (ADD.some(a => a.id === k)) addKind(k as AddKind, at) }} dropLine={landingFor}
              bar={b => b.kind !== "pitch" ? null : (
                <div className="rp-pbar" role="toolbar" aria-label="Board tools">
                  {TOOLS.filter(t => ["select", "player", "opp", "pass", "run", "zone"].includes(t.id)).map(t => (
                    <button key={t.id} aria-label={t.name} title={`${t.name} (${t.key})`} onClick={() => { setMode({ kind: "pitch", bid: b.id }); setTool(t.id) }}>{t.icon}</button>
                  ))}
                  <span className="rp-pbar-sep" />
                  <button aria-pressed={b.view === "full"} title={b.view === "full" ? "Back to half a pitch" : "Open the whole pitch"} onClick={() => act("view", b.view === "full" ? "half" : "full")}>{b.view === "full" ? "Half pitch" : "Full field"}</button>
                  <span className="rp-pbar-sep" />
                  <button className="rp-pbar-go" onClick={() => setMode({ kind: "pitch", bid: b.id })}>Board tools</button>
                </div>)}
              hint={hint} issue={shownIssue} />
            </div>
            <div className="rp-dock">
              {mode.kind === "pitch"
                ? <Dock groups={[[TOOLS[0]], TOOLS.slice(1, 3), TOOLS.slice(3, 5), TOOLS.slice(5)].map(g => g.map((t): DockItem => ({ id: t.id, icon: t.icon, label: t.name, key: t.key, pressed: tool === t.id, onClick: () => { setTool(t.id); if (t.id !== "select") setSel({ bid: sel.bid, mid: null }) } })))} />
                : <Dock groups={[
                  // with the Add panel open the blocks are there, so the dock keeps only how they behave
                  ...(sideOpen ? [] : ADD_GROUPS.map(g => g.filter(id => !(PLAYER_TPL.includes(report.fill?.template ?? "") && MATCH_ONLY.includes(id))).map((id): DockItem => { const a = ADD.find(x => x.id === id)!; return { id: a.id, icon: a.icon, label: `Add ${a.name.toLowerCase()}`, onClick: () => add(a.id) } }))),
                  [{ id: "stack", icon: <span className="rp-dock-t">Blocks stack</span>, label: "Blocks stack: one that grows moves the blocks under it", pressed: !!report.stack, onClick: () => { if (!report.stack) change(r => ({ ...r, stack: true })) } },
                   { id: "free", icon: <span className="rp-dock-t">Place freely</span>, label: "Place freely: every block stays where you put it", pressed: !report.stack, onClick: () => { if (report.stack) change(r => { const n = { ...r }; delete n.stack; return n }) } }],
                ]} />}
            </div>
            <div className="rp-zoom">
              <button aria-label="Zoom out" onClick={() => setZoom(z => Math.max(0.5, z / 1.2))}><ZoomOut size={14} /></button>
              <span style={{ width: 44, textAlign: "center" }}>{Math.round(zoom * 100)}%</span>
              <button aria-label="Zoom in" onClick={() => setZoom(z => Math.min(4, z * 1.2))}><ZoomIn size={14} /></button>
              <button aria-label="Fit" title="Fit the page" onClick={() => setZoom(1)}><Maximize size={14} /></button>
            </div>
          </div>
          <Panel report={report} block={pitch ?? block} mark={mark} mode={mode} tool={tool} where={(pitch ?? block) ? `Block ${report.blocks.findIndex(x => x.id === (pitch ?? block)!.id) + 1}` : undefined} setReport={patch => change(r => ({ ...r, ...patch }))} setBlock={setBlock} setMark={setMark}
            begin={begin} end={end} textRef={textRef} nameRef={nameRef} act={act} reformat={reformat}
            team={{ setTeam, place: (i, f) => placeTeam(i, f), moment: setMoment, count: countTeam, namesText: teamNames, roster: teamRoster, lineup: teamLineup }}
            storyAuto={cardColours(brand).disc} mine={brand.color2 ? [brand.color, brand.color2, "#e9b949"] : brand.color !== DEFAULT_BRAND.color ? [brand.color, cardColours(brand).bottom, "#e9b949"] : null}
            onSaveTemplate={user ? saveAsTemplate : undefined} looks={{ brand, set: id => change(r => applyLook(r, id, brand)) }} />
        </div>
      )}

      <textarea ref={catcher} aria-hidden="true" tabIndex={-1} style={{ position: "fixed", left: -9999, top: 0, width: 1, height: 1, opacity: 0 }} />
      <input ref={fileRef} id="rp-files" type="file" accept="image/png,image/jpeg,image/webp" multiple style={{ display: "none" }}
        onChange={e => { addPhotos([...(e.target.files ?? [])], undefined, fileFor.current); fileFor.current = null; e.target.value = "" }} />

      {notesOpen && <PasteNotes brand={brand} handle={handle} logo={logo} known={known} issue={nextIssue} onClose={() => setNotesOpen(false)}
        onUse={(r, layout) => { startWith(r, "notes"); (window as any).posthog?.capture("report_from_notes", { layout }) }} />}
      {allOpen && (
        <div className="rp-scrim" onClick={() => setAllOpen(false)}>
          <div className="rp-modal rp-all" role="dialog" aria-label="New report" onClick={e => e.stopPropagation()}>
            <header>New report<span className="rp-sp" /><button className="rp-icon" aria-label="Close" onClick={() => setAllOpen(false)}><X size={16} /></button></header>
            <div style={{ overflowY: "auto", minHeight: 0 }}>{picker}</div>
          </div>
        </div>
      )}
      {listOpen && (
        <div className="rp-scrim" onClick={() => setListOpen(false)}>
          <div className="rp-modal" role="dialog" aria-label="My reports" onClick={e => e.stopPropagation()}>
            <header>My reports<span className="rp-sp" /><button className="rp-icon" aria-label="Close" onClick={() => setListOpen(false)}><X size={16} /></button></header>
            {list === null ? <p style={{ padding: 18, color: TEXT_MUTED }}>Loading…</p>
              : list.length === 0 ? <p style={{ padding: 18, color: TEXT_MUTED }}>Nothing saved yet. Pick a template and it saves by itself.</p>
                : <div className="rp-list">
                  {list.map(r => {
                    const rep = user ? readReport(r.data, user.id) : EMPTY
                    const go = () => { setListOpen(false); if (r.id !== rid) navigate(`/report?open=${r.id}`) }
                    return (
                      <div key={r.id} className="rp-card">
                        <div className="th" onClick={go} role="button" aria-label={`Open ${r.title}`}><ReportView report={rep} brand={brand} handle={handle} logo={logo} media={r.id === rid ? media : links} /></div>
                        <div className="meta">
                          <div style={{ flex: 1, minWidth: 0 }}><div className="t">{listName("Report", r.title, r.updated_at)}{r.id === rid ? " (open)" : ""}</div><div className="d">{relTime(r.updated_at)}</div></div>
                          {confirmDel === r.id ? <>
                            <button className="rp-btn sm" style={{ borderColor: DS_ERROR, color: DS_ERROR }} onClick={() => deleteReport(r)}>Delete</button>
                            <button className="rp-btn sm" onClick={() => setConfirmDel(null)}>Keep</button>
                          </> : <button className="rp-icon sm bad" aria-label={`Delete ${r.title}`} onClick={() => setConfirmDel(r.id)}><X size={14} /></button>}
                        </div>
                      </div>
                    )
                  })}
                  {more && <button className="rp-btn" style={{ gridColumn: "1 / -1", justifySelf: "center" }} onClick={loadMore}>Show more</button>}
                </div>}
          </div>
        </div>
      )}
      {phase === "ready" && report.other && <div style={{ position: "fixed", left: -99999, top: 0, width: 800 }} aria-hidden="true">
        <ReportView report={{ ...report, blocks: report.other, other: report.blocks, page: report.page === 1 ? 0 : 1 }} brand={brand} handle={handle} logo={logo} media={media} issue={shownIssue} svgRef={otherRef} /></div>}
      {shotFor !== null && (
        <div className="rp-scrim" onClick={() => setShotFor(null)}>
          <div className="rp-modal" role="dialog" aria-label="Add a Game Shot" onClick={e => e.stopPropagation()}>
            <header>Add a Game Shot<span className="rp-sp" /><button className="rp-icon" aria-label="Close" onClick={() => setShotFor(null)}><X size={16} /></button></header>
            <div style={{ padding: 18, overflowY: "auto" }}>
              <p style={{ margin: "0 0 14px", color: TEXT_MUTED, fontSize: 14 }}>From your Live Game Analysis, with its drawings. Or upload a picture.</p>
              <button className="rp-btn" style={{ marginBottom: 16 }} onClick={async () => shotPicked(await pickFile())}><ImagePlus size={15} /> Upload a picture</button>
              {shots === null ? <p style={{ color: TEXT_MUTED }}>Loading your Game Shots…</p>
                : !shots.some(s => s.type === "shot") ? <p style={{ color: TEXT_MUTED }}>No Game Shots yet. Make one in Live Analysis and it shows here.</p>
                  : <div className="ow-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 12 }}>
                    {shots.map((s, k) => s.type === "shot" && <button key={k} className="ow-it" style={{ border: 0, padding: 0, background: "none", color: "inherit", textAlign: "left", cursor: "pointer" }}
                      onClick={async () => { const f = await shotFile(s); if (!f) { say("That Game Shot didn't load. Try again."); return } shotPicked(f) }}>
                      <span className="th" style={{ display: "block", aspectRatio: "4 / 3", borderRadius: 8, overflow: "hidden", background: "#16181d", marginBottom: 6 }}><ShotThumb s={s} /></span>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</span>
                    </button>)}
                  </div>}
            </div>
          </div>
        </div>
      )}
      {busy && <div className="rp-busy" role="status"><span style={{ display: "flex", alignItems: "center", gap: 10 }}><Loader2 size={18} className="rp-spin" /> {busy}</span></div>}
      <div aria-live="polite">{toast && <div className="rp-toast">{toast}</div>}</div>
    </main>
  )
}
