export type Parte = { nota: number | null; peso: number }
/** Cuánto hay que sacar en lo que falta para llegar a la meta. Los pesos son porcentajes. */
export function necesito(partes: Parte[], meta: number, maximo: number): { tipo: 'incompleto' } | { tipo: 'cerrado'; final: number } | { tipo: 'ya' } | { tipo: 'imposible'; tope: number } | { tipo: 'falta'; nota: number } {
  const total = partes.reduce((a, p) => a + p.peso, 0)
  if (!partes.length || Math.abs(total - 100) > 0.5) return { tipo: 'incompleto' }
  const hecho = partes.reduce((a, p) => a + (p.nota ?? 0) * p.peso, 0) / 100
  const falta = partes.filter((p) => p.nota === null).reduce((a, p) => a + p.peso, 0) / 100
  if (!falta) return { tipo: 'cerrado', final: Math.round(hecho * 100) / 100 }
  const n = (meta - hecho) / falta
  if (n <= 0) return { tipo: 'ya' }
  if (n > maximo + 1e-9) return { tipo: 'imposible', tope: Math.round((hecho + falta * maximo) * 100) / 100 }
  return { tipo: 'falta', nota: Math.ceil(n * 100 - 1e-6) / 100 }
}
