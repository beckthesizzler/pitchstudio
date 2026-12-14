import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { Thumb } from "./Thumb"
import { TEMPLATES } from "./tpl"
import type { Doc, Door, TplId } from "./model"
import type * as store from "./store"
import { COND, INTER, MONO } from "./tokens"

/* All templates: every default template shown at once on its finished example, grouped by door.
   Click a picture to see it full size (with its modes, pages and looks); "Start from this" opens it in the editor. */

type Entry = { id: TplId; mode?: string; name: string; mins: string }
type DoorRow = { id: Door; title: string; key: string; color: string; ink: string; tpls: Entry[] }

/** A page drawn to fit inside a box, whole: never cropped */
function Fit({ doc, w, h, me }: { doc: Doc; w: number; h: number; me: store.Me }) {
  const def = TEMPLATES[doc.tpl]
  const box = useRef<HTMLDivElement>(null)
  const [tw, setTw] = useState(w)
  useLayoutEffect(() => {
    setTw(w)
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const inner = el.firstElementChild as HTMLElement | null
      if (!inner || !def) return
      const pageH = (inner.offsetHeight / (inner.offsetWidth || 1)) // height per pixel of width
      const fitW = Math.min(w, h / pageH)
      setTw(t => (Math.abs(t - fitW) > 1 ? fitW : t))
    })
    ro.observe(el.firstElementChild as Element ?? el)
    return () => ro.disconnect()
  }, [doc, w, h]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} className="gl-fit" style={{ width: w, height: h }}><Thumb doc={doc} w={tw} handle={me.handle} brand={me.brand} /></div>
}

const exampleOf = (e: Entry, mode?: string, page = 0, pal = 0): Doc | null => {
  const def = TEMPLATES[e.id]
  if (!def) return null
  const d = def.example(mode ?? e.mode ?? def.modes?.[0]?.id ?? "")
  d.pal = pal
  if (def.pages && def.pages(d) > 1) d.f = { ...d.f, _page: String(page) }
  return d
}

function Card({ e, door, me, onOpen, onStart }: { e: Entry; door: DoorRow; me: store.Me; onOpen: (e: Entry, mode?: string) => void; onStart: (d: Doc) => void }) {
  const def = TEMPLATES[e.id]
  const modes = !e.mode && def?.modes && def.modes.length > 1 ? def.modes : null
  const [mode, setMode] = useState(modes?.[0].id)
  const doc = useMemo(() => exampleOf(e, mode), [e, mode])
  const pages = def?.pages && doc ? def.pages(doc) : 1
  if (!def || !doc) return (
    <div className="gl-card soon">
      <div className="pv"><span>Arrives in the next preview</span></div>
      <div className="nm"><b>{e.name}</b><span>{e.mins}</span></div>
    </div>
  )
  return (
    <div className="gl-card">
      <div className="pv" role="button" tabIndex={0} onClick={() => onOpen(e, mode)} onKeyDown={ev => { if (ev.key === "Enter") onOpen(e, mode) }} aria-label={`See ${e.name} full size`} style={{ ["--door" as string]: door.color }}>
        <Fit doc={doc} w={244} h={300} me={me} />
        <span className="zoom">See full size</span>
        {pages > 1 && <span className="pg">{pages} pages</span>}
      </div>
      <div className="nm"><b>{e.name}</b><span>{e.mins}</span></div>
      {modes && <div className="modes">{modes.map(m => <button key={m.id} className={m.id === mode ? "on" : ""} onClick={() => setMode(m.id)}>{m.name}</button>)}</div>}
      <button className="start" onClick={() => { const d = exampleOf(e, mode); if (d) { delete d.f._page; onStart(d) } }}>Start from this</button>
    </div>
  )
}

function Big({ e, mode0, me, onClose, onStart }: { e: Entry; mode0?: string; me: store.Me; onClose: () => void; onStart: (d: Doc) => void }) {
  const def = TEMPLATES[e.id]
  const modes = !e.mode && def.modes && def.modes.length > 1 ? def.modes : null
  const [mode, setMode] = useState(mode0)
  const [page, setPage] = useState(0)
  const [pal, setPal] = useState(0)
  const doc = useMemo(() => exampleOf(e, mode, page, pal)!, [e, mode, page, pal])
  const pals = def.palettes(doc.mode)
  const pages = def.pages ? def.pages(doc) : 1
  const [vh, setVh] = useState(() => window.innerHeight)
  useEffect(() => {
    const on = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); if (pages > 1 && ev.key === "ArrowRight") setPage(p => Math.min(pages - 1, p + 1)); if (pages > 1 && ev.key === "ArrowLeft") setPage(p => Math.max(0, p - 1)) }
    const rs = () => setVh(window.innerHeight)
    window.addEventListener("keydown", on); window.addEventListener("resize", rs)
    return () => { window.removeEventListener("keydown", on); window.removeEventListener("resize", rs) }
  }, [pages, onClose])
  return (
    <div className="gl-big" onPointerDown={ev => { if (ev.target === ev.currentTarget) onClose() }}>
      <div className="stage"><Fit doc={doc} w={760} h={vh - 96} me={me} /></div>
      <aside>
        <button className="x" onClick={onClose}>Close</button>
        <h2>{e.name}</h2>
        <p className="mins">{e.mins}{def.exampleOf ? ` · example: ${def.exampleOf}` : ""}</p>
        {modes && <><h5>MODE</h5><div className="chips">{modes.map(m => <button key={m.id} className={m.id === mode ? "on" : ""} onClick={() => { setMode(m.id); setPal(0) }}>{m.name}</button>)}</div></>}
        {pages > 1 && <><h5>PAGES</h5><div className="chips">{Array.from({ length: pages }, (_, i) => <button key={i} className={i === page ? "on" : ""} onClick={() => setPage(i)}>{i + 1} {def.pageNames?.[i] ?? ""}</button>)}</div></>}
        <h5>LOOK</h5>
        <div className="pals">{pals.map((p, i) => <button key={p.name} className={i === pal ? "on" : ""} onClick={() => setPal(i)} title={p.name}><span>{[p.acc, p.bg, p.pitch].map((c, j) => <i key={j} style={{ background: c }} />)}</span>{p.name}</button>)}</div>
        <button className="rdh-btn go" onClick={() => { const d = exampleOf(e, mode, 0, pal)!; delete d.f._page; onStart(d) }}>Start from this</button>
        <p className="note">It opens on this example. Change the words, players and pictures to make it yours.</p>
      </aside>
    </div>
  )
}

export function Gallery({ doors, me, onStart }: { doors: DoorRow[]; me: store.Me; onStart: (d: Doc) => void }) {
  const navigate = useNavigate()
  const [only, setOnly] = useState<Door | "all">("all")
  const [big, setBig] = useState<{ e: Entry; mode?: string } | null>(null)
  const total = doors.reduce((s, d) => s + d.tpls.length, 0)
  const shown = doors.filter(d => only === "all" || d.id === only)
  return (
    <div className="gl">
      <button className="sd-back" onClick={() => navigate("/report")}>← Report and Design</button>
      <div className="gl-head">
        <div>
          <h1>ALL {total} TEMPLATES</h1>
          <p>Every template on its finished example. Pick one and make it yours.</p>
        </div>
        <div className="gl-filter" role="tablist">
          <button className={only === "all" ? "on" : ""} onClick={() => setOnly("all")}>All</button>
          {doors.map(d => <button key={d.id} className={only === d.id ? "on" : ""} onClick={() => setOnly(d.id)}><i style={{ background: d.color }} />{d.title.charAt(0) + d.title.slice(1).toLowerCase()}</button>)}
        </div>
      </div>
      {shown.map(d => (
        <section key={d.id} className="gl-door">
          <header><span className="tag" style={{ background: d.color, color: d.ink }}>{d.title}</span><b>{d.key}</b><em>{d.tpls.length} templates</em><div className="grow" /><button onClick={() => navigate(`/report?new=${d.id}`)}>Start with {d.id === "match" ? "a game" : d.id === "player" ? "a player" : "an idea"} →</button></header>
          <div className="gl-grid">{d.tpls.map(e => <Card key={e.id + (e.mode ?? "")} e={e} door={d} me={me} onOpen={(x, mode) => setBig({ e: x, mode })} onStart={onStart} />)}</div>
        </section>
      ))}
      {big && <Big e={big.e} mode0={big.mode} me={me} onClose={() => setBig(null)} onStart={onStart} />}
    </div>
  )
}

export const GALLERY_CSS = `
.gl { max-width: 1240px; margin: 0 auto; padding: 10px 44px 80px 64px; box-sizing: border-box; color: #fff; }
.gl-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 30px; margin-top: 18px; }
.gl-head h1 { font: 800 52px/1 ${COND}; margin: 0; letter-spacing: 0.3px; }
.gl-head p { font-size: 18px; color: #b6b7bd; margin: 12px 0 0; }
.gl-filter { display: flex; gap: 6px; padding: 4px; background: #16171b; border: 1px solid rgba(255,255,255,0.09); border-radius: 99px; flex: none; }
.gl-filter button { display: inline-flex; align-items: center; gap: 8px; border: 0; background: transparent; color: #b6b7bd; font: 600 14px ${INTER}; padding: 8px 16px; border-radius: 99px; cursor: pointer; }
.gl-filter button i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.gl-filter button:hover { color: #fff; }
.gl-filter button.on { background: #f4f4f1; color: #0e0f12; }
.gl-door { margin-top: 44px; }
.gl-door header { display: flex; align-items: center; gap: 14px; padding-bottom: 14px; border-bottom: 1px solid rgba(255,255,255,0.09); }
.gl-door header .tag { font: 800 22px/1 ${COND}; padding: 7px 12px 6px; border-radius: 6px; letter-spacing: 0.3px; }
.gl-door header b { font-size: 17px; }
.gl-door header em { font: 500 12px ${MONO}; color: #8b8c94; font-style: normal; letter-spacing: 1px; }
.gl-door header .grow { flex: 1; }
.gl-door header button { background: none; border: 0; color: #d8f34a; font: 600 15px ${INTER}; cursor: pointer; }
.gl-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; margin-top: 20px; }
.gl-card { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.gl-card .pv { position: relative; height: 340px; border-radius: 14px; background: #202127; border: 1px solid rgba(255,255,255,0.07); display: flex; align-items: center; justify-content: center; cursor: zoom-in; padding: 0; overflow: hidden; transition: border-color 0.15s, transform 0.15s; }
.gl-card .pv::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 4px; background: var(--door); opacity: 0.9; }
.gl-card .pv:hover { border-color: rgba(216,243,74,0.6); transform: translateY(-2px); }
.gl-fit { display: flex; align-items: center; justify-content: center; }
.gl-fit > div { box-shadow: 0 0 0 1px rgba(255,255,255,0.1), 0 10px 28px rgba(0,0,0,0.5); border-radius: 2px; }
.gl-card .pv .zoom { position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); background: rgba(14,15,18,0.86); color: #fff; font: 600 12px ${INTER}; padding: 6px 12px; border-radius: 99px; opacity: 0; transition: opacity 0.15s; white-space: nowrap; }
.gl-card .pv:hover .zoom { opacity: 1; }
.gl-card .pv .pg { position: absolute; top: 14px; right: 12px; background: #d8f34a; color: #0e0f12; font: 700 11px ${MONO}; padding: 3px 8px; border-radius: 99px; letter-spacing: 0.5px; }
.gl-card .nm { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.gl-card .nm b { font-size: 17px; }
.gl-card .nm span { font: 500 12px ${MONO}; color: #d8f34a; white-space: nowrap; }
.gl-card .modes { display: flex; flex-wrap: wrap; gap: 6px; }
.gl-card .modes button { border: 1px solid rgba(255,255,255,0.16); background: transparent; color: #b6b7bd; font: 600 12px ${INTER}; padding: 4px 10px; border-radius: 99px; cursor: pointer; }
.gl-card .modes button.on { background: #f4f4f1; border-color: #f4f4f1; color: #0e0f12; }
.gl-card .start { align-self: flex-start; margin-top: auto !important; height: 36px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.22); background: transparent; color: #fff; font: 600 14px ${INTER}; padding: 0 16px; cursor: pointer; margin-top: 2px; }
.gl-card .start:hover { background: #d8f34a; border-color: #d8f34a; color: #0e0f12; }
.gl-card.soon .pv { cursor: default; border: 1.5px dashed rgba(255,255,255,0.16); background: transparent; color: #8b8c94; font-size: 14px; font-weight: 600; }
.gl-card.soon .pv:hover { transform: none; }
.gl-card.soon .nm b { color: #8b8c94; }
.gl-big { position: fixed; inset: 0; z-index: 60; background: rgba(8,9,11,0.9); display: flex; align-items: center; justify-content: center; gap: 36px; padding: 48px; box-sizing: border-box; }
.gl-big .stage { flex: none; }
.gl-big aside { width: 300px; flex: none; align-self: center; background: #16171b; border: 1px solid rgba(255,255,255,0.09); border-radius: 16px; padding: 24px; position: relative; }
.gl-big aside .x { position: absolute; right: 16px; top: 16px; background: none; border: 0; color: #9a9ba3; font: 600 14px ${INTER}; cursor: pointer; }
.gl-big aside h2 { font: 800 34px/1 ${COND}; margin: 0; padding-right: 50px; }
.gl-big aside .mins { font-size: 14px; color: #9a9ba3; margin: 8px 0 0; }
.gl-big aside h5 { font: 500 11px ${MONO}; letter-spacing: 2px; color: #8b8c94; margin: 20px 0 8px; }
.gl-big aside .chips { display: flex; flex-wrap: wrap; gap: 6px; }
.gl-big aside .chips button { border: 1px solid rgba(255,255,255,0.16); background: transparent; color: #d0d1d6; font: 600 13px ${INTER}; padding: 6px 11px; border-radius: 99px; cursor: pointer; text-align: left; }
.gl-big aside .chips button.on { background: #f4f4f1; border-color: #f4f4f1; color: #0e0f12; }
.gl-big aside .pals { display: flex; flex-direction: column; gap: 6px; }
.gl-big aside .pals button { display: flex; align-items: center; gap: 10px; border: 1px solid rgba(255,255,255,0.1); background: transparent; color: #d0d1d6; font: 600 14px ${INTER}; padding: 7px 10px; border-radius: 10px; cursor: pointer; }
.gl-big aside .pals button.on { border-color: #d8f34a; color: #fff; }
.gl-big aside .pals span { display: inline-flex; }
.gl-big aside .pals i { width: 16px; height: 16px; border-radius: 50%; display: inline-block; border: 1.5px solid #16171b; margin-left: -4px; }
.gl-big aside .pals i:first-child { margin-left: 0; }
.gl-big aside .go { width: 100%; margin-top: 24px; }
.gl-big aside .note { font-size: 13px; color: #8b8c94; margin: 10px 0 0; line-height: 1.45; }
`
