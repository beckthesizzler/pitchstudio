import { memo, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Page } from "./page"
import type { BrandLite, PageCtx } from "./ctx"
import type { Doc } from "./model"
import { TEMPLATES } from "./tpl"

/* A page drawn small: the same page as the editor and the export, scaled down. h: crop to this height (from the top);
   without it the whole page shows. */

const noop = () => {}
export const Thumb = memo(function Thumb({ doc, w, h, handle, brand }: { doc: Doc; w: number; h?: number; handle: string; brand: BrandLite }) {
  const def = TEMPLATES[doc.tpl]
  const box = useRef<HTMLDivElement>(null)
  const [ph, setPh] = useState(0)
  const pw = def ? def.width(doc) : 800
  const s = w / pw
  useLayoutEffect(() => {
    const el = box.current?.firstElementChild as HTMLElement | null
    if (!el) return
    const ro = new ResizeObserver(() => setPh(el.offsetHeight))
    ro.observe(el); setPh(el.offsetHeight)
    return () => ro.disconnect()
  }, [doc])
  const ctx: PageCtx = useMemo(() => ({ doc, edit: false, set: noop, sel: null, select: noop, handle, brand, squads: [], pickPic: noop, tip: noop, guide: noop }), [doc, handle, brand])
  if (!def) return null
  return (
    <div style={{ width: w, height: h ?? (ph ? ph * s : w * 1.25), overflow: "hidden", position: "relative", flex: "none" }}>
      <div ref={box} style={{ transform: `scale(${s})`, transformOrigin: "top left", width: pw, pointerEvents: "none" }}>
        <Page ctx={ctx} />
      </div>
    </div>
  )
})
