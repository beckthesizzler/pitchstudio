/* Report and Design: the Fill forms of the player templates (Player Card, Top 5, Top 10, VS, Player Report).
   Every answer lands on the cards as you type. Clicking a part of a card opens and focuses its field here. */
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ImagePlus, Plus, RotateCcw, Trash2 } from "lucide-react"
import { NO_PIC, NO_PLAYER, type CardFill, type ClubPalette, type MyStats, type Pic, type Pillar, type PlayerFill, type PlayerInfo, type TopFill, type VsFill } from "./model"
import { BARCA, BAYERN, CITY, VERDICTS, VILLARREAL } from "./ptemplates"
import { pillarTotal } from "./cards"
import { matchHints, type Hint } from "./players"

export type PStep = { id: string; name: string; ask: string; body: ReactNode; sum?: string; fields: string[] }
/** What the forms need from the editor */
export type PlayerCtx = {
  pickPhoto: () => Promise<Pic | null> // opens the file picker and uploads (PNG, JPG or WebP)
  lastPic: (name: string) => Pic | null // "Use your last photo of …"
  usePic: (pic: Pic) => void // makes sure an earlier photo's picture is downloaded
  hints: Hint[]
  stats: (name: string, grade?: string, selfCounts?: boolean) => MyStats // WATCHED, REPORTS and the score, counted from your reports
  fromReport: (name: string) => Partial<CardFill> | null // the back of a card, from your latest Player Report on him
  scoreName: (name: string) => void // a renamed score becomes your default
  watched: (name: string) => PlayerFill["matches"]
  shots: (slot: number) => void // pick a Game Shot from your Live Analysis (or upload one) for slot 0 or 1
}
type Field = (label: string, value: string, put: (v: string) => void, o?: { max?: number; ph?: string; area?: number; id?: string; count?: boolean; list?: string }) => ReactNode

const PRESETS: [string, ClubPalette][] = [["Barcelona", BARCA], ["Villarreal", VILLARREAL], ["Man City", CITY], ["Bayern", BAYERN],
  ["Real Madrid", { a: "#f2f2ee", b: "#1b3c8c", c: "#d9b54a" }], ["Liverpool", { a: "#c8102e", b: "#00a398", c: "#f6eb61" }], ["Arsenal", { a: "#db0007", b: "#063672", c: "#ffffff" }], ["Juventus", { a: "#141414", b: "#f2f2ee", c: "#c8a24a" }]]

/** One player: name (with your squads' names), shirt, position, club, his colours and his photo */
function PlayerBox({ p, put, field, ctx, pre, compact }: { p: PlayerInfo; put: (p: PlayerInfo, live?: boolean) => void; field: Field; ctx: PlayerCtx; pre: string; compact?: boolean }) {
  const [open, setOpen] = useState(false)
  const hints = open ? matchHints(ctx.hints, p.name).filter(h => h.name !== p.name) : []
  const last = p.name.trim() && !p.pic.src ? ctx.lastPic(p.name) : null
  const pal = p.pal ?? BARCA
  const pick = async () => { const pic = await ctx.pickPhoto(); if (pic) put({ ...p, pic }, false) }
  return <div className="pf-player">
    <div className="pf-name" onFocus={() => setOpen(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
      {field("Name", p.name, v => put({ ...p, name: v }), { max: 40, ph: "Type a name", id: pre + ".name" })}
      {hints.length > 0 && <div className="pf-hints" role="listbox">{hints.map(h => <button key={h.name} role="option" aria-selected={false} onMouseDown={e => e.preventDefault()}
        onClick={() => { put({ ...p, name: h.name, num: h.num || p.num, club: h.club || p.club, pos: h.pos || p.pos }, false); setOpen(false) }}>
        <b>{h.name}</b><span>{[h.num && "Nº " + h.num, h.club].filter(Boolean).join(" · ")}</span></button>)}</div>}
    </div>
    <div className="ff-three">
      {field("Shirt Nº", p.num, v => put({ ...p, num: v.replace(/[^0-9]/g, "") }), { max: 3, ph: "10", id: pre + ".num" })}
      {field("Position", p.pos, v => put({ ...p, pos: v }), { max: 24, ph: "Right wing", id: pre + ".pos" })}
      {field("Club", p.club, v => put({ ...p, club: v }), { max: 24, ph: "Barcelona", id: pre + ".club" })}
    </div>
    {!compact && field("Spine (optional)", p.mark, v => put({ ...p, mark: v }), { max: 8, ph: p.num ? "Nº " + p.num : "LB", id: pre + ".mark" })}
    <div className="ff-field"><span>His colours</span>
      <div className="pf-cols">
        {PRESETS.map(([n, c]) => <button key={n} className={`pf-sw${p.pal && p.pal.a === c.a && p.pal.b === c.b ? " on" : ""}`} title={n} aria-label={`${n} colours`} onClick={() => put({ ...p, pal: c }, false)}
          style={{ background: `linear-gradient(135deg, ${c.a} 0 50%, ${c.b} 50% 100%)`, boxShadow: `inset 0 0 0 3px ${c.c}` }} />)}
        {(["a", "b", "c"] as const).map((k, i) => <label key={k} className="pf-pick" title={["Main", "Second", "Accent"][i]}><input type="color" value={pal[k]} aria-label={["Main colour", "Second colour", "Accent colour"][i]}
          onChange={e => put({ ...p, pal: { ...pal, [k]: e.target.value } })} /></label>)}
      </div>
    </div>
    <div className="ff-field" data-ff={pre + ".pic"} tabIndex={-1}><span>Photo</span>
      <div className="pf-photo">
        <button className="rp-btn sm" onClick={pick}><ImagePlus size={14} /> {p.pic.src ? "Replace photo" : "Add a photo"}</button>
        {last && <button className="rp-btn sm" onClick={() => { ctx.usePic(last); put({ ...p, pic: last }, false) }}><RotateCcw size={13} /> Use your last photo of {p.name.trim()}</button>}
        {p.pic.src && <button className="rp-icon sm" aria-label="Remove the photo" title="Remove the photo" onClick={() => put({ ...p, pic: NO_PIC }, false)}><Trash2 size={14} /></button>}
      </div>
      {p.pic.src && <div className="pf-zoom"><span>Zoom</span><input type="range" min={0.5} max={2.5} step={0.02} value={p.pic.pz} aria-label="Zoom the photo" onChange={e => put({ ...p, pic: { ...p.pic, pz: +e.target.value } })} />
        <small>Drag it on the card to move it.</small></div>}
      {!p.pic.src && <small className="pf-k">PNG, JPG or WebP. A PNG with a see-through background shows as a cut-out with a white outline.</small>}
    </div>
  </div>
}

function Mine({ m, put, field, pre, scoreLabel }: { m: MyStats; put: (m: MyStats) => void; field: Field; pre: string; scoreLabel: string }) {
  return <div className="ff-three">
    {field("Watched", m.watched, v => put({ ...m, watched: v.replace(/[^0-9]/g, "") }), { max: 3, id: pre + ".watched" })}
    {field("Reports", m.reports, v => put({ ...m, reports: v.replace(/[^0-9]/g, "") }), { max: 3, id: pre + ".reports" })}
    {m.score ? field(scoreLabel, m.score, v => put({ ...m, score: v.replace(/[^0-9]/g, "") }), { max: 2, id: pre + ".score" })
      : field("My grade /10", m.grade, v => put({ ...m, grade: v.replace(/[^0-9.]/g, "") }), { max: 3, id: pre + ".grade", ph: "8" })}
  </div>
}

function Pillars({ list, put, total, name, setName }: { list: Pillar[]; put: (l: Pillar[], live?: boolean) => void; total: number; name: string; setName: (v: string) => void }) {
  return <div className="pf-pillars" data-ff="pillars" tabIndex={-1}>
    {list.map((q, i) => <div key={i} className="pf-pil">
      <input className="rp-inp" value={q.name} maxLength={24} aria-label={`Pillar ${i + 1} name`} onChange={e => put(list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
      <input type="range" min={0} max={10} step={1} value={q.v} aria-label={`${q.name} out of 10`} onChange={e => put(list.map((x, j) => (j === i ? { ...x, v: +e.target.value } : x)))} />
      <b>{q.v}</b>
    </div>)}
    <div className="pf-total"><label className="ff-field" style={{ margin: 0, flex: 1 }}><span>Score name</span>
      <input className="rp-inp" data-ff="scoreName" value={name} maxLength={20} onChange={e => setName(e.target.value)} /></label><b>{total}<small>/50</small></b></div>
  </div>
}
const Closest = ({ v, put, field }: { v: string[]; put: (v: string[]) => void; field: Field }) =>
  <>{field("Closest (up to 3, with commas)", v.join(", "), t => put(t.split(",").map(x => x.trimStart()).slice(0, 3)), { max: 60, ph: "Dembélé, Olise, Cherki", id: "closest" })}</>

export function playerSteps(fill: CardFill | TopFill | VsFill | PlayerFill, set: (f: CardFill | TopFill | VsFill | PlayerFill, live?: boolean) => void, field: Field, lockNote: (s: string) => ReactNode, ctx: PlayerCtx): PStep[] {
  switch (fill.template) {
    case "card": {
      const f = fill, put = (p: Partial<CardFill>, live = true) => set({ ...f, ...p }, live)
      return [
        { id: "cplayer", name: "The player", ask: "Who is he?", fields: ["p."], sum: [f.p.name, f.p.club].filter(Boolean).join(" · "), body: <>{lockNote("cplayer")}
          <PlayerBox p={f.p} pre="p" field={field} ctx={ctx} put={(p, live) => {
            const renamed = p.name !== f.p.name
            put({ p, ...(renamed ? { mine: ctx.stats(p.name, f.mine.grade), ...(ctx.fromReport(p.name) ?? {}) } : {}) }, live)
          }} />
          {field("Season", f.season, v => put({ season: v }), { max: 16, id: "season" })}</> },
        { id: "cmine", name: "Your numbers", ask: "What have you made on him?", fields: ["mine."], sum: [f.mine.watched && `${f.mine.watched} watched`, f.mine.reports && `${f.mine.reports} reports`].filter(Boolean).join(" · "), body: <>{lockNote("cmine")}
          <p className="rp-note">Counted from your own reports. Each one stays off the card while it's 0. Type over any of them.</p>
          <Mine m={f.mine} pre="mine" field={field} scoreLabel={f.mine.scoreName || "Score"} put={m => put({ mine: m })} /></> },
        { id: "cback", name: "The back", ask: "What's the case for him?", fields: ["pillars", "scoreName", "chip", "closest", "verdict"], sum: f.verdict, body: <>{lockNote("cback")}
          <Pillars list={f.pillars} total={pillarTotal(f.pillars)} name={f.scoreName} put={l => put({ pillars: l })} setName={v => { put({ scoreName: v }); ctx.scoreName(v) }} />
          {field("Archetype", f.chip, v => put({ chip: v }), { max: 18, ph: "Nomad 10", id: "chip", count: true })}
          <Closest v={f.closest} put={v => put({ closest: v })} field={field} />
          <Verdict v={f.verdict} put={v => put({ verdict: v })} field={field} /></> },
      ]
    }
    case "top": {
      const f = fill, put = (p: Partial<TopFill>, live = true) => set({ ...f, ...p }, live)
      const setP = (i: number, p: PlayerInfo, live = true) => {
        const renamed = p.name !== f.players[i].name
        put({ players: f.players.map((x, j) => (j === i ? p : x)), ...(renamed && f.n === 5 ? { mine: f.mine.map((m, j) => (j === i ? ctx.stats(p.name, m.grade, false) : m)) } : {}) }, live)
      }
      return [
        { id: "ttitle", name: "Title", ask: "What's the list?", fields: ["title", "kicker"], sum: f.title, body: <>{lockNote("ttitle")}
          {field("Title", f.title, v => put({ title: v }), { max: 32, ph: `My Top ${f.n} …`, id: "title" })}
          {field("Top right", f.kicker, v => put({ kicker: v }), { max: 32, id: "kicker" })}</> },
        { id: "tlist", name: `Your ${f.n}`, ask: `Who makes your Top ${f.n}?`, fields: ["players.", "mine."], sum: f.players.filter(p => p.name.trim()).map(p => p.name).join(", "), body: <>{lockNote("tlist")}
          {f.players.map((p, i) => <details key={i} className="pf-rank" open={i === 0 || undefined} data-rank={i}>
            <summary><b>{i + 1}</b>{p.name || <i>Empty</i>}</summary>
            <PlayerBox p={p} pre={`players.${i}`} field={field} ctx={ctx} compact={f.n === 10} put={(q, live) => setP(i, q, live)} />
            {f.n === 5 && <Mine m={f.mine[i]} pre={`mine.${i}`} field={field} scoreLabel={f.mine[i].scoreName || "Score"} put={m => put({ mine: f.mine.map((x, j) => (j === i ? m : x)) })} />}
          </details>)}</> },
        { id: "tnote", name: "Note", ask: "Anything to add under it?", fields: ["note"], sum: f.note, body: <>{lockNote("tnote")}{field("Note", f.note, v => put({ note: v }), { max: 90, id: "note" })}</> },
      ]
    }
    case "vs": {
      const f = fill, put = (p: Partial<VsFill>, live = true) => set({ ...f, ...p }, live)
      return [
        { id: "vtitle", name: "The duel", ask: "Which game?", fields: ["title", "match", "kicker"], sum: f.match, body: <>{lockNote("vtitle")}
          {field("Title", f.title, v => put({ title: v }), { max: 24, id: "title" })}
          {field("The match", f.match, v => put({ match: v }), { max: 48, ph: "Barcelona 3–2 Villarreal · 22 Nov 2026", id: "match" })}
          {field("Top right", f.kicker, v => put({ kicker: v }), { max: 32, ph: "LaLiga · Matchday 13", id: "kicker" })}</> },
        { id: "va", name: "Left", ask: "Your first player", fields: ["a."], sum: f.a.name, body: <>{lockNote("va")}<PlayerBox p={f.a} pre="a" field={field} ctx={ctx} put={(p, live) => put({ a: p }, live)} /></> },
        { id: "vb", name: "Right", ask: "Who was he up against?", fields: ["b."], sum: f.b.name, body: <>{lockNote("vb")}<PlayerBox p={f.b} pre="b" field={field} ctx={ctx} put={(p, live) => put({ b: p }, live)} /></> },
        { id: "vwin", name: "Who won it?", ask: "Who won the duel, and how?", fields: ["winner", "line"], sum: f.winner, body: <>{lockNote("vwin")}
          <div className="rp-cols" style={{ marginBottom: 10 }}>{[f.a, f.b].filter(p => p.name.trim()).map(p => { const s = p.name.trim().split(/\s+/).pop()!; return <button key={p.name} className={`rp-chip${f.winner === s ? " on" : ""}`} onClick={() => put({ winner: s }, false)}>{s}</button> })}</div>
          {field("Winner", f.winner, v => put({ winner: v }), { max: 24, id: "winner" })}
          {field("What happened, in one line", f.line, v => put({ line: v }), { area: 2, max: 110, id: "line", count: true })}</> },
      ]
    }
    case "player": {
      const f = fill, put = (p: Partial<PlayerFill>, live = true) => set({ ...f, ...p }, live)
      return [
        { id: "pwho", name: "The player", ask: "Who is he?", fields: ["p.", "age", "foot"], sum: [f.p.name, f.p.club].filter(Boolean).join(" · "), body: <>{lockNote("pwho")}
          <PlayerBox p={f.p} pre="p" field={field} ctx={ctx} compact put={(p, live) => put({ p, ...(p.name !== f.p.name ? { team: f.team || p.club, matches: ctx.watched(p.name) } : {}) }, live)} />
          {field("Age", f.age, v => put({ age: v.replace(/[^0-9]/g, "") }), { max: 2, id: "age" })}
          <div className="ff-field" data-ff="foot" tabIndex={-1}><span>Foot: how much he uses his left</span>
            <input className="ff-dial" type="range" min={0} max={100} step={1} value={f.foot} aria-label="Left foot share" onChange={e => put({ foot: +e.target.value })} />
            <div className="ff-dial-row"><span>LEFT</span><b>{f.foot}% left</b><span>RIGHT</span></div></div></> },
        { id: "pverdict", name: "Verdict", ask: "What should a club do?", fields: ["verdict"], sum: f.verdict, body: <>{lockNote("pverdict")}<Verdict v={f.verdict} put={v => put({ verdict: v })} field={field} /></> },
        { id: "ppillars", name: "1 · Good enough?", ask: "His 5 Pillars, each out of 10", fields: ["pillars", "scoreName"], sum: `${pillarTotal(f.pillars)}/50`, body: <>{lockNote("ppillars")}
          <Pillars list={f.pillars} total={pillarTotal(f.pillars)} name={f.scoreName} put={l => put({ pillars: l })} setName={v => { put({ scoreName: v }); ctx.scoreName(v) }} /></> },
        { id: "pkind", name: "2 · What kind?", ask: "His archetype", fields: ["chip", "closest"], sum: f.chip, body: <>{lockNote("pkind")}
          {field("Archetype", f.chip, v => put({ chip: v }), { max: 18, ph: "Nomad 10", id: "chip", count: true })}
          <Closest v={f.closest} put={v => put({ closest: v })} field={field} /></> },
        { id: "pfit", name: "3 · Does he fit?", ask: "Does he fit your team?", fields: ["team", "plus", "minus"], sum: f.team && `${f.team} · ${f.good ? "Good fit" : "Poor fit"}`, body: <>{lockNote("pfit")}
          {field("Team", f.team, v => put({ team: v }), { max: 24, id: "team" })}
          <div className="rp-cols" style={{ marginBottom: 12 }}><button className={`rp-chip${f.good ? " on" : ""}`} onClick={() => put({ good: true }, false)}>Good fit</button><button className={`rp-chip${!f.good ? " on" : ""}`} onClick={() => put({ good: false }, false)}>Poor fit</button></div>
          {field("+ line", f.plus, v => put({ plus: v }), { max: 40, id: "plus", count: true })}
          {field("− line", f.minus, v => put({ minus: v }), { max: 40, id: "minus", count: true })}</> },
        { id: "pplays", name: "How he plays", ask: "Where he gets the ball, and his phases", fields: ["caption", "phases", "tiles"], sum: f.caption, body: <>{lockNote("pplays")}
          <p className="rp-note">The pitch is drawn in Design: move the zones, the run and his dot.</p>
          {field("Under the pitch (2 lines)", f.caption, v => put({ caption: v }), { area: 2, max: 90, id: "caption", count: true })}
          <div className="pf-pillars" data-ff="phases" tabIndex={-1}>{["In possession", "Attacking transition", "Out of possession", "Defensive transition", "Set pieces"].map((n, i) => <div key={n} className="pf-pil">
            <span>{n}</span><input type="range" min={0} max={5} step={1} value={f.phases[i] ?? 0} aria-label={`${n}, 1 to 5`} onChange={e => put({ phases: f.phases.map((x, j) => (j === i ? +e.target.value : x)) })} /><b>{f.phases[i] ?? 0}</b></div>)}</div>
          <div className="ff-field" data-ff="tiles" tabIndex={-1}><span>Strengths and weaknesses (up to 4)</span>
            {f.tiles.map((t, i) => <div key={i} className="pf-tile">
              <button className={`rp-chip${t.plus ? " on" : ""}`} aria-label={t.plus ? "A strength: make it a weakness" : "A weakness: make it a strength"} onClick={() => put({ tiles: f.tiles.map((x, j) => (j === i ? { ...x, plus: !x.plus } : x)) }, false)}>{t.plus ? "+" : "−"}</button>
              <input className="rp-inp" value={t.t} maxLength={22} aria-label={`Tile ${i + 1}`} onChange={e => put({ tiles: f.tiles.map((x, j) => (j === i ? { ...x, t: e.target.value } : x)) })} /><small>{t.t.length}/22</small>
              <button className="rp-icon sm" aria-label={`Remove tile ${i + 1}`} onClick={() => put({ tiles: f.tiles.filter((_, j) => j !== i) }, false)}><Trash2 size={13} /></button></div>)}
            {f.tiles.length < 4 && <button className="rp-btn sm" onClick={() => put({ tiles: [...f.tiles, { t: "", plus: true }] }, false)}><Plus size={13} /> Add a tile</button>}</div></> },
        { id: "pshots", name: "From your Live Analysis", ask: "Two Game Shots that show it", fields: ["shots."], sum: f.shots.map(s => s.caption).filter(Boolean).join(" · "), body: <>{lockNote("pshots")}
          {[0, 1].map(i => <div key={i} className="ff-sit" data-ff={`shots.${i}`} tabIndex={-1}>
            <div className="pf-photo" style={{ marginBottom: 8 }}><b className="pf-k">Game Shot {i + 1}</b>
              <button className="rp-btn sm" onClick={() => ctx.shots(i)}>{f.shots[i]?.src ? "Change" : "Add a Game Shot"}</button>
              {f.shots[i]?.src && <button className="rp-icon sm" aria-label={`Remove Game Shot ${i + 1}`} onClick={() => put({ shots: f.shots.filter((_, j) => j !== i) }, false)}><Trash2 size={13} /></button>}</div>
            {f.shots[i] && field("Caption", f.shots[i].caption, v => put({ shots: f.shots.map((x, j) => (j === i ? { ...x, caption: v } : x)) }), { max: 48, id: `shots.${i}.caption`, count: true })}
          </div>)}</> },
        { id: "pwatched", name: "Matches watched", ask: "Where you watched him", fields: ["matches."], sum: f.matches.map(m => m.match).join(" · "), body: <>{lockNote("pwatched")}
          <p className="rp-note">These come from your Game Reports where he has a badge. Edit the line, and type the grade.</p>
          {f.matches.map((m, i) => <div key={i} className="ff-sit">
            <div className="ff-three">{field("Date", m.date, v => put({ matches: f.matches.map((x, j) => (j === i ? { ...x, date: v } : x)) }), { max: 8, id: `matches.${i}.date` })}
              {field("Match", m.match, v => put({ matches: f.matches.map((x, j) => (j === i ? { ...x, match: v } : x)) }), { max: 30, id: `matches.${i}.match` })}
              {field("Grade", m.grade, v => put({ matches: f.matches.map((x, j) => (j === i ? { ...x, grade: v.replace(/[^0-9.]/g, "") } : x)) }), { max: 3, id: `matches.${i}.grade` })}</div>
            {field("One line", m.line, v => put({ matches: f.matches.map((x, j) => (j === i ? { ...x, line: v } : x)) }), { max: 48, id: `matches.${i}.line`, count: true })}
            <button className="rp-btn sm" onClick={() => put({ matches: f.matches.filter((_, j) => j !== i) }, false)}><Trash2 size={13} /> Remove</button>
          </div>)}
          {f.matches.length < 3 && <button className="rp-btn sm" onClick={() => put({ matches: [...f.matches, { date: "", match: "", line: "", grade: "" }] }, false)}><Plus size={13} /> Add a match</button>}</> },
      ]
    }
  }
}
function Verdict({ v, put, field }: { v: string; put: (v: string) => void; field: Field }) {
  return <>
    <div className="rp-cols" style={{ marginBottom: 10 }}>{VERDICTS.map(x => <button key={x} className={`rp-chip${v === x ? " on" : ""}`} onClick={() => put(x)}>{x}</button>)}</div>
    {field("Verdict", v, put, { max: 24, ph: "Or type your own", id: "verdict", count: true })}
  </>
}

export const PF_CSS = `
  .pf-player { display: flex; flex-direction: column; }
  .pf-name { position: relative; }
  .pf-hints { position: absolute; z-index: 5; top: 62px; left: 0; right: 0; background: #1a1d22; border: 1px solid rgba(255,255,255,.12); border-radius: 10px; padding: 4px; box-shadow: 0 12px 30px rgba(0,0,0,.45); }
  .pf-hints button { display: flex; width: 100%; justify-content: space-between; gap: 10px; padding: 8px 10px; border: none; background: none; color: inherit; border-radius: 7px; cursor: pointer; text-align: left; font: 500 14px 'Inter', sans-serif; }
  .pf-hints button:hover, .pf-hints button:focus-visible { background: rgba(216,243,74,.12); outline: none; } .pf-hints span { color: #9aa0aa; font-size: 12.5px; }
  .pf-cols { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .pf-sw { width: 26px; height: 26px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; } .pf-sw.on { outline: 2px solid #d8f34a; outline-offset: 2px; }
  .pf-pick { width: 26px; height: 26px; border-radius: 6px; overflow: hidden; border: 1px solid rgba(255,255,255,.2); cursor: pointer; } .pf-pick input { width: 40px; height: 40px; margin: -7px; border: none; padding: 0; cursor: pointer; }
  .pf-photo { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .pf-zoom { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; align-items: center; margin-top: 8px; font-size: 12px; color: #9aa0aa; } .pf-zoom input { accent-color: #d8f34a; } .pf-zoom small { grid-column: 1 / -1; }
  .pf-k { font-size: 12px; color: #9aa0aa; line-height: 1.45; }
  .pf-pillars { display: grid; gap: 6px; margin-bottom: 12px; }
  .pf-pil { display: grid; grid-template-columns: minmax(0, 1.2fr) 1fr 26px; gap: 10px; align-items: center; font-size: 13.5px; } .pf-pil input[type=range] { accent-color: #d8f34a; width: 100%; } .pf-pil b { font: 800 20px 'Barlow Condensed', sans-serif; text-align: right; }
  .pf-total { display: flex; align-items: end; gap: 12px; margin-top: 6px; } .pf-total > b { font: 800 40px/1 'Barlow Condensed', sans-serif; color: #d8f34a; } .pf-total small { font-size: 18px; color: #9aa0aa; }
  .pf-rank { border-top: 1px solid rgba(128,128,128,.2); padding: 8px 0; } .pf-rank summary { cursor: pointer; display: flex; gap: 10px; align-items: center; font: 600 14px 'Inter', sans-serif; padding: 4px 0; list-style: none; }
  .pf-rank summary::-webkit-details-marker { display: none; } .pf-rank summary b { font: 800 20px 'Barlow Condensed', sans-serif; color: #d8f34a; width: 22px; } .pf-rank summary i { color: #9aa0aa; font-style: normal; font-weight: 400; }
  .pf-rank[open] summary { margin-bottom: 8px; }
  .pf-tile { display: grid; grid-template-columns: auto 1fr auto auto; gap: 8px; align-items: center; margin-bottom: 6px; } .pf-tile small { font: 500 11px 'JetBrains Mono', monospace; color: #9aa0aa; }
  .ff-count-k { align-self: flex-end; font: 500 11px 'JetBrains Mono', monospace; color: #9aa0aa; margin-top: -2px; }
`
export { NO_PLAYER }
