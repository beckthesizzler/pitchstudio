import { toCanvas } from "html-to-image"

/* Post: the page drawn into a picture. Fonts travel inside the picture (fetched once from Google Fonts, or from this
   page's own font files), so the export looks exactly like the page. */

const FAMILIES = "family=Barlow+Condensed:wght@500;600;700;800&family=Inter:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=JetBrains+Mono:wght@400;500;700&family=Kalam:wght@400;700&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400"
let cache: Promise<string> | null = null
const toData = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error("read")); r.readAsDataURL(b) })

async function inline(css: string, base: string): Promise<string> {
  const urls = [...new Set([...css.matchAll(/url\((['"]?)([^)'"]+)\1\)/g)].map(m => m[2]))]
  let out = css
  await Promise.all(urls.map(async u => {
    if (u.startsWith("data:")) return
    try { const abs = new URL(u, base).href; const d = await toData(await (await fetch(abs)).blob()); out = out.split(u).join(d) } catch { /* that face falls back */ }
  }))
  return out
}

export function fontCSS(): Promise<string> {
  if (!cache) cache = (async () => {
    // latin subsets only, to keep the picture small
    try {
      const css = await (await fetch(`https://fonts.googleapis.com/css2?${FAMILIES}&display=swap`)).text()
      const keep = css.split(/(?=\/\*)/).filter(b => /\/\*\s*latin(-ext)?\s*\*\//.test(b)).join("\n")
      if (keep.includes("@font-face")) return await inline(keep, "https://fonts.gstatic.com/")
    } catch { /* offline: use this page's own fonts */ }
    const own: string[] = []
    const walk = async (sheet: CSSStyleSheet) => {
      let rules: CSSRule[] = []
      try { rules = [...sheet.cssRules] } catch { return /* another site's sheet */ }
      for (const r of rules) {
        if (r instanceof CSSImportRule && r.styleSheet) await walk(r.styleSheet)
        else if (r instanceof CSSFontFaceRule && /Barlow|Inter|JetBrains|Kalam|Lora/.test(r.cssText) && !/cyrillic|greek|vietnamese/.test(r.cssText.toLowerCase())) own.push(await inline(r.cssText, sheet.href ?? location.href))
      }
    }
    for (const sheet of [...document.styleSheets]) await walk(sheet)
    return own.join("\n")
  })().catch(() => { cache = null; return "" })
  return cache
}

/** The page at twice its size */
export async function pageCanvas(el: HTMLElement, bg: string): Promise<HTMLCanvasElement> {
  const fontEmbedCSS = await fontCSS()
  await document.fonts.ready
  return toCanvas(el, { pixelRatio: 2, fontEmbedCSS, backgroundColor: bg, cacheBust: false, width: el.offsetWidth, height: el.offsetHeight, style: { transform: "none", margin: "0" } })
}

/** Fits the page into a frame (1080 × 1350 for X and Instagram) on its own background, nothing cropped */
export function fitInto(src: HTMLCanvasElement, W: number, H: number, bg: string): HTMLCanvasElement {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H
  const x = cv.getContext("2d")!
  x.fillStyle = bg; x.fillRect(0, 0, W, H)
  x.imageSmoothingQuality = "high"
  const s = Math.min(W / src.width, H / src.height)
  const w = src.width * s, h = src.height * s
  x.drawImage(src, (W - w) / 2, (H - h) / 2, w, h)
  return cv
}

export function download(cv: HTMLCanvasElement, name: string) {
  cv.toBlob(b => {
    if (!b) return
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }, "image/png")
}

export async function downloadPdf(pages: HTMLCanvasElement[], name: string) {
  const { jsPDF } = await import("jspdf")
  const first = pages[0]
  const pdf = new jsPDF({ orientation: first.width > first.height ? "l" : "p", unit: "px", format: [first.width / 2, first.height / 2], hotfixes: ["px_scaling"] })
  pages.forEach((cv, i) => {
    if (i) pdf.addPage([cv.width / 2, cv.height / 2], cv.width > cv.height ? "l" : "p")
    pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, cv.width / 2, cv.height / 2)
  })
  pdf.save(name)
}

/** A file name from the piece's title */
export const fileName = (title: string, ext: string) => (title.replace(/[^\p{L}\p{N} ._-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, 60) || "Report") + "." + ext
