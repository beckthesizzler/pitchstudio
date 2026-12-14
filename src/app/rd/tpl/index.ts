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
import { matrix } from "./matrix"
import { iconGrid } from "./iconGrid"
import { venn } from "./venn"
import { article } from "./article"
import { zones } from "./zones"
import { blank } from "./blank"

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
  matrix,
  iconGrid,
  venn,
  article,
  zones,
  blank,
}
export const tplOf = (id: TplId) => TEMPLATES[id]
