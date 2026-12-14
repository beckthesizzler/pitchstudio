import { useLayoutEffect, useRef, type CSSProperties, type ElementType } from "react"
import { usePage } from "./ctx"

/* Words on the page. Click any text and type. An unwritten field shows the question it answers, in grey italic, until
   you write (never in an export). Bold (⌘B) and the accent colour (⌘I) are the only marks, and they travel with the words.
   When a field isn't being typed in, the last three words are held together and compound terms (build-up, 4-2-3-1) never
   break, so no line ends with one or two words on their own. */

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" }
export const esc = (s: string) => s.replace(/[&<>]/g, c => ESC[c])

/** Only <b>, <em> and <br> survive, whatever was pasted or typed */
export function clean(html: string): string {
  const box = document.createElement("div")
  box.innerHTML = html
  const out: string[] = []
  const walk = (n: Node, b: boolean, e: boolean) => {
    if (n.nodeType === 3) { out.push(esc((n.textContent ?? "").replace(/ /g, " "))); return }
    if (n.nodeType !== 1) return
    const el = n as HTMLElement, tag = el.tagName
    if (tag === "BR") { out.push("<br>"); return }
    const fw = el.style?.fontWeight
    const nb = b || tag === "B" || tag === "STRONG" || fw === "bold" || Number(fw) >= 600
    const ne = e || tag === "EM" || tag === "I"
    const block = (tag === "DIV" || tag === "P") && out.length > 0
    if (block) out.push("<br>")
    if (nb && !b) out.push("<b>")
    if (ne && !e) out.push("<em>")
    el.childNodes.forEach(c => walk(c, nb, ne))
    if (ne && !e) out.push("</em>")
    if (nb && !b) out.push("</b>")
  }
  box.childNodes.forEach(c => walk(c, false, false))
  return out.join("").replace(/(<br>)+$/, "").replace(/<b><\/b>|<em><\/em>/g, "").replace(/‑/g, "-")
}

/** The stored words as shown when nobody is typing: the last three words glued, compound terms kept whole */
export function show(html: string, glue = true): string {
  if (!html) return ""
  // keep hyphenated terms whole (text only, never inside a tag)
  const kept = html.split(/(<[^>]+>)/).map(s => (s.startsWith("<") ? s : s.replace(/([^\s<>]+-[^\s<>]+)/g, m => `<span class="nw">${m}</span>`))).join("")
  const parts = kept.split(/(<[^>]+>)/)
  if (glue) {
    // glue the last two gaps between words, if the last three words are short enough to sit on one line together
    let gaps = 0, chars = 0, stop = false
    for (let i = parts.length - 1; i >= 0 && gaps < 2 && !stop; i--) {
      const s = parts[i]
      if (s.startsWith("<")) { if (/^<br/.test(s)) stop = true; continue }
      let t = s
      for (let j = t.length - 1; j >= 0 && gaps < 2; j--) {
        if (t[j] === " ") {
          if (i === parts.length - 1 && j === t.length - 1) continue
          if (chars > 34) { stop = true; break }
          t = t.slice(0, j) + " " + t.slice(j + 1); gaps++
        } else chars++
      }
      parts[i] = t
    }
  }
  return parts.join("")
}

type TProps = {
  k: string                     // the field's key in the document
  q?: string                    // the question an unwritten field shows
  optional?: boolean            // an empty optional field is not flagged by the ready check
  as?: ElementType
  className?: string
  style?: CSSProperties
  single?: boolean              // one line: Enter does nothing
  fit?: number                  // keep on one line: the biggest font size; it shrinks to fit the width
  glue?: boolean                // hold the last words together (on by default)
  value?: string                // a value from outside the document (read only)
  onDone?: (text: string) => void
}

export function T({ k, q = "", as: Tag = "div", className, style, single, fit, glue = true, value, onDone, optional }: TProps) {
  const P = usePage()
  const ref = useRef<HTMLElement>(null)
  const html = value ?? P.doc.f[k] ?? ""
  const empty = !html.replace(/<[^>]+>/g, "").trim()

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || document.activeElement === el) return
    const next = show(html, glue && !fit)
    if (el.innerHTML !== next) el.innerHTML = next
    el.classList.toggle("is-empty", empty)
    if (fit) { fitLine(el, fit); document.fonts?.ready.then(() => { if (document.activeElement !== el) fitLine(el, fit) }) }
  })

  const editable = P.edit && value === undefined
  return (
    <Tag
      ref={ref as never}
      className={`rd-t${fit ? " rd-fit" : ""}${className ? " " + className : ""}`}
      style={fit ? { ...style, fontSize: fit } : style}
      data-f={k}
      data-single={single || undefined}
      data-q={P.edit ? q : ""}
      data-ask={q && !optional ? "1" : undefined}
      contentEditable={editable || undefined}
      suppressContentEditableWarning
      spellCheck={false}
      onFocus={() => P.guide(k)}
      onKeyDown={(e: React.KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && (e.key === "b" || e.key === "i")) { e.preventDefault(); document.execCommand(e.key === "b" ? "bold" : "italic") }
        if (e.key === "Enter" && (single || fit)) { e.preventDefault(); (e.target as HTMLElement).blur() }
        if (e.key === "Escape") (e.target as HTMLElement).blur()
      }}
      onInput={(e: React.FormEvent) => {
        const el = e.currentTarget as HTMLElement
        el.classList.toggle("is-empty", !el.textContent?.trim())
        if (fit) fitLine(el, fit)
        const v = clean(el.innerHTML)
        P.set(d => { d.f[k] = v })
      }}
      onBlur={(e: React.FocusEvent) => {
        const el = e.currentTarget as HTMLElement
        const v = clean(el.innerHTML)
        if (!el.textContent?.trim()) el.innerHTML = ""
        P.set(d => { d.f[k] = v })
        el.innerHTML = show(v, glue && !fit)
        el.classList.toggle("is-empty", !v.replace(/<[^>]+>/g, "").trim())
        if (fit) fitLine(el, fit)
        onDone?.(v)
      }}
      onPaste={(e: React.ClipboardEvent) => {
        e.preventDefault()
        const t = e.clipboardData.getData("text/plain")
        document.execCommand("insertText", false, single || fit ? t.replace(/\s+/g, " ") : t)
      }}
    />
  )
}

/** Shrinks an element's font until its words fit its width on one line (never wraps, never below a third of max) */
if (typeof document !== "undefined" && document.fonts) {
  // fonts arrive after the first draw: fit every one-line headline again when they do
  document.fonts.addEventListener?.("loadingdone", () => document.querySelectorAll<HTMLElement>(".rd-fit").forEach(el => { const m = Number(el.dataset.fit); if (m && document.activeElement !== el) fitLine(el, m) }))
}

export function fitLine(el: HTMLElement, max: number) {
  el.dataset.fit = String(max)
  el.style.fontSize = max + "px"
  const w = el.clientWidth
  if (!w) return
  let size = max
  for (let i = 0; i < 4 && el.scrollWidth > w + 0.5; i++) {
    size = Math.max(max / 3, size * (w / el.scrollWidth) - 0.25)
    el.style.fontSize = size + "px"
  }
}

/** The shared CSS for words on the page */
export const TEXT_CSS = `
.rd-t { outline: none; overflow-wrap: break-word; }
.rd-t:not(.rd-fit) { text-wrap: pretty; }
.rd-t em { font-style: normal; color: var(--hl, var(--acc)); }
.rd-t b { font-weight: 700; }
.rd-t .nw { white-space: nowrap; }
.rd-fit { white-space: nowrap; overflow: hidden; text-overflow: clip; display: block; }
.rd-t.is-empty:before { content: attr(data-q); color: var(--q); font-style: italic; font-weight: 400; pointer-events: none; }
.rd-fit.is-empty:before { font-style: normal; }
.rd-edit .rd-t[contenteditable] { cursor: text; border-radius: 3px; transition: box-shadow .12s; }
.rd-edit .rd-t[contenteditable]:hover { box-shadow: 0 0 0 1.5px rgba(216,243,74,0.55); }
.rd-edit .rd-t[contenteditable]:focus { box-shadow: 0 0 0 2px #d8f34a; }
`
