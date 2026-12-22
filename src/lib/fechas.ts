export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const dos = (n: number) => String(n).padStart(2, '0')
/** AAAA-MM-DD en hora local. */
export const clave = (d: Date = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
/** De AAAA-MM-DD a fecha local (al mediodía: ningún cambio de hora la corre de día). */
export const deClave = (k: string) => { const [a, m, d] = k.slice(0, 10).split('-').map(Number); return new Date(a, (m || 1) - 1, d || 1, 12) }
/** El día local de una fecha guardada: un día solo se respeta tal cual; con hora, se pasa a hora local. */
export const diaDe = (iso: string) => (iso.length <= 10 ? iso : /T00:00:00(\.0+)?(Z|\+00:00)?$/.test(iso) ? iso.slice(0, 10) : clave(new Date(iso)))
export const sumar = (k: string, n: number) => { const d = deClave(k); d.setDate(d.getDate() + n); return clave(d) }
export const entre = (a: string, b: string) => Math.round((deClave(b).getTime() - deClave(a).getTime()) / 864e5)
export const horaDe = (d: Date = new Date()) => `${dos(d.getHours())}:${dos(d.getMinutes())}`
export const corta = (h?: string) => (h ? h.slice(0, 5) : '')
export const largo = (k: string) => { const d = deClave(k); return `${DIAS[d.getDay()].toLowerCase()} ${d.getDate()} de ${MESES[d.getMonth()]}` }
export const medio = (k: string) => { const d = deClave(k); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}` }
export const cuando = (k: string, hoy = clave()) => {
  const n = entre(hoy, k)
  return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === -1 ? 'ayer' : n > 1 && n < 7 ? `el ${DIAS[deClave(k).getDay()].toLowerCase()}` : n >= 7 ? `en ${n} días` : `hace ${-n} días`
}
/** Lo que se escribe a mano: 5/3, 05-03-2027 o 2027-03-05 → AAAA-MM-DD (null si no es una fecha). */
export function leerFecha(t: string, hoy = clave()): string | null {
  const s = t.trim()
  let a: number, m: number, d: number
  let r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (r) [a, m, d] = [+r[1], +r[2], +r[3]]
  else {
    r = s.match(/^(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?$/)
    if (!r) return null
    d = +r[1]; m = +r[2]; a = r[3] ? (r[3].length === 2 ? 2000 + +r[3] : +r[3]) : +hoy.slice(0, 4)
  }
  const f = new Date(a, m - 1, d, 12)
  return f.getFullYear() === a && f.getMonth() === m - 1 && f.getDate() === d ? clave(f) : null
}
export function leerHora(t: string): string | null {
  const r = t.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?$/)
  return r && +r[1] < 24 && +(r[2] ?? 0) < 60 ? `${dos(+r[1])}:${r[2] ?? '00'}` : null
}
/** Las semanas (de lunes a domingo) que cubren un mes. */
export function mesEnSemanas(anio: number, mes: number): string[][] {
  const inicio = new Date(anio, mes, 1, 12)
  inicio.setDate(1 - ((inicio.getDay() + 6) % 7))
  const out: string[][] = []
  for (let k = clave(inicio); ; ) {
    out.push(Array.from({ length: 7 }, (_, i) => sumar(k, i)))
    k = sumar(k, 7)
    const d = deClave(k)
    if (d.getFullYear() * 12 + d.getMonth() > anio * 12 + mes) return out
  }
}
