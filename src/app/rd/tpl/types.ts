import type { ComponentType } from "react"
import type { Doc, Door, Fixture, Squad, TplId } from "../model"
import type { Pal } from "../tokens"

/* What a template is: its door, name, time to make, modes, palettes, the page, its finished example, and how it opens
   on your own match or player (Pick). The Guide explains each block with the example's own answer. */

export type Guide = { title: string; q: string; ex?: string }
export type PlayerPick = { name: string; full?: string; club: string; pos: string; age?: string; num?: string; nat?: string; foot?: string; height?: string }
export type PickInput = { fixture?: Fixture; us?: Squad; them?: Squad; player?: PlayerPick; issue: number; notes?: string }

export type TplDef = {
  id: TplId
  door: "match" | "player" | "idea" | "none"
  name: string
  /** the piece's name when it depends on the mode (Top 5 or Top 10) */
  nameOf?: (d: Doc) => string
  mins: string
  blurb?: string
  modes?: { id: string; name: string }[]
  palettes: (mode: string) => Pal[]
  width: (d: Doc) => number
  View: ComponentType
  example: (mode: string) => Doc
  pick?: (p: PickInput, mode: string) => Doc
  guide: Record<string, Guide>
  exampleOf?: string            // "Barcelona 2–1 Man City": what the Guide says the example is
  fit?: string[]                // headlines that must stay on one line
  source?: string               // the field holding the source line
  pages?: (d: Doc) => number
  /** names for the page tabs in the editor */
  pageNames?: string[]
  /** a one-click companion made from this piece (Player Report → Player Card) */
  makes?: { tpl: string; label: string; from: (d: Doc) => Doc }
}
export type { Door }
