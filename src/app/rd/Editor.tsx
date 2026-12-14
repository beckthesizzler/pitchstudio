import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Page } from "./page"
import type { BrandLite, PageCtx } from "./ctx"
import { clone, newId, plain, type Doc, type Squad } from "./model"
import { TEMPLATES } from "./tpl"
import { FORMATIONS, mainType, relay } from "./team"
import { readyCheck, type CheckItem } from "./check"
import { download, downloadPdf, fileName, fitInto, pageCanvas } from "./exporter"
import * as store from "./store"
import { palVars } from "./tokens"
import { SHORT_TEAM } from "./examples"
import { BlockRail, PagePanel } from "./BlankUi"
import { encodeShare, MAX_LINK } from "./share"
import { addBlock, blocksOf, dropSaved, liftBlock, newBlockId, removeBlock, SIZES, type Kind, type SavedBlock } from "./tpl/blank"

/* The editor (image 03). The page is the editor: click any text and type, drag players from the squad tray, drop a
   Game Shot into a picture spot. Every block moves (and snaps back into line), resets or deletes. The Guide on the right
   shows the question and how the example answered it. Saved as you go. Post runs the ready check, then exports. */

export type TipId = "drag" | "shot" | "post" | "blank"
export const TIPS: Record<TipId, { when: string; text: string }> = {
  drag: { when: "FIRST DRAG OF A PLAYER", text: "Tap a player to rename him or add a photo." },
  shot: { when: "FIRST GAME SHOT DROPPED", text: "Drag the corners to crop. Double-click to swap the picture." },
  post: { when: "FIRST POST", text: "Your Creator Card brand is already on it. Change it once in your profile." },
  blank: { when: "FIRST BLANK PAGE", text: "Every block from our 16 templates is in the left rail. Drag one in, then make it yours." },
}

const blankHead = (doc: Doc) => { const b = blocksOf(doc).find(r => r.kind === "heading"); return b ? plain(doc.f[`${b.id}_t`]) : "" }
export function pieceTitle(doc: Doc): string {
  const def = TEMPLATES[doc.tpl]
  if (doc.tpl === "blank") return blankHead(doc) || "Blank page"
  const head = plain(doc.f.head)
  const m = doc.meta.match
  const game = m ? `${SHORT_TEAM(m.home)} ${m.hs != null ? `${m.hs}–${m.as}` : "v"} ${SHORT_TEAM(m.away)}` : doc.meta.subject ?? ""
  const nm = def?.nameOf?.(doc) ?? def?.name ?? "Report"
  return head || (game ? `${game} · ${nm}` : nm)
}
export function editorTitle(doc: Doc): string {
  const def = TEMPLATES[doc.tpl]
  if (doc.tpl === "blank") return `${blankHead(doc) || "Untitled"} · Blank page`
  const m = doc.meta.match
  const game = m ? `${SHORT_TEAM(m.home)} ${m.hs != null ? `${m.hs}–${m.as}` : "v"} ${SHORT_TEAM(m.away)}` : doc.meta.subject ?? plain(doc.f.head)
  const nm = def?.nameOf?.(doc) ?? def?.name ?? "Report"
  return game ? `${game} · ${nm}` : nm
}

type Props = {
  me: store.Me
  id: string
  initial: Doc
  squads: Squad[]
  tipsSeen: string[]
  onTipSeen: (id: TipId) => void
  onBack: () => void
  onSaveTemplate?: (d: Doc) => Promise<void>
  savedBlocks?: SavedBlock[]
  onSaveBlock?: (b: SavedBlock) => void
  onDeleteSaved?: (i: number) => void
  onMake?: (d: Doc) => void
}

export function Editor(P: Props) {
  const [doc, setDoc] = useState<Doc>(P.initial)
  const [sel, setSel] = useState<string | null>(null)
  const [guideKey, setGuideKey] = useState<string | null>(null)
  const [guideOpen, setGuideOpen] = useState(() => { try { return localStorage.getItem("rd-guide") !== "0" } catch { return true } })
  const [saved, setSaved] = useState<"saved" | "saving" | "error">("saved")
  const [tab, setTab] = useState<"squad" | "shots" | "shapes">("squad")
  const [team, setTeam] = useState(0)
  const [post, setPost] = useState(false)
  const [picFor, setPicFor] = useState<string | null>(null)
  const [tip, setTip] = useState<TipId | null>(null)
  const [scale, setScale] = useState(0.6)
  const [modeOpen, setModeOpen] = useState(false)
  const [pg, setPg] = useState(() => Math.max(0, Number(P.initial.f?._open) || 0)) // a template opened on one of its pages
  const [note, setNote] = useState("")
  const isBlank = doc.tpl === "blank"
  const def = TEMPLATES[doc.tpl]
  const pageRef = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const hist = useRef<{ past: Doc[]; future: Doc[]; last: number }>({ past: [], future: [], last: 0 })
  const tipsSeen = useRef(new Set(P.tipsSeen))

  // change the document: kept for undo (one step per burst of typing), saved shortly after
  const set = useCallback((fn: (d: Doc) => void) => {
    setDoc(prev => {
      const next = clone(prev)
      fn(next)
      if (JSON.stringify(next) === JSON.stringify(prev)) return prev
      const h = hist.current, now = Date.now()
      if (now - h.last > 900) { h.past.push(prev); if (h.past.length > 60) h.past.shift() }
      h.last = now; h.future = []
      next.meta.example = false
      return next
    })
  }, [])
  const undo = () => { const h = hist.current; const p = h.past.pop(); if (p) { h.future.push(doc); setDoc(p) } }
  const redo = () => { const h = hist.current; const f = h.future.pop(); if (f) { h.past.push(doc); setDoc(f) } }

  // autosave
  const first = useRef(true)
  const pending = useRef<Doc | null>(null)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setSaved("saving")
    pending.current = doc
    const t = setTimeout(() => { pending.current = null; store.saveDoc(P.me.uid, P.id, pieceTitle(doc), doc).then(() => setSaved("saved")).catch(() => setSaved("error")) }, 700)
    return () => clearTimeout(t)
  }, [doc]) // eslint-disable-line react-hooks/exhaustive-deps
  // leaving the editor never drops the last few keystrokes
  useEffect(() => () => { const d = pending.current; if (d) { pending.current = null; void store.saveDoc(P.me.uid, P.id, pieceTitle(d), d).catch(() => {}) } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // keys: undo, redo, delete a selected block, escape
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("[contenteditable], input, textarea")
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo() }
      if (e.key === "Escape" && !typing) { setSel(null); setPost(false); setPicFor(null) }
      if ((e.key === "Delete" || e.key === "Backspace") && !typing && isBlank && sel && blocksOf(doc).some(r => r.id === sel)) { e.preventDefault(); const id = sel; set(d => removeBlock(d, id)); setSel(null) }
    }
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  })

  // the page fits the canvas
  useLayoutEffect(() => {
    const fit = () => {
      const a = area.current, pg = pageRef.current?.firstElementChild as HTMLElement | null
      if (!a || !pg) return
      const w = pg.offsetWidth, h = pg.offsetHeight
      setScale(Math.min(1, (a.clientWidth - 64) / w, (a.clientHeight - (a.querySelector(".rde-pages") ? 120 : 56)) / h))
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (area.current) ro.observe(area.current)
    const pg = pageRef.current?.firstElementChild
    if (pg) ro.observe(pg)
    return () => ro.disconnect()
  }, [doc.tpl, doc.mode, guideOpen, pg])

  const showTip = useCallback((id: TipId) => {
    if (tipsSeen.current.has(id)) return
    tipsSeen.current.add(id)
    setTip(id)
    P.onTipSeen(id)
  }, [P])
  useEffect(() => { if (doc.tpl === "blank") showTip("blank") }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const nPages = def.pages ? def.pages(doc) : 1
  const shown = useMemo(() => nPages > 1 ? { ...doc, f: { ...doc.f, _page: String(pg) } } : doc, [doc, pg, nPages])
  const ctx: PageCtx = useMemo(() => ({
    doc: shown, edit: true, set, sel, select: setSel, handle: P.me.handle, brand: P.me.brand, squads: P.squads,
    pickPic: (k: string) => setPicFor(k), tip: showTip, guide: (k: string) => setGuideKey(k),
    saveBlock: isBlank && P.onSaveBlock ? (id: string) => { const sb = liftBlock(doc, id); if (sb) { P.onSaveBlock!(sb); setNote("Saved. Find it under Saved blocks."); setTimeout(() => setNote(""), 3200) } } : undefined,
  }), [shown, set, sel, P.me, P.squads, showTip, isBlank, doc, P.onSaveBlock])

  const pals = def.palettes(doc.mode)
  const pal = pals[Math.min(doc.pal, pals.length - 1)]
  const squad = P.squads[team] ?? P.squads[0]
  const pitchKey = sel && doc.p[sel] ? sel : Object.keys(doc.p).find(k => mainType(doc.p[k].dots)) ?? Object.keys(doc.p)[0]
  const mainPitch = pitchKey
  const relayType = mainPitch ? mainType(doc.p[mainPitch]?.dots ?? []) : null
  const g = guideKey ? def.guide[guideKey] ?? def.guide[guideKey.replace(/:.*/, "")] : null
  const exampleText = g?.ex ? plain(def.example(doc.mode).f[g.ex]) : ""

  return (
    <div className="rde">
      <header className="rde-top">
        <button className="back" onClick={P.onBack}>← Report and Design</button>
        <b className="title">{editorTitle(doc)}</b>
        <span className={`saved ${saved}`}>{saved === "saved" ? "● Saved" : saved === "saving" ? "● Saving…" : "● Not saved: check your connection"}</span>
        <div className="grow" />
        {isBlank && <button className="pill" onClick={undo}>Undo</button>}
        {!isBlank && <span className="lbl">Look</span>}
        {!isBlank && <button className="round" aria-label="Previous palette" onClick={() => set(d => { d.pal = (d.pal - 1 + pals.length) % pals.length })}>−</button>}
        {!isBlank && <span className="sw" title={pal.name}>{[pal.acc, pal.bg, pal.pitch].map((c, i) => <i key={i} style={{ background: c }} />)}</span>}
        {!isBlank && <button className="round" aria-label="Next palette" onClick={() => set(d => { d.pal = (d.pal + 1) % pals.length })}>+</button>}
        {def.modes && def.modes.length > 1 && (
          <div className="mode">
            <button className="pill" onClick={() => setModeOpen(o => !o)}>Mode: {def.modes.find(m => m.id === doc.mode)?.name ?? def.modes[0].name}</button>
            {modeOpen && <div className="menu">{def.modes.map(m => <button key={m.id} className={m.id === doc.mode ? "on" : ""} onClick={() => { set(d => { d.mode = m.id; d.pal = 0 }); setModeOpen(false) }}>{m.name}</button>)}</div>}
          </div>
        )}
        {def.makes && P.onMake && <button className="pill make" onClick={() => P.onMake!(doc)}>{def.makes.label}</button>}
        {isBlank && P.onSaveTemplate && <button className="pill" onClick={() => { void P.onSaveTemplate!(doc).then(() => { setNote("Saved as your template. Find it under My templates."); setTimeout(() => setNote(""), 3600) }) }}>Save as my template</button>}
        <button className="post" onClick={() => { setSel(null); setPost(true) }}>Post</button>
      </header>

      <aside className="rde-left">
        {isBlank ? <BlockRail saved={P.savedBlocks ?? []} onDeleteSaved={i => P.onDeleteSaved?.(i)}
          onAdd={k => { const id = newBlockId(); set(d => { addBlock(d, k as Kind, pg, undefined, id) }); setSel(id) }}
          onAddSaved={sb => { const id = newBlockId(); set(d => { dropSaved(d, sb, pg, id) }); setSel(id) }} /> : <>
        <div className="tabs">
          {(["squad", "shots", "shapes"] as const).map(t => <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t === "squad" ? "Squad" : t === "shots" ? "Game Shots" : "Shapes"}</button>)}
        </div>
        {tab === "squad" && <SquadTray squad={squad} squads={P.squads} team={team} setTeam={setTeam} onFormation={mainPitch && relayType ? (f => set(d => { d.p[mainPitch].dots = relay(d.p[mainPitch].dots, f, relayType) })) : undefined} current={doc.f._formation} setCurrent={f => set(d => { d.f._formation = f })} />}
        {tab === "shots" && <ShotTray uid={P.me.uid} docId={P.id} onPick={src => { const k = (sel && doc.pics[sel] !== undefined) ? sel : firstPicKey(pageRef.current); if (k) { set(d => { d.pics[k] = { src, x: 0.5, y: 0.5, z: 1 } }); showTip("shot") } }} />}
        {tab === "shapes" && <ShapeTray onAdd={kind => {
          const k = (sel && doc.p[sel] ? sel : mainPitch)
          if (!k) return
          set(d => {
            const p = d.p[k]
            if (kind === "zone" || kind === "oval") p.zones.push({ id: newId(), x: 60, y: 14, w: 18, h: 22, shape: kind === "oval" ? "oval" : "rect", label: "" })
            if (kind === "label") p.tags.push({ id: newId(), x: 58, y: 10, text: "LABEL" })
            if (kind === "ball" || kind === "run") p.arrows.push({ id: newId(), kind, a: [50, 34], b: [66, 30], bend: 0 })
          })
          setSel(k)
        }} />}
        </>}
      </aside>

      <main className="rde-canvas" ref={area} onPointerDown={e => { if (e.target === e.currentTarget) setSel(null) }}>
        <div className="rde-pagewrap" ref={pageRef} style={{ transform: `scale(${scale})` }}>
          <Page ctx={ctx} />
        </div>
        {nPages > 1 && <nav className="rde-pages" aria-label="Pages">{Array.from({ length: nPages }, (_, i) => <button key={i} className={i === pg ? "on" : ""} onClick={() => { setSel(null); setPg(i) }}><b>{i + 1}</b>{def.pageNames?.[i] ?? `Page ${i + 1}`}</button>)}</nav>}
        {doc.hide.length > 0 && <button className="rde-back" onClick={() => set(d => { d.hide = [] })}>{doc.hide.length} deleted · Bring back</button>}
        {tip && !isBlank && <div className="rde-tip"><span>{TIPS[tip].text}</span><button onClick={() => setTip(null)}>Got it</button></div>}
        {note && <div className="rde-tip"><span>{note}</span></div>}
      </main>

      {isBlank ? <aside className="rde-right"><PagePanel doc={doc} set={set} tip={tip === "blank" ? TIPS.blank.text : null} onTip={() => setTip(null)} /></aside> : guideOpen ? (
        <aside className="rde-right">
          <div className="guide">
            <div className="gh"><span>GUIDE{g ? ` · ${g.title.toUpperCase()}` : ""}</span><button onClick={() => { setGuideOpen(false); try { localStorage.setItem("rd-guide", "0") } catch { /* fine */ } }}>Hide</button></div>
            {g ? <>
              <p className="gq">{g.q}</p>
              {exampleText && <blockquote>From the example, {def.exampleOf}: <i>“{exampleText}”</i></blockquote>}
            </> : <p className="gq dim">Click any block on the page to see its question and how the example answered it.</p>}
          </div>
          <div className="moves">
            <h5>THREE MOVES</h5>
            <p><b>Type.</b> Click any text on the page.</p>
            <p><b>Drag players.</b> From the squad onto the pitch.</p>
            <p><b>Drop a Game Shot.</b> Into a picture spot.</p>
          </div>
        </aside>
      ) : <button className="rde-guidetab" onClick={() => { setGuideOpen(true); try { localStorage.setItem("rd-guide", "1") } catch { /* fine */ } }}>Guide</button>}

      {post && <PostPanel doc={doc} set={set} page={() => pageRef.current?.firstElementChild as HTMLElement | null} title={pieceTitle(doc)} bg={pal.bg} ctx={ctx}
        onClose={() => setPost(false)} onPosted={() => showTip("post")} onFix={(el, at, id) => { setPost(false); if (at !== undefined && at !== pg) { setPg(at); setTimeout(() => { const pgEl = pageRef.current?.firstElementChild as HTMLElement | null; const it = pgEl ? readyCheck(pgEl, doc, def).find(x => !x.ok && x.id === id) : undefined; const e2 = it?.el; e2?.scrollIntoView({ block: "center" }); (e2?.closest("[data-blk]") as HTMLElement | null)?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); e2?.focus() }, 120); return } setTimeout(() => { el?.scrollIntoView({ block: "center" }); (el?.closest("[data-blk]") as HTMLElement | null)?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); el?.focus() }, 50) }} />}
      {picFor && <PicPicker uid={P.me.uid} docId={P.id} onClose={() => setPicFor(null)} onPick={src => {
        const k = picFor
        setPicFor(null)
        if (k.startsWith("face:")) set(d => { d.pics[k] = { src, x: 0.5, y: 0.5, z: 1 } })
        else set(d => { d.pics[k] = { src, x: 0.5, y: 0.5, z: 1 } })
        showTip("shot")
      }} />}
    </div>
  )
}

const firstPicKey = (root: HTMLElement | null) => root?.querySelector<HTMLElement>("[data-pic]")?.dataset.pic ?? null

/* ── left rail ── */
function SquadTray({ squad, squads, team, setTeam, onFormation, current, setCurrent }: { squad?: Squad; squads: Squad[]; team: number; setTeam: (n: number) => void; onFormation?: (f: string) => void; current?: string; setCurrent: (f: string) => void }) {
  if (!squad) return <p className="rde-empty">No squad for this piece. Type names straight onto the page.</p>
  const order = { GK: 0, DF: 1, MF: 2, FW: 3 }
  const men = [...squad.men].sort((a, b) => order[a.pos] - order[b.pos])
  return (
    <div className="squad">
      {onFormation && <div className="forms">{FORMATIONS.slice(0, 3).map(f => <button key={f.name} className={current === f.name ? "on" : ""} onClick={() => { onFormation(f.name); setCurrent(f.name) }}>{f.name}</button>)}
        <select className={FORMATIONS.slice(3).some(f => f.name === current) ? "on" : ""} value={FORMATIONS.slice(3).some(f => f.name === current) ? current : ""} onChange={e => { if (e.target.value) { onFormation(e.target.value); setCurrent(e.target.value) } }} aria-label="More formations" title="More formations"><option value="">⋯</option>{FORMATIONS.slice(3).map(f => <option key={f.name}>{f.name}</option>)}</select>
      </div>}
      <div className="sh"><span>{squad.team.toUpperCase()} · SQUAD</span>{squads.length > 1 && <button onClick={() => setTeam((team + 1) % squads.length)}>{SHORT_TEAM(squads[(team + 1) % squads.length].team)} →</button>}</div>
      <div className="list">
        {men.map(m => (
          <div key={m.name} className={`man${m.out ? " out" : ""}`} draggable={!m.out}
            onDragStart={e => { e.dataTransfer.setData("text/rd-man", JSON.stringify({ name: m.name, num: m.num })); e.dataTransfer.effectAllowed = "copy" }}>
            <i className={m.pos === "GK" ? "gk" : ""} style={m.pos === "GK" ? undefined : { background: squad.colour }} />
            <span className="pos">{m.pos}</span><span className="nm">{m.name}</span>{m.out && <span className="o">OUT</span>}
          </div>
        ))}
      </div>
      <p className="rde-hint">Drag a name onto a player to swap him, or onto open grass to add one.</p>
    </div>
  )
}

function ShotTray({ uid, docId, onPick }: { uid: string; docId: string; onPick: (src: string) => void }) {
  const [shots, setShots] = useState<{ id: string; name: string; src: string }[] | null>(null)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => { store.listShots(uid).then(setShots).catch(() => setShots([])) }, [uid])
  return (
    <div className="shots">
      <button className="up" onClick={() => file.current?.click()}>From your computer</button>
      <input ref={file} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) onPick(await store.uploadPic(uid, docId, f)); e.target.value = "" }} />
      <div className="sh"><span>YOUR LIVE ANALYSIS LIBRARY</span></div>
      {shots === null ? <p className="rde-empty">Loading…</p> : shots.length === 0 ? <p className="rde-empty">No Game Shots yet. Make one in Live Game Analysis, or add a picture from your computer.</p> :
        <div className="grid">{shots.map(s => <ShotThumb key={s.id} s={s} onPick={onPick} />)}</div>}
      <p className="rde-hint">Drag a Game Shot onto a picture spot on the page.</p>
    </div>
  )
}
function ShotThumb({ s, onPick }: { s: { id: string; name: string; src: string }; onPick: (src: string) => void }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => { store.resolvePic(s.src).then(setUrl) }, [s.src])
  return (
    <button className="shot" draggable onDragStart={e => e.dataTransfer.setData("text/rd-shot", s.src)} onClick={() => onPick(s.src)} title={s.name}>
      {url ? <img src={url} alt="" /> : <span />}<em>{s.name}</em>
    </button>
  )
}

function ShapeTray({ onAdd }: { onAdd: (k: "zone" | "oval" | "label" | "ball" | "run") => void }) {
  const items: { k: "zone" | "oval" | "label" | "ball" | "run"; name: string; pic: string }[] = [
    { k: "zone", name: "Zone", pic: "▭" }, { k: "oval", name: "Oval zone", pic: "◯" }, { k: "label", name: "Label", pic: "Aa" },
    { k: "ball", name: "Ball", pic: "→" }, { k: "run", name: "Run", pic: "⇢" },
  ]
  return (
    <div className="shapes">
      <div className="grid">{items.map(i => <button key={i.k} onClick={() => onAdd(i.k)}><b>{i.pic}</b><span>{i.name}</span></button>)}</div>
      <p className="rde-hint">Adds to the selected pitch. Drag it into place; tap it to label, curve or delete.</p>
    </div>
  )
}

/* ── Game Shot picker (double-click a picture spot, or "Add a photo") ── */
function PicPicker({ uid, docId, onPick, onClose }: { uid: string; docId: string; onPick: (src: string) => void; onClose: () => void }) {
  return (
    <div className="rde-modal" onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="box">
        <div className="bh"><b>Add a picture</b><button onClick={onClose}>Close</button></div>
        <ShotTray uid={uid} docId={docId} onPick={onPick} />
      </div>
    </div>
  )
}

/* ── Post: ready check, then export ── */
function PostPanel({ doc, set, page, title, bg, ctx, onClose, onPosted, onFix }: { doc: Doc; set: (fn: (d: Doc) => void) => void; page: () => HTMLElement | null; title: string; bg: string; ctx: PageCtx; onClose: () => void; onPosted: () => void; onFix: (el?: HTMLElement | null, page?: number, id?: string) => void }) {
  const def = TEMPLATES[doc.tpl]
  const [items, setItems] = useState<(CheckItem & { at?: number })[]>([])
  const [fmt, setFmt] = useState<"x" | "ig" | "pdf">(def.pages && def.pages(doc) > 1 ? "pdf" : "x")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [shareNote, setShareNote] = useState("")
  const own = doc.tpl === "blank"
  const exportRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const n = def.pages ? def.pages(doc) : 1
    if (n <= 1) { const el = page(); if (el) setItems(readyCheck(el, doc, def)); return }
    // more than one page: check every page (the offscreen copies), and say which page needs the fix
    const t = setTimeout(() => {
      const all = [...(exportRef.current?.querySelectorAll<HTMLElement>(".rd-page") ?? [])].map(e => readyCheck(e, doc, def))
      if (!all.length) return
      setItems(all[0].map((first, j) => {
        let bad = all.findIndex(r => !r[j].ok)
        if (bad < 0) return first
        // the source line is one field: point at the page that holds it
        if (first.id === "source" && def.source) { const at = [...(exportRef.current?.querySelectorAll<HTMLElement>(".rd-page") ?? [])].findIndex(e => e.querySelector(`[data-f="${def.source}"]`)); if (at >= 0) bad = at }
        const r = all[bad][j]
        const asks = first.id === "questions" ? all.reduce((s, x) => s + (Number(x[j].text.match(/^\d+/)?.[0]) || 0), 0) : 0
        const text = first.id === "questions" ? `${asks} block${asks === 1 ? "" : "s"} still show${asks === 1 ? "s" : ""} the question` : r.text
        return { ...r, text: `${text} · page ${bad + 1}`, at: bad }
      }))
    }, 80)
    return () => clearTimeout(t)
  }, [doc]) // eslint-disable-line react-hooks/exhaustive-deps
  const allOk = items.every(i => i.ok)
  const go = async () => {
    setBusy(true); setErr("")
    try {
      await new Promise(r => setTimeout(r, 60))
      const el = exportRef.current?.querySelectorAll<HTMLElement>(".rd-page")
      if (!el?.length) throw new Error("no page")
      // X and Instagram: the page is widened to 4:5 on its own paper (edge stripes stay on the edge), nothing cropped
      const frame = fmt !== "pdf" && !own
      const canvases: HTMLCanvasElement[] = []
      for (const e of [...el]) {
        const w0 = e.offsetWidth, h0 = e.offsetHeight
        if (frame && h0 * 0.8 > w0) e.style.width = Math.ceil(h0 * 0.8) + "px"
        canvases.push(await pageCanvas(e, bg))
        e.style.width = w0 + "px"
      }
      if (fmt === "pdf") await downloadPdf(canvases, fileName(title, "pdf"))
      else canvases.forEach((c, i) => download(own ? fitInto(c, 1080, Math.round((1080 * c.height) / c.width), bg) : fitInto(c, 1080, 1350, bg), fileName(title + (canvases.length > 1 ? ` ${i + 1}` : ""), "png")))
      onPosted()
    } catch { setErr("The picture didn't render. Try again.") }
    setBusy(false)
  }
  const exportCtx: PageCtx = { ...ctx, edit: false, sel: null }
  const pages = def.pages ? def.pages(doc) : 1
  return (<>
    <div className="rde-modal" onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="box post">
        <div className="bh"><b>Ready to post</b><button onClick={onClose}>Close</button></div>
        <ul className="check">{items.map(i => <li key={i.id} className={i.ok ? "ok" : "no"}><i>{i.ok ? "✓" : "!"}</i><span>{i.text}</span>{!i.ok && <button onClick={() => onFix(i.el, i.at, i.id)}>Fix</button>}</li>)}</ul>
        <h5>Export for</h5>
        <div className="fmts">
          <button className={fmt === "x" ? "on" : ""} onClick={() => setFmt("x")}>{own ? `PNG · ${(SIZES[doc.mode] ?? SIZES.x).name}` : "X · 4:5"}</button>
          {!own && <button className={fmt === "ig" ? "on" : ""} onClick={() => setFmt("ig")}>Instagram</button>}
          <button className={fmt === "pdf" ? "on" : ""} onClick={() => setFmt("pdf")}>PDF</button>
        </div>
        <label className="mw"><input type="checkbox" checked={doc.meta.madeWith !== false} onChange={e => set(d => { d.meta.madeWith = e.target.checked })} /> Small “made with PitchStudio” line</label>
        {err && <p className="err">{err}</p>}
        <button className="go" disabled={busy} onClick={go}>{busy ? "Making your picture…" : allOk ? "Post" : "Post anyway"}</button>
        <p className="note">{fmt === "pdf" ? `PDF · ${pages} page${pages > 1 ? "s" : ""} in one file` : own ? `PNG · 1080 × ${(SIZES[doc.mode] ?? SIZES.x).h}${pages > 1 ? `, one picture per slide (${pages})` : ""}` : "PNG · 1080 × 1350, the whole page on its own background"}</p>
        <button className="share" onClick={async () => {
          try {
            const t = await encodeShare(doc, ctx.handle, ctx.brand)
            const url = `${location.origin}/r#${t}`
            if (url.length > MAX_LINK) { setShareNote("This page is too big to carry in a link. Post it as a picture or PDF instead."); return }
            await navigator.clipboard.writeText(url)
            setShareNote("Link copied. Pictures stay private, so their spots show empty for whoever opens it.")
          } catch { setShareNote("Couldn't copy the link. Try again.") }
        }}>Share link + Remix</button>
        {shareNote && <p className="note sn">{shareNote}</p>}
      </div>
    </div>
    {/* the pages that get exported sit outside the modal, so none of its styles reach them */}
    <div ref={exportRef} className="rde-offscreen" aria-hidden>
      {Array.from({ length: pages }, (_, i) => <Page key={i} ctx={{ ...exportCtx, doc: pages > 1 ? { ...doc, f: { ...doc.f, _page: String(i) } } : doc }} exporting />)}
    </div>
  </>)
}

export const brandVars = (b: BrandLite) => ({ "--brand": b.color })
export { palVars }
