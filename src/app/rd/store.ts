import { supabase } from "../lib/supabase"
import { stripHandleSuffix } from "../lib/account"
import { readBrand } from "../brand/brand"
import { downloadShot } from "../analysis/model"
import { preparePhoto } from "../report/media"
import { readDoc, type Doc } from "./model"
import type { BrandLite } from "./ctx"
import type { SavedBlock } from "./tpl/blank"

/* Report and Design's saving and loading. Pieces are rows in "reports" (the document in data, v: 2). Folders, the bin
   clock and which tips you've seen live in profiles.report_board; your own templates in profiles.report_templates.
   Pictures you add go to your private folder in the report-media bucket. No new tables. */

const db = supabase as any
export type Me = { uid: string; handle: string; brand: BrandLite; club: string | null }
export type Row = { id: string; title: string; updated_at: string; doc: Doc }
export type Folder = { id: string; name: string; ids: string[] }
export type Board = { groups?: Folder[]; tips?: string[]; saved?: SavedBlock[] }

export async function me(): Promise<Me | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await db.from("profiles").select("handle, brand, favorite_club").eq("id", user.id).maybeSingle()
  const handle = stripHandleSuffix(data?.handle || "you", user.id, user.email)
  const b = readBrand(data?.brand)
  return { uid: user.id, handle, club: data?.favorite_club ?? null, brand: { color: b.color, color2: b.color2 ?? "#1d4ed8", logo: b.logo, initial: (handle[0] ?? "Y").toUpperCase() } }
}

export async function listDocs(uid: string): Promise<{ rows: Row[]; old: number }> {
  const { data, error } = await supabase.from("reports").select("id, title, updated_at, data").eq("user_id", uid).order("updated_at", { ascending: false }).limit(1000)
  if (error) throw error
  const rows: Row[] = []
  let old = 0
  for (const r of data ?? []) { const doc = readDoc(r.data); if (doc) rows.push({ id: r.id, title: r.title, updated_at: r.updated_at, doc }); else old++ }
  return { rows, old }
}

export async function loadDoc(uid: string, id: string): Promise<Row | null> {
  const { data } = await supabase.from("reports").select("id, title, updated_at, data").eq("id", id).eq("user_id", uid).maybeSingle()
  const doc = data ? readDoc(data.data) : null
  return data && doc ? { id: data.id, title: data.title, updated_at: data.updated_at, doc } : null
}

export async function saveDoc(uid: string, id: string, title: string, doc: Doc): Promise<void> {
  const { error } = await db.from("reports").upsert({ id, user_id: uid, title: title.slice(0, 80), data: doc })
  if (error) throw error
}

export async function deleteDocs(uid: string, ids: string[]): Promise<void> {
  if (!ids.length) return
  const { error } = await supabase.from("reports").delete().in("id", ids).eq("user_id", uid)
  if (error) throw error
  for (const id of ids) {
    try {
      const { data } = await supabase.storage.from("report-media").list(`${uid}/${id}`, { limit: 200 })
      if (data?.length) await supabase.storage.from("report-media").remove(data.map((f: { name: string }) => `${uid}/${id}/${f.name}`))
    } catch { /* pictures stay; nothing points at them */ }
  }
}

export async function getBoard(uid: string): Promise<{ board: Board; templates: Doc[] }> {
  const { data } = await db.from("profiles").select("report_board, report_templates").eq("id", uid).maybeSingle()
  const b = data?.report_board && typeof data.report_board === "object" && !Array.isArray(data.report_board) ? data.report_board : {}
  const t = Array.isArray(data?.report_templates) ? data.report_templates.map(readDoc).filter(Boolean) as Doc[] : []
  return { board: b.rd ?? {}, templates: t }
}
export async function setBoard(uid: string, board: Board): Promise<void> {
  const { data } = await db.from("profiles").select("report_board").eq("id", uid).maybeSingle()
  const cur = data?.report_board && typeof data.report_board === "object" && !Array.isArray(data.report_board) ? data.report_board : {}
  await db.from("profiles").update({ report_board: { ...cur, rd: board } }).eq("id", uid)
}
export async function setTemplates(uid: string, list: Doc[]): Promise<void> {
  const { data } = await db.from("profiles").select("report_templates").eq("id", uid).maybeSingle()
  const old = (Array.isArray(data?.report_templates) ? data.report_templates : []).filter((t: unknown) => !readDoc(t))
  const { error } = await db.from("profiles").update({ report_templates: [...old, ...list].slice(-40) }).eq("id", uid)
  if (error) throw error
}

/** Your Live Analysis Game Shots, newest first */
export async function listShots(uid: string): Promise<{ id: string; name: string; src: string }[]> {
  const { data } = await db.from("analysis_items").select("id, title, path:data->>path, head:data->notes->>head").is("deleted_at", null).eq("user_id", uid).eq("kind", "shot").order("updated_at", { ascending: false }).limit(60)
  return (data ?? []).filter((r: any) => typeof r.path === "string").map((r: any) => ({ id: r.id, name: (r.title || r.head || "Game Shot").trim(), src: "shot:" + r.path }))
}

/** A picture from your computer: made smaller, stored in your folder, returned as an address the page can keep */
export async function uploadPic(uid: string, docId: string, file: File): Promise<string> {
  const p = await preparePhoto(file)
  const path = `${uid}/${docId}/${Math.random().toString(36).slice(2, 10)}.${p.ext}`
  const { error } = await supabase.storage.from("report-media").upload(path, p.blob, { contentType: p.ext === "png" ? "image/png" : "image/jpeg", upsert: true, cacheControl: "31536000" })
  if (error) return p.data // couldn't store it: keep it inside the piece
  picCache.set("media:" + path, Promise.resolve(p.data))
  return "media:" + path
}

const picCache = new Map<string, Promise<string | null>>()
/** Turns a stored picture address into something an <img> can show (and an export can carry) */
export function resolvePic(src: string): Promise<string | null> {
  if (!src || src.startsWith("data:") || src.startsWith("/") || src.startsWith("http") || src.startsWith("blob:")) return Promise.resolve(src || null)
  if (!picCache.has(src)) {
    picCache.set(src, (async () => {
      if (src.startsWith("shot:")) return downloadShot(src.slice(5))
      if (src.startsWith("media:")) {
        const { data } = await supabase.storage.from("report-media").download(src.slice(6))
        if (!data) return null
        return await new Promise<string>(ok => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.readAsDataURL(data) })
      }
      return null
    })().catch(() => null))
  }
  return picCache.get(src)!
}

/** Real fixtures and squads (football-data.org through our own function). null: not switched on yet, use the examples */
export async function fixtures(team: string): Promise<{ fixtures: import("./model").Fixture[]; squads: import("./model").Squad[]; team?: string } | null> {
  try {
    const { data, error } = await supabase.functions.invoke("rd-fixtures", { body: { team } })
    if (error || !data || data.skipped) return null
    return data
  } catch { return null }
}
