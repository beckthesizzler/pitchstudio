import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"
import { blankDoc, newId, type Doc, type Dot } from "./model"
import { TEMPLATES } from "./tpl"
import { Thumb } from "./Thumb"
import * as store from "./store"
import { COND, INTER, MONO } from "./tokens"

/* "OR START FROM" on the home: your own notes, one of your boards, a Game Shot, or a template you made. Each one
   opens a template with your material already in it. */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Your notes become an Article: the first short line is the headline, the next paragraphs fill the first two paragraphs */
export function articleFromNotes(text: string): Doc {
  const paras = text.replace(/\r/g, "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  const parts = paras.length > 1 ? paras : text.replace(/\r/g, "").split("\n").map(p => p.trim()).filter(Boolean)
  const d = blankDoc("article"); d.mode = "shots"
  let rest = parts
  if (rest.length > 1 && rest[0].length <= 110 && !/[.!?]$/.test(rest[0])) { d.f.head = esc(rest[0]); rest = rest.slice(1) }
  const html = (p: string) => esc(p).replace(/\n/g, "<br>")
  if (rest[0]) d.f.p1 = html(rest[0])
  if (rest[1]) d.f.p2 = rest.slice(1).map(html).join("<br><br>")
  return d
}

/** A board of yours becomes a Two-State: your home pieces on the first pitch, your away pieces on the second */
export function twoStateFromBoard(title: string, cd: any): Doc {
  const d = blankDoc("twoState", "formations")
  const st = cd?.settings ?? {}
  const list: any[] = Array.isArray(cd?.players) ? cd.players.filter((p: any) => (!p.kind || p.kind === "player") && !p.ghost) : []
  const side = (p: any) => p.team ?? (st.awayColor && p.bg === st.awayColor && p.bg !== st.homeColor ? "away" : "home")
  const dots = (which: string): Dot[] => list.filter(p => side(p) === which).slice(0, 11).map(p => ({
    id: newId(), t: "w", name: String(p.name || p.num || "").slice(0, 14),
    x: Math.max(2, Math.min(103, (Number(p.x) / 1050) * 105)), y: Math.max(2, Math.min(66, (Number(p.y) / 680) * 68)),
  }) as Dot)
  d.f.head = esc(title.slice(0, 60))
  d.f.series = "FORMATIONS"; d.f.cat = "TEAM ANALYSIS · SHAPES"
  if (st.homeFormation) d.f.t1 = esc(String(st.homeFormation))
  if (st.awayFormation) d.f.t2 = esc(String(st.awayFormation))
  d.p.p1 = { dots: dots("home"), arrows: [], zones: [], tags: [] }
  d.p.p2 = { dots: dots("away"), arrows: [], zones: [], tags: [] }
  d.f.lg1 = "Your key"; d.rows.legend = [{ t: "dot", c: "cb", k: "lg1" }, { t: "line", k: "lg2" }, { t: "dotted", k: "lg3" }]
  d.f.lg2 = "Reach: passes to teammates"; d.f.lg3 = "Movement"
  return d
}

type Board = { id: string; title: string; updated_at: string }
type Shot = { id: string; name: string; src: string }

export function StartFrom({ kind, me, onClose, onCreate }: { kind: "notes" | "board" | "shot"; me: store.Me; onClose: () => void; onCreate: (d: Doc) => void }) {
  const [text, setText] = useState("")
  const [boards, setBoards] = useState<Board[] | null>(null)
  const [shots, setShots] = useState<Shot[] | null>(null)
  const [imgs, setImgs] = useState<Record<string, string | null>>({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")

  useEffect(() => {
    if (kind === "board") {
      ;(supabase as any).from("boards").select("id, title, updated_at").eq("user_id", me.uid).order("updated_at", { ascending: false }).limit(40)
        .then(({ data, error }: any) => { if (error) setErr("Couldn't load your boards. Check your connection."); setBoards(data ?? []) })
    }
    if (kind === "shot") store.listShots(me.uid).then(setShots).catch(() => { setErr("Couldn't load your Game Shots. Check your connection."); setShots([]) })
  }, [kind, me.uid])
  useEffect(() => {
    let off = false
    for (const s of shots ?? []) store.resolvePic(s.src).then(u => { if (!off) setImgs(m => ({ ...m, [s.id]: u })) })
    return () => { off = true }
  }, [shots])

  const pickBoard = async (b: Board) => {
    setBusy(true); setErr("")
    const { data, error } = await (supabase as any).from("boards").select("canvas_data, title").eq("id", b.id).eq("user_id", me.uid).maybeSingle()
    setBusy(false)
    if (error || !data) { setErr("Couldn't open that board."); return }
    onCreate(twoStateFromBoard(String(data.title || b.title || ""), data.canvas_data))
  }
  const pickShot = (s: Shot) => {
    const d = TEMPLATES.article.example("shots")
    d.pics.gs1 = { src: s.src, x: 0.5, y: 0.5, z: 1 }
    d.meta.example = false
    onCreate(d)
  }

  const title = kind === "notes" ? "Paste your notes" : kind === "board" ? "One of my boards" : "A Game Shot"
  return (
    <div className="rde-modal" onClick={onClose}>
      <div className="box sf" onClick={e => e.stopPropagation()}>
        <div className="bh"><b>{title}</b><button onClick={onClose}>Close</button></div>
        {kind === "notes" && <>
          <p className="sf-t">Paste what you have written. The first short line becomes the headline and the next paragraphs fill the first two paragraphs of an Article. You change the rest on the page.</p>
          <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Paste your notes here" aria-label="Your notes" />
          <button className="sf-go" disabled={!text.trim()} onClick={() => onCreate(articleFromNotes(text))}>Make an Article from my notes</button>
        </>}
        {kind === "board" && <>
          <p className="sf-t">Your Tactics Board pieces land on a Two-State: your home side on the first pitch, your away side on the second.</p>
          {boards === null ? <p className="sf-t">Loading your boards…</p> : boards.length === 0 ? <p className="sf-t">You have no boards yet. Make one in the Tactics Board and it shows here.</p> : (
            <div className="sf-list">{boards.map(b => <button key={b.id} disabled={busy} onClick={() => void pickBoard(b)}><b>{b.title || "Untitled board"}</b><span>{new Date(b.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></button>)}</div>
          )}
        </>}
        {kind === "shot" && <>
          <p className="sf-t">It opens in the Article example, in the first Game Shot slot. Change the words around it.</p>
          {shots === null ? <p className="sf-t">Loading your Game Shots…</p> : shots.length === 0 ? <p className="sf-t">You have no Game Shots yet. Save one in Live Analysis and it shows here.</p> : (
            <div className="sf-shots">{shots.map(s => <button key={s.id} onClick={() => pickShot(s)} title={s.name}><span className="im">{imgs[s.id] ? <img src={imgs[s.id]!} alt="" /> : null}</span><b>{s.name}</b></button>)}</div>
          )}
        </>}
        {err && <p className="sf-e">{err}</p>}
      </div>
    </div>
  )
}

/** My templates: the pages you saved from a blank page. Click one to open a copy. */
export function MyTemplates({ me, list, onUse, onRemove, onBack }: { me: store.Me; list: Doc[]; onUse: (d: Doc) => void; onBack: () => void; onRemove: (i: number) => void }) {
  return (
    <div className="rdm">
      <button className="sd-back" onClick={onBack}>← Report and Design</button>
      <h2>MY TEMPLATES</h2>
      {list.length === 0 ? <p className="sf-t">Nothing here yet. On a blank page, press Save as my template and it waits here, ready to open as a copy.</p> : (
        <div className="rdm-grid">{list.map((d, i) => (
          <div key={i} className="rdm-card">
            <button className="pv" onClick={() => onUse(d)} aria-label={`Open a copy of template ${i + 1}`}><Thumb doc={d} w={190} h={238} handle={me.handle} brand={me.brand} /></button>
            <div className="nm"><span>{TEMPLATES[d.tpl]?.name ?? "Template"} {i + 1}</span><button onClick={() => onRemove(i)} aria-label="Remove this template">Remove</button></div>
          </div>))}</div>
      )}
    </div>
  )
}

export const START_CSS = `
.rde-modal .box.post .share { display: block; width: 100%; margin-top: 12px; height: 44px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.25); background: transparent; color: #fff; font: 600 15px ${INTER}; cursor: pointer; }
.rde-modal .box.post .share:hover { border-color: #d8f34a; }
.rde-modal .box.post .note.sn { color: #d8f34a; margin-top: 10px; }
.rde-modal .box.sf { width: 520px; }
.sf-t { color: #b4b5be; font: 400 15px/1.5 ${INTER}; margin: 0 0 14px; text-wrap: pretty; }
.sf-e { color: #ff8a80; font: 500 14px ${INTER}; margin: 12px 0 0; }
.box.sf textarea { width: 100%; height: 190px; box-sizing: border-box; background: #0e0f12; color: #fff; border: 1px solid rgba(255,255,255,0.18); border-radius: 12px; padding: 14px 16px; font: 400 15px/1.5 ${INTER}; resize: vertical; outline: none; }
.box.sf textarea:focus { border-color: #d8f34a; }
.sf-go { margin-top: 14px; height: 46px; padding: 0 22px; border-radius: 99px; border: 0; background: #d8f34a; color: #0e0f12; font: 700 15px ${INTER}; cursor: pointer; }
.sf-go:disabled { opacity: 0.4; cursor: default; }
.sf-list { display: flex; flex-direction: column; gap: 8px; max-height: 340px; overflow-y: auto; }
.sf-list button { display: flex; justify-content: space-between; align-items: center; background: #1d1e23; border: 2px solid transparent; border-radius: 12px; padding: 13px 16px; color: #fff; cursor: pointer; text-align: left; }
.sf-list button:hover { border-color: #d8f34a; }
.sf-list b { font: 600 15px ${INTER}; } .sf-list span { font: 500 12px ${MONO}; color: #9a9ba3; }
.sf-shots { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; max-height: 340px; overflow-y: auto; }
.sf-shots button { background: #1d1e23; border: 2px solid transparent; border-radius: 10px; padding: 8px; color: #fff; cursor: pointer; text-align: left; }
.sf-shots button:hover { border-color: #d8f34a; }
.sf-shots .im { display: block; aspect-ratio: 16/10; background: #0e0f12; border-radius: 6px; overflow: hidden; }
.sf-shots img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sf-shots b { display: block; font: 600 12px/1.3 ${INTER}; margin-top: 7px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rdm { max-width: 1180px; margin: 0 auto; padding: 10px 44px 60px 64px; box-sizing: border-box; }
.rdm h2 { font: 800 46px/1 ${COND}; margin: 18px 0 22px; color: #fff; }
.rdm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(214px, 1fr)); gap: 18px; }
.rdm-card { background: #1a1b1f; border-radius: 12px; padding: 12px; }
.rdm-card > .pv { display: flex; justify-content: center; background: #121316; border: 2px solid transparent; border-radius: 6px; padding: 10px 0; cursor: pointer; width: 100%; }
.rdm-card > .pv:hover { border-color: #d8f34a; }
.rdm-card > .nm { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; color: #fff; font: 600 14px ${INTER}; }
.rdm-card > .nm > button { background: none; border: 0; color: #9a9ba3; font: 600 13px ${INTER}; cursor: pointer; }
.rdm-card > .nm > button:hover { color: #ff8a80; }
`
