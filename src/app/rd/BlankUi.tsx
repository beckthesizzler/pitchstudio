import { useState } from "react"
import { BRAND_DEF, CATALOGUE, FACE_NAME, SIZES, slides, type Kind, type SavedBlock } from "./tpl/blank"
import { PALETTES, INTER, MONO } from "./tokens"
import type { Doc } from "./model"

/* The two rails of "Start from scratch" (image 06): the block library on the left, the page settings on the right. */

export function BlockRail({ onAdd, onAddSaved, saved, onDeleteSaved }: { onAdd: (k: Kind) => void; onAddSaved: (s: SavedBlock) => void; saved: SavedBlock[]; onDeleteSaved: (i: number) => void }) {
  const [view, setView] = useState<"blocks" | "saved">("blocks")
  const tile = (k: Kind, icon: string, label: string, cls = "") => (
    <button key={k} className={`bu-bt ${cls}`} draggable title={`Add ${label}: click, or drag it onto the page`}
      onDragStart={e => { e.dataTransfer.setData("text/rd-block", JSON.stringify({ kind: k })); e.dataTransfer.effectAllowed = "copy" }}
      onClick={() => onAdd(k)}><b className={icon.length > 3 ? "wide" : ""}>{icon}</b><span>{label}</span></button>
  )
  if (view === "saved") return (
    <div className="bu">
      <button className="bu-back" onClick={() => setView("blocks")}>← All blocks</button>
      <div className="bu-h">SAVED BLOCKS</div>
      {saved.length === 0 ? <p className="rde-empty">Nothing saved yet. Select any block on the page and press Save: it waits here for every page you make.</p> : (
        <div className="bu-saved">{saved.map((s, i) => (
          <div key={i} className="sv" draggable onDragStart={e => { e.dataTransfer.setData("text/rd-block", JSON.stringify({ saved: s })); e.dataTransfer.effectAllowed = "copy" }}>
            <button className="add" onClick={() => onAddSaved(s)}><b>{CATALOGUE.find(c => c.kind === s.kind)?.icon ?? "★"}</b><span>{s.name}</span><em>{CATALOGUE.find(c => c.kind === s.kind)?.label ?? "Brand"}</em></button>
            <button className="x" aria-label={`Remove ${s.name}`} title="Remove from saved blocks" onClick={() => onDeleteSaved(i)}>×</button>
          </div>))}</div>)}
    </div>
  )
  const basics = CATALOGUE.filter(c => c.group === "BASICS"), ball = CATALOGUE.filter(c => c.group === "FOOTBALL")
  return (
    <div className="bu">
      <div className="bu-h">BASICS</div>
      <div className="bu-grid">{basics.map(c => tile(c.kind, c.icon, c.label))}</div>
      <div className="bu-h">FOOTBALL</div>
      <div className="bu-grid">{ball.map(c => tile(c.kind, c.icon, c.label))}</div>
      <div className="bu-h">YOURS</div>
      <div className="bu-grid">
        {tile(BRAND_DEF.kind, BRAND_DEF.icon, BRAND_DEF.label)}
        <button className="bu-bt" onClick={() => setView("saved")}><b>♥</b><span>Saved blocks{saved.length ? ` · ${saved.length}` : ""}</span></button>
      </div>
    </div>
  )
}

export function PagePanel({ doc, set, tip, onTip }: { doc: Doc; set: (fn: (d: Doc) => void) => void; tip: string | null; onTip: () => void }) {
  const pals = PALETTES.blank
  const hf = doc.n._hf ?? 0, bf = doc.n._bf ?? 0
  return (
    <div className="pp">
      <div className="pp-k">PAGE</div>
      <div className="pp-h">Size</div>
      <div className="pp-row">{Object.entries(SIZES).map(([id, s]) => <button key={id} className={`ch${doc.mode === id || (!doc.mode && id === "x") ? " on" : ""}`} onClick={() => set(d => { d.mode = id })}>{s.name}</button>)}</div>
      {doc.mode === "carousel" && <div className="pp-row sl"><span>Slides</span><button className="ch sq" aria-label="Fewer slides" onClick={() => set(d => { d.n.slides = Math.max(2, (d.n.slides ?? 3) - 1) })}>−</button><b>{slides(doc)}</b><button className="ch sq" aria-label="More slides" onClick={() => set(d => { d.n.slides = Math.min(10, (d.n.slides ?? 3) + 1) })}>+</button></div>}
      <div className="pp-h">Background</div>
      <div className="pp-row">{pals.map((p, i) => <button key={p.name} className={`sw${doc.pal === i ? " on" : ""}`} style={{ background: p.bg }} aria-label={p.name} title={p.name} onClick={() => set(d => { d.pal = i })} />)}</div>
      <div className="pp-h">Type</div>
      <div className="pp-row">
        <button className="ch" title="Click to change the headline font" onClick={() => set(d => { d.n._hf = ((d.n._hf ?? 0) + 1) % 3 })}>Headline: {FACE_NAME.head[hf]}</button>
        <button className="ch" title="Click to change the body font" onClick={() => set(d => { d.n._bf = ((d.n._bf ?? 0) + 1) % 3 })}>Body: {FACE_NAME.body[bf]}</button>
      </div>
      <div className="pp-h">Your brand</div>
      <p className="pp-t">On. Your stamp, colours and @ come from your Creator Card.</p>
      {tip && <div className="pp-tip"><div className="k">TIP · FIRST BLANK PAGE</div><p>{tip}</p><button onClick={onTip}>Got it</button></div>}
    </div>
  )
}

export const BLANK_UI_CSS = `
.bu { padding: 4px 0 24px; }
.bu-h { font: 600 11px ${MONO}; letter-spacing: 2px; color: #7c7d86; margin: 18px 0 10px; }
.bu-h:first-child { margin-top: 6px; }
.bu-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
.bu-bt { background: #24252b; border: 1.5px solid transparent; border-radius: 10px; color: #e9e9ee; padding: 14px 4px 11px; cursor: grab; display: flex; flex-direction: column; align-items: center; gap: 7px; font-family: ${INTER}; min-height: 66px; }
.bu-bt:hover { border-color: #d8f34a; background: #2b2d34; }
.bu-bt b { font: 600 20px ${INTER}; line-height: 1; color: #fff; }
.bu-bt b.wide { font-size: 14px; letter-spacing: -0.5px; padding-top: 4px; }
.bu-bt span { font: 500 12px/1.15 ${INTER}; text-align: center; color: #c9cad2; }
.bu-back { background: none; border: 0; color: #9a9ba3; font: 600 13px ${INTER}; cursor: pointer; padding: 4px 0 8px; }
.bu-back:hover { color: #fff; }
.bu-saved { display: flex; flex-direction: column; gap: 7px; }
.bu-saved .sv { display: flex; gap: 6px; }
.bu-saved .add { flex: 1; display: flex; align-items: center; gap: 10px; text-align: left; background: #24252b; border: 1.5px solid transparent; border-radius: 10px; color: #fff; padding: 10px 12px; cursor: grab; font-family: ${INTER}; }
.bu-saved .add:hover { border-color: #d8f34a; }
.bu-saved .add b { width: 26px; text-align: center; font-size: 17px; }
.bu-saved .add span { flex: 1; font: 600 13px ${INTER}; }
.bu-saved .add em { font: 500 11px ${MONO}; color: #8c8d96; font-style: normal; }
.bu-saved .x { width: 34px; border-radius: 10px; border: 0; background: #24252b; color: #9a9ba3; font-size: 18px; cursor: pointer; }
.bu-saved .x:hover { color: #ff8a80; }
.pp { width: 300px; padding: 40px 0 0; font-family: ${INTER}; }
.pp-k { font: 600 11px ${MONO}; letter-spacing: 2.4px; color: #8c8d96; margin-bottom: 18px; }
.pp-h { font: 700 15px ${INTER}; color: #fff; margin: 22px 0 10px; }
.pp-h:first-of-type { margin-top: 0; }
.pp-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.pp-row.sl { margin-top: 10px; color: #c9cad2; font: 600 13px ${INTER}; }
.pp-row.sl b { min-width: 18px; text-align: center; color: #fff; }
.pp .ch { background: #24252b; color: #e9e9ee; border: 0; border-radius: 999px; padding: 9px 15px; font: 600 13px ${INTER}; cursor: pointer; }
.pp .ch:hover { background: #2f3138; }
.pp .ch.on { background: #d8f34a; color: #0e0f12; }
.pp .ch.sq { width: 32px; height: 32px; padding: 0; border-radius: 50%; font-size: 16px; }
.pp .sw { width: 34px; height: 34px; border-radius: 9px; border: 2px solid rgba(255,255,255,0.18); cursor: pointer; padding: 0; }
.pp .sw.on { outline: 2.5px solid #fff; outline-offset: 2px; }
.pp-t { color: #b4b5be; font: 400 14px/1.5 ${INTER}; margin: 0; }
.pp-tip { margin-top: 26px; background: #1b1c20; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 16px 18px; }
.pp-tip .k { font: 600 11px ${MONO}; letter-spacing: 1.8px; color: #d8f34a; }
.pp-tip p { margin: 10px 0 8px; font: 600 15px/1.45 ${INTER}; color: #fff; text-wrap: pretty; }
.pp-tip button { background: none; border: 0; color: #9a9ba3; font: 600 13px ${INTER}; cursor: pointer; padding: 0; }
.pp-tip button:hover { color: #fff; }
`
