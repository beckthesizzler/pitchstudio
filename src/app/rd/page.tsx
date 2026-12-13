import { useMemo, type CSSProperties } from "react"
import { Ctx, type PageCtx } from "./ctx"
import type { Doc } from "./model"
import { palVars } from "./tokens"
import { TEMPLATES } from "./tpl"
import { TEXT_CSS } from "./text"
import { PITCH_CSS } from "./pitch"
import { BLOCK_CSS } from "./blocks"
import { PARTS_CSS } from "./parts"
import { TPL_CSS } from "./tpl/css"

/* One page, drawn the same way everywhere: in the editor, in thumbnails and in exports. */

export const PAGE_CSS = TEXT_CSS + PITCH_CSS + BLOCK_CSS + PARTS_CSS + TPL_CSS

export function Page({ ctx, exporting, style, className }: { ctx: PageCtx; exporting?: boolean; style?: CSSProperties; className?: string }) {
  const def = TEMPLATES[ctx.doc.tpl]
  const pals = def.palettes(ctx.doc.mode)
  const pal = pals[Math.min(ctx.doc.pal, pals.length - 1)] ?? pals[0]
  const vars = useMemo(() => palVars(pal), [pal])
  const View = def.View
  return (
    <Ctx.Provider value={ctx}>
      <div className={`rd-page rd-${ctx.doc.tpl}${ctx.edit ? " rd-edit" : ""}${exporting ? " rd-export" : ""}${className ? " " + className : ""}`}
        style={{ ...(vars as CSSProperties), width: def.width(ctx.doc), ...style }}
        onPointerDown={ctx.edit ? e => { if (e.target === e.currentTarget) ctx.select(null) } : undefined}>
        <View />
      </div>
    </Ctx.Provider>
  )
}
