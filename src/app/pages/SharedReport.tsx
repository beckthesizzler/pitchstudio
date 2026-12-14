import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { Page, PAGE_CSS } from "../rd/page"
import { TEMPLATES } from "../rd/tpl"
import { decodeShare, type Shared } from "../rd/share"
import * as store from "../rd/store"
import { clone } from "../rd/model"
import { pieceTitle } from "../rd/Editor"
import type { PageCtx } from "../rd/ctx"
import { Mark } from "../brand/Mark"

/* A shared Report and Design page ("/r#…"): open to anyone, signed in or not. The page is read-only, with the creator's
   brand. Remix copies it into your own Library (signing up first if you have no studio yet). */

const noop = () => {}
const uuid = () => (crypto as any).randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)

export default function SharedReportPage() {
  const navigate = useNavigate()
  const [s, setS] = useState<Shared | null | "missing">(null)
  const [me, setMe] = useState<store.Me | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")
  const [w, setW] = useState(() => (typeof window === "undefined" ? 1200 : window.innerWidth))
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let off = false
    const read = () => { decodeShare(location.hash).then(r => { if (!off) setS(r ?? "missing") }) }
    read(); window.addEventListener("hashchange", read)
    store.me().then(m => { if (!off) setMe(m) }).catch(() => {})
    const on = () => setW(window.innerWidth)
    window.addEventListener("resize", on)
    return () => { off = true; window.removeEventListener("resize", on); window.removeEventListener("hashchange", read) }
  }, [])
  const doc = s && s !== "missing" ? s.doc : null
  useEffect(() => { if (doc) document.title = `${pieceTitle(doc)} · PitchStudio`; return () => { document.title = "PitchStudio" } }, [doc])
  const ctx: PageCtx | null = useMemo(() => s && s !== "missing" ? { doc: s.doc, edit: false, set: noop, sel: null, select: noop, handle: s.handle, brand: s.brand, squads: [], pickPic: noop, tip: noop, guide: noop } : null, [s])

  const remix = async () => {
    if (!doc) return
    if (!me) { navigate("/signup"); return }
    setBusy(true); setNote("")
    try {
      const d = clone(doc); d.binnedAt = null; d.meta.example = false
      const id = uuid()
      await store.saveDoc(me.uid, id, `Remix · ${pieceTitle(doc)}`, d)
      navigate(`/report?open=${id}`)
    } catch { setNote("Couldn't make your copy. Check your connection and try again."); setBusy(false) }
  }

  const bg = "#0e0f12"
  if (s === null) return <div style={{ minHeight: "100vh", background: bg }} />
  if (s === "missing" || !doc || !ctx) return (
    <div style={{ minHeight: "100vh", background: bg, color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center", fontFamily: "Inter, system-ui, sans-serif" }}>
      <Mark size={36} />
      <h1 style={{ fontSize: 28, margin: 0 }}>This link doesn't open a page</h1>
      <p style={{ color: "#b4b5be", maxWidth: 420, margin: 0, lineHeight: 1.5 }}>It may have been cut short when it was pasted. Ask the creator to copy it again.</p>
      <button onClick={() => navigate("/")} style={{ height: 44, padding: "0 22px", borderRadius: 99, border: 0, background: "#d8f34a", color: "#0e0f12", font: "700 15px Inter, system-ui, sans-serif", cursor: "pointer" }}>Go to PitchStudio</button>
    </div>
  )
  const def = TEMPLATES[doc.tpl]
  const pages = def?.pages ? def.pages(doc) : 1
  const pw = def ? def.width(doc) : 1080
  const scale = Math.min(1, (Math.min(w, 760) - 32) / pw)
  return (
    <div style={{ minHeight: "100vh", background: bg, color: "#fff", fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{PAGE_CSS}</style>
      <header style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 24px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <Mark size={28} />
        <b style={{ fontSize: 16 }}>{pieceTitle(doc)}</b>
        <span style={{ color: "#9a9ba3", fontSize: 14 }}>by @{s.handle}</span>
        <div style={{ flex: 1 }} />
        <button disabled={busy} onClick={() => void remix()} style={{ height: 42, padding: "0 22px", borderRadius: 99, border: 0, background: "#d8f34a", color: "#0e0f12", font: "700 15px Inter, system-ui, sans-serif", cursor: "pointer" }}>{me ? "Remix" : "Sign up to Remix"}</button>
      </header>
      <main ref={box} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, padding: "32px 16px 64px" }}>
        {Array.from({ length: pages }, (_, i) => {
          const c = pages > 1 ? { ...ctx, doc: { ...doc, f: { ...doc.f, _page: String(i) } } } : ctx
          return <div key={i} style={{ width: pw * scale, overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,0.5)", borderRadius: 4 }}>
            <div style={{ width: pw, transform: `scale(${scale})`, transformOrigin: "top left" }}><SizedPage ctx={c} scale={scale} /></div>
          </div>
        })}
        {note && <p style={{ color: "#ff8a80", margin: 0 }}>{note}</p>}
        <p style={{ color: "#8b8c94", fontSize: 13, margin: 0, textAlign: "center", maxWidth: 480, lineHeight: 1.5 }}>Pictures stay with their creator, so their spots are empty here. Remix gives you your own copy to change.</p>
      </main>
    </div>
  )
}

/** The page at its own size, with the outer box shrunk to match so there is no empty space under it */
function SizedPage({ ctx, scale }: { ctx: PageCtx; scale: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current, p = el?.parentElement?.parentElement
    if (!el || !p) return
    const fit = () => { p.style.height = Math.ceil(el.offsetHeight * scale) + "px" }
    const ro = new ResizeObserver(fit); ro.observe(el); fit()
    return () => ro.disconnect()
  }, [scale, ctx])
  return <div ref={ref}><Page ctx={ctx} /></div>
}
