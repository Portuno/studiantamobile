/** Los colores de studianta.com (colores.md), día y noche. */
import { useColorScheme } from 'react-native'
import { usar } from '@/lib/almacen'
import type { Animo } from '@/lib/tipos'

const dia = {
  noche: false, fondo: '#FFF0F5', fondo2: '#FDEEF4', papel: '#FFFAFC', hundido: '#FCE4EC', borde: '#F8C8DC',
  tinta: '#4A233E', suave: '#8B5E75', rosa: '#E35B8F', rosaTinta: '#B8396A', sobreRosa: '#FFFFFF',
  oro: '#D4AF37', oroTinta: '#80641A', velo: 'rgba(74,35,62,0.42)', barra: '#FFF9FB', peligro: '#B3261E',
  papeles: ['#FBE1EB', '#EBE3F8', '#FBF0D6', '#DFEDE5', '#E1EAF6'],
}
const noche: typeof dia = {
  noche: true, fondo: '#1A1A2E', fondo2: '#151525', papel: '#262440', hundido: '#302B4F', borde: 'rgba(166,138,86,0.34)',
  tinta: '#E9E6E4', suave: '#A9A2C0', rosa: '#C77DFF', rosaTinta: '#D9A6FF', sobreRosa: '#1A1A2E',
  oro: '#C9A96A', oroTinta: '#D6BC86', velo: 'rgba(8,8,18,0.66)', barra: '#151525', peligro: '#FFB4AB',
  papeles: ['#43293F', '#362F5E', '#40382B', '#28403C', '#2A3757'],
}
export type Tema = typeof dia
export function useTema(): Tema {
  const sistema = useColorScheme()
  const t = usar((e) => e.ajustes.tema)
  return t === 'noche' || (t === 'auto' && sistema === 'dark') ? noche : dia
}
export const F = {
  titulo: 'Marcellus_400Regular',
  cuerpo: 'EBGaramond_400Regular', cuerpoM: 'EBGaramond_500Medium', cuerpoB: 'EBGaramond_600SemiBold', cuerpoI: 'EBGaramond_400Regular_Italic',
  ui: 'Inter_400Regular', uiM: 'Inter_500Medium', uiB: 'Inter_600SemiBold',
}
export const ANIMOS: { id: Animo; colores: [string, string, string]; icono: string }[] = [
  { id: 'Radiante', colores: ['#FFD700', '#FFA500', '#FF6347'], icono: 'sol' },
  { id: 'Enfocada', colores: ['#9370DB', '#BA55D3', '#E35B8F'], icono: 'blanco' },
  { id: 'Equilibrada', colores: ['#87CEEB', '#9370DB', '#8B5E75'], icono: 'viento' },
  { id: 'Agotada', colores: ['#4A233E', '#6B4C7A', '#8B5E75'], icono: 'luna' },
  { id: 'Estresada', colores: ['#FFD700', '#FF6347', '#E35B8F'], icono: 'rayo' },
]
/** Un color fijo por materia, de la misma familia. */
const MATERIAS = ['#E35B8F', '#9370DB', '#C9962B', '#4E8FA8', '#8B5E75', '#D9745B', '#5E8F73']
const numero = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
/** El papel de una tarjeta: siempre el mismo para la misma pieza. */
export const papelDe = (c: Tema, id: string) => c.papeles[numero(id) % c.papeles.length]
export const colorDe = (id: string) => MATERIAS[numero(id) % MATERIAS.length]
