import type { TplId } from "../model"
import type { TplDef } from "./types"
import { gameReport } from "./gameReport"
import { micro } from "./micro"
import { journal } from "./journal"
import { twoState } from "./twoState"
import { playerReport, playerCard } from "./player"
import { playerAnalysis } from "./playerAnalysis"
import { compared } from "./compared"
import { top } from "./top"
import { phaseWheel } from "./phaseWheel"

/* Every template, by id */
export const TEMPLATES: Record<string, TplDef> = {
  gameReport,
  micro,
  journal,
  twoState,
  playerReport,
  playerCard,
  playerAnalysis,
  compared,
  top,
  phaseWheel,
}
export const tplOf = (id: TplId) => TEMPLATES[id]
