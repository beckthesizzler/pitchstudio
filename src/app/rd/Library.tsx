import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { Thumb } from "./Thumb"
import { TEMPLATES } from "./tpl"
import { plain } from "./model"
import type * as store from "./store"
import { COND, INTER, LIME, MONO, NIGHT } from "./tokens"

/* The Library (approved in the prototype, kept as it was): folders in neat rows, Select, Move to folder, Delete, and the
   Bin, where pieces wait 30 days before they go for good. */

export const BIN_DAYS = 30
type Live = store.Row & { title: string }
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
const ago = (iso: string) => { const s = (Date.now() - Date.parse(iso)) / 1000; return s < 3600 ? `${Math.max(1, Math.floor(s / 60))} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : s < 172800 ? "yesterday" : `${Math.floor(s / 86400)} d ago` }

export function Library({ me, live, binned, board, saveBoard, toBin, restore, eraseForGood, bin, folder: folderId, q: q0, old, say }: {
  me: store.Me; live: Live[]; binned: store.Row[]; board: store.Board; saveBoard: (b: store.Board) => Promise<void>
  toBin: (ids: string[]) => Promise<void>; restore: (ids: string[]) => Promise<void>; eraseForGood: (ids: string[]) => Promise<void>
  bin: boolean; folder: string | null; q: string; old: number; say: (t: string) => void
}) {
  const navigate = useNavigate()
  const groups = board.groups ?? []
  const [q, setQ] = useState(q0)
  const [picking, setPicking] = useState(false)
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [tickedF, setTickedF] = useState<Set<string>>(new Set())
  const [moveOpen, setMoveOpen] = useState(false)
  const [naming, setNaming] = useState<{ id: string | null; name: string; then?: string[] } | null>(null)
  const [confirm, setConfirm] = useState<string[] | null>(null)
  const [menu, setMenu] = useState<string | null>(null)
  useEffect(() => { setPicking(false); setTicked(new Set()); setTickedF(new Set()); setMoveOpen(false) }, [folderId, bin])
  const folder = folderId ? groups.find(g => g.id === folderId) ?? null : null
  const inAny = new Set(groups.flatMap(g => g.ids))
  const byId = new Map(live.map(i => [i.id, i]))
  const qn = norm(q)
  const inside = (g: store.Folder) => g.ids.map(id => byId.get(id)).filter((x): x is Live => !!x)
  const loose = live.filter(i => !inAny.has(i.id))
  const list = qn ? live.filter(i => norm(`${i.title} ${TEMPLATES[i.doc.tpl]?.name ?? ""} ${plain(i.doc.f.score)}`).includes(qn)) : folder ? inside(folder) : loose
  const folders = qn || folder ? [] : groups
  const n = ticked.size + tickedF.size
  const tick = (id: string) => setTicked(s => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x })
  const tickF = (id: string) => setTickedF(s => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x })
  const allIn = () => { setTicked(new Set(list.map(i => i.id))); setTickedF(new Set(folders.map(f => f.id))) }
  const done = () => { setPicking(false); setTicked(new Set()); setTickedF(new Set()); setMoveOpen(false) }
  const moveTo = async (to: string | null, ids = [...ticked]) => {
    const next = groups.map(g => ({ ...g, ids: g.ids.filter(id => !ids.includes(id)) })).map(g => (g.id === to ? { ...g, ids: [...g.ids, ...ids] } : g))
    await saveBoard({ ...board, groups: next })
    say(`Moved ${ids.length === 1 ? "it" : ids.length} to ${to ? next.find(g => g.id === to)?.name : "Not in a folder"}.`)
    done()
  }
  const del = async (fids = [...tickedF], pids = [...ticked]) => {
    // a folder goes with everything in it: its pieces to the Bin, the folder itself away
    const ids = [...pids, ...groups.filter(g => fids.includes(g.id)).flatMap(g => g.ids)]
    if (fids.length) await saveBoard({ ...board, groups: groups.filter(g => !fids.includes(g.id)) })
    const real = [...new Set(ids)].filter(id => byId.has(id))
    if (real.length) await toBin(real)
    else if (fids.length) say(fids.length === 1 ? "Folder deleted." : `${fids.length} folders deleted.`)
    done()
  }
  const nameFolder = async () => {
    if (!naming) return
    const name = naming.name.trim().slice(0, 40) || "Folder"
    if (naming.id) await saveBoard({ ...board, groups: groups.map(g => (g.id === naming.id ? { ...g, name } : g)) })
    else {
      const id = Math.random().toString(36).slice(2, 10), ids = naming.then ?? []
      await saveBoard({ ...board, groups: [...groups.map(g => ({ ...g, ids: g.ids.filter(x => !ids.includes(x)) })), { id, name, ids }] })
      if (ids.length) { say(`Moved ${ids.length === 1 ? "it" : ids.length} to ${name}.`); done() }
    }
    setNaming(null)
  }
  const th = (doc: store.Row["doc"], w: number) => <Thumb doc={doc} w={w} h={w * 1.25} handle={me.handle} brand={me.brand} />
  const card = (i: Live) => {
    const sel = ticked.has(i.id)
    return <div key={i.id} className={`sd-lc${sel ? " on" : ""}`}>
      <button className="th" aria-pressed={picking ? sel : undefined} aria-label={picking ? `${sel ? "Unselect" : "Select"} ${i.title}` : `Open ${i.title}`} onClick={() => (picking ? tick(i.id) : navigate(`/report?open=${i.id}`))}>
        {th(i.doc, 200)}
        {picking && sel && <span className="lib-tk">✓</span>}
      </button>
      <div className="nm"><b title={i.title}>{i.title}</b>{!picking && <button className="sd-x" aria-label={`Move ${i.title} to the Bin`} title="Move to the Bin" onClick={() => toBin([i.id])}>🗑</button>}</div>
      <small>{TEMPLATES[i.doc.tpl]?.name} · {ago(i.updated_at)}</small>
    </div>
  }
  const pile = (g: store.Folder) => {
    const kids = inside(g).slice(0, 3), sel = tickedF.has(g.id)
    return <div key={g.id} className={`sd-fold${sel ? " on" : ""}`}>
      <button className="pile" aria-pressed={picking ? sel : undefined} aria-label={picking ? `${sel ? "Unselect" : "Select"} the folder ${g.name}` : `Open the folder ${g.name}`}
        onClick={() => (picking ? tickF(g.id) : navigate(`/report?view=library&folder=${g.id}`))}>
        {(kids.length ? kids : [null]).map((k, j, arr) => <span key={j} className={`c${j === 0 ? " front" : ""}`} style={{ left: 34 + j * 12, top: 22 - j * 7, zIndex: arr.length - j }}>
          {k ? th(k.doc, 120) : <em>Empty</em>}</span>)}
        {picking && sel && <span className="lib-tk">✓</span>}
      </button>
      <div className="nm"><b>{g.name}</b>{!picking && <button className="sd-x" aria-label={`More for ${g.name}`} onClick={() => setMenu(m => (m === g.id ? null : g.id))}>⋯</button>}</div>
      <small>{inside(g).length} {inside(g).length === 1 ? "piece" : "pieces"}</small>
      {menu === g.id && <div className="sd-pop" onMouseLeave={() => setMenu(null)}>
        <button onClick={() => { setMenu(null); setNaming({ id: g.id, name: g.name }) }}>Rename</button>
        <button className="bad" onClick={() => { setMenu(null); void del([g.id], []) }}>Delete folder</button>
      </div>}
    </div>
  }
  if (bin) return (
    <main className="sd-page lib">
      <style>{LIB_CSS}</style>
      <button className="sd-back" onClick={() => navigate("/report?view=library")}>← Library</button>
      <div className="sd-lbar"><h1 className="sd-h sm">Bin</h1><span className="sd-count">Kept for {BIN_DAYS} days, then deleted for good</span><span className="sd-sp" />
        {binned.length > 0 && <button className="sd-btn sm" onClick={() => setConfirm(binned.map(i => i.id))}>Empty bin</button>}</div>
      {!binned.length ? <p className="sd-none">The Bin is empty.</p> : <div className="sd-binlist">
        {binned.map(i => { const left = Math.max(1, BIN_DAYS - Math.floor((Date.now() - Date.parse(i.doc.binnedAt!)) / 864e5)); return (
          <div key={i.id} className="sd-binrow">
            <span className="th">{th(i.doc, 48)}</span>
            <div className="nm"><b>{i.title}</b><span>{TEMPLATES[i.doc.tpl]?.name} · {left === 1 ? "deleted for good tomorrow" : `deleted for good in ${left} days`}</span></div>
            <button className="sd-btn sm" onClick={() => restore([i.id])}>Restore</button>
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
      <style>{LIB_CSS}</style>
      <button className="sd-back" onClick={() => navigate(folder ? "/report?view=library" : "/report")}>← {folder ? "Library" : "Report and Design"}</button>
      <div className="sd-lbar">
        <h1 className="sd-h sm">{folder ? folder.name : "Library"}</h1><span className="sd-count">{folder ? `${inside(folder).length} pieces` : `${live.length} ${live.length === 1 ? "piece" : "pieces"} · ${groups.length} ${groups.length === 1 ? "folder" : "folders"}`}</span>
        <span className="sd-sp" />
        <label className="sd-lsearch"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search the Library" />{q && <button className="sd-x" aria-label="Clear the search" onClick={() => setQ("")}>×</button>}</label>
        {!folder && <button className="sd-btn sm" onClick={() => setNaming({ id: null, name: "" })}>New folder</button>}
        <button className={`sd-btn sm${picking ? " pri" : ""}`} onClick={() => (picking ? done() : setPicking(true))} disabled={!picking && !list.length && !folders.length}>{picking ? "Done" : "Select"}</button>
        <button className="sd-btn sm" onClick={() => navigate("/report?view=bin")}>Bin{binned.length ? <span className="sd-n">{binned.length}</span> : null}</button>
      </div>
      {picking && <div className="sd-bulk" role="toolbar" aria-label="Selected">
        <b>{n} selected</b>
        <button className="sd-link" onClick={allIn}>Select all</button>
        <span className="sd-sp" />
        <span style={{ position: "relative" }}>
          <button className="sd-btn sm" disabled={!ticked.size} onClick={() => setMoveOpen(o => !o)}>Move to folder</button>
          {moveOpen && <div className="sd-pop right" onMouseLeave={() => setMoveOpen(false)}>
            {groups.filter(g => g.id !== folderId).map(g => <button key={g.id} onClick={() => moveTo(g.id)}>{g.name}</button>)}
            {folderId && <button onClick={() => moveTo(null)}>Not in a folder</button>}
            <button onClick={() => { setMoveOpen(false); setNaming({ id: null, name: "", then: [...ticked] }) }}>New folder</button>
          </div>}
        </span>
        <button className="sd-btn sm danger" disabled={!n} onClick={() => void del()}>Delete</button>
        <button className="sd-btn sm" onClick={done}>Cancel</button>
      </div>}
      {picking && <p className="sd-hint">Click folders and pieces to select them. Delete moves them to the Bin for {BIN_DAYS} days.</p>}
      {folders.length > 0 && <div className="sd-folds">{folders.map(pile)}</div>}
      {!folder && !qn && folders.length > 0 && <p className="sd-k grey" style={{ margin: "26px 0 14px" }}>Not in a folder · {loose.length}</p>}
      {list.length ? <div className="sd-lgrid">{list.map(card)}</div>
        : <p className="sd-none">{qn ? "Nothing matches. Try a player, a team or a template." : folder ? "This folder is empty. Select pieces in the Library and Move to folder." : live.length ? "Everything is in a folder." : "Nothing here yet. Open a door on your studio home to start."}</p>}
      {old > 0 && !folder && !qn && <p className="sd-hint" style={{ marginTop: 30 }}>{old} {old === 1 ? "piece" : "pieces"} from the old Match Report {old === 1 ? "isn't" : "aren't"} shown here. {old === 1 ? "It's" : "They're"} still saved to your account.</p>}
      {naming && <div className="sd-scrim" onClick={() => setNaming(null)}><div className="sd-modal" role="dialog" aria-label={naming.id ? "Rename the folder" : "New folder"} onClick={e => e.stopPropagation()}>
        <h3>{naming.id ? "Rename the folder" : "New folder"}</h3>
        <input className="sd-inp" autoFocus value={naming.name} maxLength={40} placeholder="Season 26/27, Scouting, Drafts…" onChange={e => setNaming({ ...naming, name: e.target.value })} onKeyDown={e => { if (e.key === "Enter") void nameFolder() }} />
        <div className="sd-acts"><button className="sd-btn" onClick={() => setNaming(null)}>Cancel</button><button className="sd-btn pri" onClick={() => void nameFolder()}>{naming.id ? "Rename" : "Make it"}</button></div>
      </div></div>}
    </main>
  )
}

const LIB_CSS = `
.sd-sp { flex: 1; }
.sd-x { width: 24px; height: 24px; border: none; border-radius: 6px; background: none; color: #9aa0aa; display: grid; place-items: center; cursor: pointer; flex: none; font-size: 13px; }
.sd-x:hover { background: #22252b; color: #fff; }
.sd-none { color: #9aa0aa; font-size: 14px; padding: 10px 8px; margin: 0; }
.sd-k { margin: 0; font: 500 13px ${MONO}; letter-spacing: .2em; text-transform: uppercase; color: ${LIME}; } .sd-k.grey { color: #9aa0aa; }
.sd-acts { display: flex; gap: 10px; margin-top: 26px; flex-wrap: wrap; }
.sd-btn { height: 46px; padding: 0 20px; border-radius: 23px; border: 1px solid #3a3d45; background: none; color: #f2f2ee; font: 600 16px ${INTER}; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.sd-btn:hover { border-color: #5a5e67; } .sd-btn:disabled { opacity: .45; cursor: default; }
.sd-btn.pri { background: ${LIME}; border-color: ${LIME}; color: ${NIGHT}; }
.sd-btn.sm { height: 36px; padding: 0 14px; font-size: 14px; border-radius: 18px; }
.sd-btn.danger { border-color: #ff8fa3; color: #ff8fa3; } .sd-btn.danger:hover { background: rgba(255,143,163,.1); }
.sd-n { margin-left: 2px; color: #9aa0aa; font-weight: 500; }
.sd-page { max-width: 1420px; margin: 0 auto; box-sizing: border-box; }
.sd-page.lib { padding: 6px 64px 60px; }
.sd-h { margin: 6px 0 0; font: 800 64px/1 ${COND}; text-transform: uppercase; } .sd-h.sm { font-size: 44px; margin: 0; }
.sd-lbar { display: flex; align-items: center; gap: 10px; margin: 12px 0 22px; flex-wrap: wrap; }
.sd-count { color: #9aa0aa; font-size: 14px; margin-left: 6px; }
.sd-lsearch { height: 36px; width: 220px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #30333a; border-radius: 18px; color: #9aa0aa; box-sizing: border-box; }
.sd-lsearch:focus-within { border-color: ${LIME}; } .sd-lsearch input { flex: 1; min-width: 0; border: none; outline: none; background: none; color: #fff; font: 400 14px ${INTER}; }
.sd-bulk { position: sticky; top: 10px; z-index: 10; display: flex; align-items: center; gap: 10px; padding: 10px 12px 10px 18px; margin-bottom: 10px; border-radius: 14px; background: #1b1e23; border: 1px solid #30333a; box-shadow: 0 14px 30px rgba(0,0,0,.35); }
.sd-bulk b { font: 600 15px ${INTER}; }
.sd-link { border: none; background: none; color: ${LIME}; font: 600 14px ${INTER}; cursor: pointer; }
.sd-hint { color: #9aa0aa; font-size: 13.5px; margin: 0 0 14px; }
.sd-pop { position: absolute; z-index: 25; top: 40px; left: 0; min-width: 200px; background: #1b1e23; border: 1px solid #30333a; border-radius: 12px; padding: 6px; box-shadow: 0 20px 40px rgba(0,0,0,.5); display: flex; flex-direction: column; }
.sd-pop.right { left: auto; right: 0; }
.sd-pop button { display: flex; gap: 8px; align-items: center; text-align: left; padding: 9px 10px; border: none; border-radius: 8px; background: none; color: #f2f2ee; font: 500 14px ${INTER}; cursor: pointer; white-space: nowrap; }
.sd-pop button:hover { background: #262930; } .sd-pop button.bad { color: #ff8fa3; }
.sd-folds { display: grid; grid-template-columns: repeat(auto-fill, 200px); gap: 26px 28px; }
.sd-fold { position: relative; }
.sd-fold .pile { position: relative; display: block; width: 200px; height: 186px; border: none; border-radius: 14px; background: #16181c; cursor: pointer; padding: 0; outline: 4px solid transparent; outline-offset: 2px; }
.sd-fold.on .pile { outline-color: ${LIME}; }
.sd-fold .pile > .c { position: absolute; width: 120px; height: 150px; border-radius: 3px; overflow: hidden; background: #22252b; box-shadow: 0 8px 18px rgba(0,0,0,.4); display: grid; place-items: center; }
.sd-fold .pile > .c > em { color: #6f747d; font: 500 12px ${INTER}; font-style: normal; }
.sd-fold > .nm, .sd-lc > .nm { display: flex; align-items: flex-start; gap: 6px; margin-top: 10px; } .sd-fold > .nm > b, .sd-lc > .nm > b { flex: 1; min-width: 0; font: 600 15px/1.3 ${INTER}; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-wrap: balance; }
.sd-fold > small, .sd-lc > small { color: #9aa0aa; font-size: 13px; }
.sd-lgrid { display: grid; grid-template-columns: repeat(auto-fill, 200px); gap: 28px 24px; }
.sd-lc .th { position: relative; display: block; width: 200px; padding: 0; border: none; border-radius: 4px; overflow: hidden; background: #1a1c21; cursor: pointer; outline: 4px solid transparent; outline-offset: 2px; }
.sd-lc.on .th { outline-color: ${LIME}; }
.sd-lc .sd-x { opacity: 0; } .sd-lc:hover .sd-x { opacity: 1; }
.lib-tk { position: absolute; top: 8px; right: 8px; width: 24px; height: 24px; border-radius: 50%; background: ${LIME}; color: ${NIGHT}; display: grid; place-items: center; z-index: 5; font-weight: 800; }
.sd-binlist { display: flex; flex-direction: column; gap: 8px; }
.sd-binrow { display: flex; align-items: center; gap: 14px; padding: 10px 12px; border-radius: 12px; background: #16181c; }
.sd-binrow .th { width: 48px; height: 60px; flex: none; border-radius: 3px; overflow: hidden; background: #22252b; }
.sd-binrow > .nm { flex: 1; min-width: 0; } .sd-binrow > .nm > b { display: block; font: 600 15px ${INTER}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .sd-binrow > .nm > span { color: #9aa0aa; font-size: 13px; }
.sd-scrim { position: fixed; inset: 0; z-index: 80; background: rgba(5,6,8,.6); display: grid; place-items: center; }
.sd-modal { width: 400px; background: #1b1e23; border: 1px solid #30333a; border-radius: 18px; padding: 22px 22px 18px; box-shadow: 0 30px 70px rgba(0,0,0,.6); }
.sd-modal h3 { margin: 0; font: 800 30px/1 ${COND}; text-transform: uppercase; } .sd-modal p { margin: 10px 0 0; color: #a5a9b1; font-size: 15px; }
.sd-modal .sd-acts { justify-content: flex-end; margin-top: 20px; }
.sd-inp { width: 100%; height: 44px; margin-top: 14px; border-radius: 10px; border: 1px solid #3a3d45; background: #121418; color: #fff; padding: 0 12px; font: 400 15px ${INTER}; outline: none; box-sizing: border-box; } .sd-inp:focus { border-color: ${LIME}; }
`
