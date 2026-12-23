/** Enlaces pegados o compartidos: qué son y cómo se llaman. Sin dependencias: corre en el teléfono y en el servidor. */
export type Enlace = { url: string; titulo: string; sitio: string; imagen?: string }
export type ClaseEnlace = 'lugar' | 'cancion' | 'video' | 'enlace'
const SITIOS: [RegExp, ClaseEnlace, string][] = [
  [/^(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+\/maps)/, 'lugar', 'Google Maps'], [/^maps\.apple\.com/, 'lugar', 'Mapas'],
  [/^(open\.spotify\.com|spotify\.link)/, 'cancion', 'Spotify'], [/^music\.apple\.com/, 'cancion', 'Apple Music'], [/^music\.youtube\.com/, 'cancion', 'YouTube Music'], [/^(www\.)?deezer\.com|^link\.deezer\.com/, 'cancion', 'Deezer'],
  [/^((www\.|m\.)?youtube\.com|youtu\.be)/, 'video', 'YouTube'], [/^((www|vm|vt)\.)?tiktok\.com/, 'video', 'TikTok'],
  [/^(www\.)?instagram\.com/, 'enlace', 'Instagram'], [/^(([a-z]+\.)?pinterest\.[a-z.]+|pin\.it)/, 'enlace', 'Pinterest'],
]
const partes = (u: string) => { const x = new URL(u); return { host: x.hostname.toLowerCase(), todo: (x.hostname + x.pathname).toLowerCase(), x } }
/** El primer enlace que haya en un texto (lo que comparte Spotify o Maps viene con frases alrededor). */
export function buscarUrl(t: string): string | null {
  let u = t.match(/https?:\/\/[^\s<>"']+/i)?.[0] ?? (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t.trim()) ? `https://${t.trim()}` : null)
  if (!u) return null
  u = u.replace(/[).,;!?]+$/, '')
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : null } catch { return null }
}
export function claseDe(url?: string): ClaseEnlace { try { const p = partes(url!); return SITIOS.find(([r]) => r.test(p.todo))?.[1] ?? 'enlace' } catch { return 'enlace' } }
export function sitioDe(url: string): string { try { const p = partes(url); return SITIOS.find(([r]) => r.test(p.todo))?.[2] ?? p.host.replace(/^www\./, '') } catch { return '' } }
const ENT: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }
const limpio = (t: string) => t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
  const n = e[0] === '#' ? parseInt(e[1].toLowerCase() === 'x' ? e.slice(2) : e.slice(1), e[1].toLowerCase() === 'x' ? 16 : 10) : NaN
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ENT[e.toLowerCase()] ?? m
}).replace(/\s+/g, ' ').trim()
/** Título e imagen de una página, de sus etiquetas para compartir. `url` es la dirección a la que se llegó. */
export function leerHtml(html: string, url: string): Omit<Enlace, 'url'> {
  const m: Record<string, string> = {}
  for (const [t] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const k = t.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1].toLowerCase(), v = t.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    if (k && v && !(k in m)) m[k] = limpio(v[1] ?? v[2] ?? '')
  }
  const sitio = sitioDe(url)
  let titulo = m['og:title'] || m['twitter:title'] || limpio(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '')
  let imagen: string | undefined = m['og:image'] || m['twitter:image'] || undefined
  if (claseDe(url) === 'lugar') {
    // Maps no siempre dice el nombre del lugar en el título, pero va en la dirección.
    const lugar = url.match(/\/maps\/place\/([^/@?]+)/)?.[1]
    if (/^google maps$/i.test(titulo)) titulo = ''
    if (!titulo && lugar) try { titulo = decodeURIComponent(lugar.replace(/\+/g, ' ')) } catch {}
    if (imagen && /center=0\.0/.test(imagen)) imagen = undefined
  }
  if (sitio === 'Spotify') { const quien = m['og:description']?.split(' · ')[0]; if (quien && quien.length < 60 && !titulo.includes(quien)) titulo = `${titulo} · ${quien}` }
  try { if (imagen) imagen = new URL(imagen, url).href } catch { imagen = undefined }
  if (imagen && !/^https:/.test(imagen)) imagen = undefined
  return { titulo: titulo.slice(0, 160), sitio, imagen }
}
/** Va a buscar la página. Si no se puede, el enlace se guarda igual, con el nombre del sitio. */
export async function traerEnlace(url: string, ir: typeof fetch = fetch): Promise<Enlace> {
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 9000)
  try {
    const r = await ir(url, { signal: corte.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; StudiantaBot/1.0; vista previa)', accept: 'text/html', 'accept-language': 'es' } })
    if (!r.ok || !/html/.test(r.headers.get('content-type') ?? '')) throw new Error('no es una página')
    return { url, ...leerHtml((await r.text()).slice(0, 900_000), r.url || url) }
  } catch { return { url, titulo: '', sitio: sitioDe(url) } } finally { clearTimeout(t) }
}
