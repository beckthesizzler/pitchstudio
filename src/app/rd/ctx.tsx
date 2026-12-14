import { createContext, useContext } from "react"
import type { Doc, Squad } from "./model"

/* What every block on the page can reach: the document, whether it is being edited, and the creator's brand. */
export type BrandLite = { color: string; color2: string; logo: string | null; initial: string }
export type PageCtx = {
  doc: Doc
  edit: boolean                          // false for thumbnails, exports and shared pages
  set: (fn: (d: Doc) => void) => void     // change the document (a copy is changed, then saved)
  sel: string | null                      // the selected block
  select: (id: string | null) => void
  handle: string
  brand: BrandLite
  squads: Squad[]                         // the two teams (ours first), for names and formations
  pickPic: (key: string) => void          // ask for a Game Shot for a picture spot
  tip: (id: "drag" | "shot" | "post" | "blank") => void
  guide: (key: string) => void            // what the Guide shows (a field or block key)
  saveBlock?: (id: string) => void        // blank pages: keep a block in "Saved blocks"
}

const noop = () => {}
export const Ctx = createContext<PageCtx>({
  doc: null as unknown as Doc, edit: false, set: noop, sel: null, select: noop, handle: "you", brand: { color: "#a50044", color2: "#1d4ed8", logo: null, initial: "Y" },
  squads: [], pickPic: noop, tip: noop, guide: noop,
})
export const usePage = () => useContext(Ctx)
