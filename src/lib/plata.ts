import type { Movimiento } from './tipos.ts'
export const MONEDAS = ['EUR', 'ARS', 'USD', 'MXN', 'CLP', 'COP', 'UYU', 'PEN', 'BRL', 'GBP']
const SIGNO: Record<string, string> = { ARS: '$', USD: 'US$', MXN: '$', CLP: '$', COP: '$', UYU: '$U', PEN: 'S/', BRL: 'R$', GBP: '£' }
/** Escrito a mano y no con Intl, que en cada teléfono sale distinto: "$ 227.499,50", "12,50 €". */
export function plata(n: number, moneda: string): string {
  const [e, d] = Math.abs(n).toFixed(2).split('.')
  const x = e.replace(/\B(?=(\d{3})+$)/g, '.') + (d === '00' ? '' : `,${d}`)
  return (n < 0 ? '−' : '') + (moneda === 'EUR' ? `${x} €` : `${SIGNO[moneda] ?? moneda} ${x}`)
}
/** "1.234,50", "1234.5" o "12,5" → número. null si no es un monto. */
export function leerMonto(t: string): number | null {
  let s = t.replace(/[^\d.,]/g, '')
  if (!/\d/.test(s)) return null
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.')
  const dec = Math.max(c, p)
  // Un solo tipo de separador con tres cifras detrás es de miles (1.500), no decimal.
  const miles = dec >= 0 && s.length - dec - 1 === 3 && (c < 0 || p < 0)
  s = dec < 0 || miles ? s.replace(/[.,]/g, '') : s.slice(0, dec).replace(/[.,]/g, '') + '.' + s.slice(dec + 1)
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}
export function mes(ms: Movimiento[], k: string) {
  const del = ms.filter((m) => m.date.slice(0, 7) === k)
  const suma = (f: (m: Movimiento) => boolean) => Math.round(del.filter((m) => m.status === 'Completado' && f(m)).reduce((a, m) => a + m.amount, 0) * 100) / 100
  const entro = suma((m) => m.type === 'Ingreso'), fijos = suma((m) => m.type === 'Egreso' && !m.is_extra), extras = suma((m) => m.type === 'Egreso' && m.is_extra)
  const por = new Map<string, number>()
  for (const m of del) if (m.type === 'Egreso' && m.status === 'Completado') { const t = (!m._cerrado && m.tags[0]) || 'Otros'; por.set(t, (por.get(t) ?? 0) + m.amount) }
  return { del, entro, fijos, extras, queda: Math.round((entro - fijos - extras) * 100) / 100, etiquetas: [...por].sort((a, b) => b[1] - a[1]) }
}
