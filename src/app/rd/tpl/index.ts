import type { TplId } from "../model"
import type { TplDef } from "./types"
import { gameReport } from "./gameReport"
import { micro } from "./micro"
import { journal } from "./journal"
import { twoState } from "./twoState"

/* Every template, by id */
export const TEMPLATES: Record<string, TplDef> = {
  gameReport,
  micro,
  journal,
  twoState,
}
export const tplOf = (id: TplId) => TEMPLATES[id]
