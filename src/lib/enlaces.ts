/** Enlaces pegados o compartidos: qué son y cómo se llaman. Sin dependencias: corre en el teléfono y en el servidor. */
export type Enlace = { url: string; titulo: string; sitio: string; imagen?: string }
/** Lo que se pudo leer adentro. `fuente`: la página entera, el texto que acompaña a una publicación, o además lo que se dice en el video. */
export type Lectura = Enlace & { texto: string; autor?: string; fuente: 'pagina' | 'pie' | 'voz' }
export type ClaseEnlace = 'lugar' | 'cancion' | 'video' | 'enlace'
const SITIOS: [RegExp, ClaseEnlace, string][] = [
  [/^(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+\/maps)/, 'lugar', 'Google Maps'], [/^maps\.apple\.com/, 'lugar', 'Mapas'],
  [/^(open\.spotify\.com|spotify\.link)/, 'cancion', 'Spotify'], [/^music\.apple\.com/, 'cancion', 'Apple Music'], [/^music\.youtube\.com/, 'cancion', 'YouTube Music'], [/^(www\.)?deezer\.com|^link\.deezer\.com/, 'cancion', 'Deezer'],
  [/^((www\.|m\.)?youtube\.com|youtu\.be)/, 'video', 'YouTube'], [/^((www|vm|vt)\.)?tiktok\.com/, 'video', 'TikTok'],
  [/^(www\.)?instagram\.com\/(reels?|tv)\//, 'video', 'Instagram'], [/^(www\.)?instagram\.com/, 'enlace', 'Instagram'], [/^((www|mobile)\.)?(x|twitter)\.com/, 'enlace', 'X'], [/^(www\.)?threads\.(net|com)/, 'enlace', 'Threads'],
  [/^((www|m|web)\.)?facebook\.com\/(reel|watch|share\/[rv])\b|^fb\.watch/, 'video', 'Facebook'], [/^((www|m|web)\.)?facebook\.com/, 'enlace', 'Facebook'], [/^((www|old|m)\.)?reddit\.com|^redd\.it/, 'enlace', 'Reddit'], [/^(www\.)?linkedin\.com|^lnkd\.in/, 'enlace', 'LinkedIn'], [/^(([a-z]+\.)?pinterest\.[a-z.]+|pin\.it)/, 'enlace', 'Pinterest'],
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
function etiquetas(html: string) {
  const m: Record<string, string> = {}
  for (const [t] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const k = t.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1].toLowerCase(), v = t.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    if (k && v && !(k in m)) m[k] = limpio(v[1] ?? v[2] ?? '')
  }
  return m
}
/** Título e imagen de una página, de sus etiquetas para compartir. `url` es la dirección a la que se llegó. */
export function leerHtml(html: string, url: string, m = etiquetas(html)): Omit<Enlace, 'url'> {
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
/** Un texto entre comillas de los datos de una página, ya sin barras. */
const deJson = (s?: string) => { try { return s ? (JSON.parse(`"${s}"`) as string) : '' } catch { return '' } }
/** HTML a texto corrido, con un renglón por párrafo. */
export function aTexto(h: string): string {
  return h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|button|iframe|template|select)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<li\b[^>]*>/gi, '\n- ').replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr|\/section|\/ul|\/ol|\/blockquote)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .split('\n').map(limpio).filter((x) => x && x !== '-').join('\n')
}
const SIRVEN = /^(Recipe|Event|.*Event|Product|Book|Movie|TVSeries|Course|Place|LocalBusiness|Restaurant|HowTo|FAQPage|JobPosting|.*Article|BlogPosting)$/
const CAMPOS = ['@type', 'name', 'headline', 'description', 'author', 'datePublished', 'startDate', 'endDate', 'location', 'address', 'offers', 'price', 'priceCurrency', 'recipeIngredient', 'recipeInstructions', 'recipeYield', 'totalTime', 'prepTime', 'cookTime', 'text', 'step', 'itemListElement', 'mainEntity', 'acceptedAnswer', 'genre', 'director', 'numberOfPages', 'telephone', 'openingHours', 'streetAddress', 'addressLocality', 'articleBody']
/** Los datos ordenados que muchas páginas traen para los buscadores: recetas, eventos, productos… */
export function ordenados(html: string): string {
  const out: string[] = []
  const poda = (v: any, n = 0): any => n > 5 ? undefined : Array.isArray(v) ? v.slice(0, 60).map((x) => poda(x, n + 1)) : v && typeof v === 'object' ? Object.fromEntries(CAMPOS.filter((k) => v[k] !== undefined).map((k) => [k, poda(v[k], n + 1)])) : typeof v === 'string' ? aTexto(v).slice(0, 4000) : v
  for (const [, t] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) try {
    const j = JSON.parse(t.trim()), xs = [j].flat().flatMap((x: any) => (x?.['@graph'] ? [x['@graph']].flat() : [x]))
    for (const x of xs) if ([x?.['@type']].flat().some((k) => SIRVEN.test(String(k)))) out.push(JSON.stringify(poda(x)))
  } catch { /* mal escrito: se saltea */ }
  return out.join('\n').slice(0, 9000)
}
/** Lo que dice adentro de la página, según el sitio. */
export function leerAdentro(html: string, url: string, m = etiquetas(html)): { texto: string; autor?: string; fuente: Lectura['fuente'] } {
  const sitio = sitioDe(url), pie = m['og:description'] || m.description || ''
  if (sitio === 'YouTube') return { texto: deJson(html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1]).slice(0, 6000) || pie, autor: deJson(html.match(/"ownerChannelName":"((?:[^"\\]|\\.)*)"/)?.[1]) || undefined, fuente: 'pie' }
  if (sitio === 'TikTok') return { texto: deJson(html.match(/"desc":"((?:[^"\\]|\\.)*)"/)?.[1]) || pie, autor: deJson(html.match(/"nickname":"((?:[^"\\]|\\.)*)"/)?.[1]) || undefined, fuente: 'pie' }
  // «6.766 likes, 29 comments - alguien el 29 de septiembre: "texto"»
  if (sitio === 'Instagram') { const t = pie.match(/^[^"“]*?-\s*(\S+)[^"“]*:\s*["“]([\s\S]*)["”]\.?\s*$/); return { texto: t?.[2] ?? pie, autor: t?.[1], fuente: 'pie' } }
  if (['Facebook', 'Threads', 'X', 'Pinterest', 'LinkedIn', 'Reddit'].includes(sitio)) return { texto: pie, fuente: 'pie' }
  const cuerpo = [...html.matchAll(/<(article|main)\b[^>]*>[\s\S]*?<\/\1\s*>/gi)].map((x) => aTexto(x[0])).sort((a, b) => b.length - a.length)[0] ?? ''
  const todo = cuerpo.length > 400 ? cuerpo : aTexto(html.match(/<body\b[^>]*>([\s\S]*)/i)?.[1] ?? '')
  return { texto: [pie, ordenados(html), todo].filter(Boolean).join('\n\n').slice(0, 16_000), autor: m.author || m['article:author'] || undefined, fuente: 'pagina' }
}
const CABEZA = { 'user-agent': 'Mozilla/5.0 (compatible; StudiantaBot/1.0; vista previa)', 'accept-language': 'es' }
/** Va a buscar la página y la lee. Si no se puede, el enlace se guarda igual, con el nombre del sitio. */
export async function traerEnlace(url: string, ir: typeof fetch = fetch): Promise<Lectura> {
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 12_000)
  const pide = async (u: string, tipo: string) => { const r = await ir(u, { signal: corte.signal, headers: { ...CABEZA, accept: tipo } }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r }
  try {
    // X no muestra nada sin entrar, pero da el texto para quien quiera citarlo.
    if (sitioDe(url) === 'X' && /\/status\/\d+/.test(url)) {
      const j: any = await (await pide(`https://publish.x.com/oembed?omit_script=1&dnt=1&lang=es&url=${encodeURIComponent(url)}`, 'application/json')).json()
      const texto = aTexto(String(j.html ?? '').match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '')
      return { url, titulo: `${j.author_name}: ${texto.replace(/\s+/g, ' ')}`.slice(0, 160), sitio: 'X', texto, autor: j.author_name, fuente: 'pie' }
    }
    if (sitioDe(url) === 'Reddit') {
      const j: any = await (await pide(`https://www.reddit.com/oembed?url=${encodeURIComponent(url)}`, 'application/json')).json()
      return { url, titulo: String(j.title ?? '').slice(0, 160), sitio: 'Reddit', texto: String(j.title ?? ''), autor: j.author_name, fuente: 'pie' }
    }
    const r = await pide(url, 'text/html')
    if (!/html/.test(r.headers.get('content-type') ?? '')) throw new Error('no es una página')
    const html = (await r.text()).slice(0, 1_800_000), fin = r.url || url, m = etiquetas(html)
    const x: Lectura = { url, ...leerHtml(html, fin, m), ...leerAdentro(html, fin, m) }
    if (x.sitio === 'Instagram' && x.autor && x.texto) x.titulo = `${x.autor}: ${x.texto.replace(/\s+/g, ' ')}`.slice(0, 160)
    if (x.sitio === 'TikTok') {
      if (!x.titulo || /^tiktok/i.test(x.titulo)) x.titulo = (x.autor && x.texto ? `${x.autor}: ${x.texto}` : x.texto || x.titulo).slice(0, 160)
      x.imagen ??= deJson(html.match(/"(?:originCover|cover)":"(https?:(?:[^"\\]|\\.)*)"/)?.[1]) || undefined
      // Muchos traen sus subtítulos: es lo que se dice en el video.
      const subs = [...html.matchAll(/"LanguageCodeName":"([\w-]+)"[^{}]*?"Url":"((?:[^"\\]|\\.)*)"|"Url":"((?:[^"\\]|\\.)*)"[^{}]*?"LanguageCodeName":"([\w-]+)"/g)].map((s) => ({ l: s[1] ?? s[4], u: deJson(s[2] ?? s[3]) }))
      const s = subs.find((z) => /^spa/.test(z.l)) ?? subs[0]
      if (s?.u) try { const v = deSubtitulos(await (await pide(s.u, 'text/vtt')).text()); if (v.length > 30) { x.texto = `${x.texto}\n\nLo que se dice en el video:\n${v}`.slice(0, 16_000); x.fuente = 'voz' } } catch { /* sin subtítulos alcanza con el texto */ }
    }
    return x
  } catch { return { url, titulo: '', sitio: sitioDe(url), texto: '', fuente: 'pie' } } finally { clearTimeout(t) }
}
export const deSubtitulos = (v: string) => v.split(/\r?\n/).filter((l) => l.trim() && !/^(WEBVTT|NOTE|Kind:|Language:|\d+$)|-->/.test(l)).map((l) => limpio(l.replace(/<[^>]+>/g, ''))).filter((l, i, xs) => l !== xs[i - 1]).join(' ')
