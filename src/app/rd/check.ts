import { plain, type Doc } from "./model"
import type { TplDef } from "./tpl/types"

/* The ready check before Post: the mistakes people notice. Each item points at the place to fix it. */

export type CheckItem = { id: "fit" | "lone" | "questions" | "source"; ok: boolean; text: string; el?: HTMLElement | null }

/** Words on the last line of an element: how many, and how many lines there are */
export function lastLine(el: HTMLElement): { lines: number; last: number } {
  const tops: number[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const r = document.createRange()
  let n: Node | null
  while ((n = walker.nextNode())) {
    const t = n.textContent ?? ""
    const re = /[^\s ]+/g
    let m: RegExpExecArray | null
    while ((m = re.exec(t))) {
      r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length)
      const rects = r.getClientRects()
      if (rects.length) tops.push(Math.round(rects[rects.length - 1].top))
    }
  }
  if (!tops.length) return { lines: 0, last: 0 }
  const lines: number[] = []
  for (const t of tops) if (!lines.some(l => Math.abs(l - t) < 4)) lines.push(t)
  const lastTop = Math.max(...lines)
  return { lines: lines.length, last: tops.filter(t => Math.abs(t - lastTop) < 4).length }
}

export function readyCheck(page: HTMLElement, doc: Doc, def: TplDef): CheckItem[] {
  // one-line headlines: they shrink to fit; flagged only if one would have to shrink past a third of its size
  const fits = [...page.querySelectorAll<HTMLElement>(".rd-fit")]
  const tooLong = fits.find(el => el.scrollWidth > el.clientWidth + 1)
  // lone words: any written block whose last line holds one or two words while its other lines are full
  const lone = [...page.querySelectorAll<HTMLElement>(".rd-t:not(.rd-fit):not(.is-empty):not([data-single])")].find(el => {
    const words = plain(el.innerHTML).split(" ").filter(Boolean).length
    if (words < 4) return false
    const { lines, last } = lastLine(el)
    return lines > 1 && last <= 2
  })
  const asks = [...page.querySelectorAll<HTMLElement>(".rd-t.is-empty")].filter(el => el.dataset.ask)
  const src = def.source ? plain(doc.f[def.source]) : "x"
  return [
    { id: "fit", ok: !tooLong, text: tooLong ? "A headline is too long for one line" : "Every headline fits on one line", el: tooLong },
    { id: "lone", ok: !lone, text: lone ? "A line ends with a word on its own" : "No lone word at the end of a line", el: lone },
    { id: "questions", ok: !asks.length, text: asks.length ? `${asks.length} block${asks.length === 1 ? "" : "s"} still show${asks.length === 1 ? "s" : ""} the question` : "No block still shows its question", el: asks[0] },
    { id: "source", ok: !!src, text: src ? "Source line filled in" : "Source line is empty", el: def.source ? page.querySelector<HTMLElement>(`[data-f="${def.source}"]`) : null },
  ]
}
