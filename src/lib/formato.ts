export type Formato = 'negrita' | 'cursiva' | 'lista'
/** Pone o saca negrita, cursiva o lista en lo elegido. `a` y `b`: dónde queda la selección. */
export function darFormato(t: string, a: number, b: number, f: Formato): { t: string; a: number; b: number } {
  a = Math.max(0, Math.min(a, t.length)); b = Math.max(a, Math.min(b, t.length))
  if (f === 'lista') {
    const i = t.lastIndexOf('\n', a - 1) + 1, j = t.indexOf('\n', b) < 0 ? t.length : t.indexOf('\n', b)
    const ls = t.slice(i, j).split('\n'), saca = ls.every((l) => l.startsWith('- '))
    const n = ls.map((l) => (saca ? l.slice(2) : l.startsWith('- ') ? l : `- ${l}`)).join('\n')
    return { t: t.slice(0, i) + n + t.slice(j), a: i + n.length, b: i + n.length }
  }
  const m = f === 'negrita' ? '**' : '*'
  // Los espacios de los bordes quedan afuera: «** hola**» no se lee como negrita.
  while (a < b && /\s/.test(t[a])) a++
  while (b > a && /\s/.test(t[b - 1])) b--
  const antes = t.slice(0, a), despues = t.slice(b)
  const cuantos = (s: string, alFinal: boolean) => (alFinal ? s.match(/\*+$/) : s.match(/^\*+/))?.[0].length ?? 0
  const x = cuantos(antes, true), y = cuantos(despues, false)
  const puesto = f === 'negrita' ? x >= 2 && y >= 2 : x % 2 === 1 && y % 2 === 1
  if (puesto) return { t: antes.slice(0, -m.length) + t.slice(a, b) + despues.slice(m.length), a: a - m.length, b: b - m.length }
  // Un solo renglón por vez: la negrita no cruza párrafos.
  const medio = t.slice(a, b).split('\n').map((l) => (l.trim() || a === b ? `${m}${l}${m}` : l)).join('\n')
  return a === b ? { t: antes + medio + despues, a: a + m.length, b: a + m.length } : { t: antes + medio + despues, a: medio.includes('\n') ? a + medio.length : a + m.length, b: medio.includes('\n') ? a + medio.length : a + medio.length - m.length }
}
