/** Todo el estado de la app. Se guarda en el teléfono al instante; la nube viene después (nube.ts). */
import { useSyncExternalStore } from 'react'
import * as Crypto from 'expo-crypto'
import * as disco from './disco'
import type { Ciclo, Coleccion, Estado, Recuerdo, Registro } from './tipos'

export const uid = () => Crypto.randomUUID()
export const MODULOS_INICIALES = ['enfoque', 'balanza', 'ciclo', 'metas', 'energia', 'calculadora']
const CICLO: Ciclo = { activo: false, duracion: 28, periodo: 5, dias: {} }
export const vacio = (): Estado => ({
  perfil: { nombre: '', carrera: '', institucion: '', moneda: 'EUR', bienvenida: false },
  ajustes: { tema: 'auto', candado: false, modulos: MODULOS_INICIALES, avisos: false, noche: false },
  asignaturas: [], eventos: [], diario: [], movimientos: [], comidas: [], metas: [], recuerdos: [], cofres: [], borrados: {},
  sesiones: [], tarjetas: [], examenes: [], ciclo: CICLO, chat: [], sellos: {}, cuidados: {}, reloj: null, duena: null, tablero: null,
})

let estado: Estado = vacio()
const oyentes = new Set<() => void>()
const pendientes = new Set<keyof Estado>()
let espera: ReturnType<typeof setTimeout> | null = null

export function cargar() {
  const base = vacio() as any
  for (const k of Object.keys(base)) {
    const t = disco.leer(k)
    if (!t) continue
    try {
      const v = JSON.parse(t)
      base[k] = v && base[k] && typeof v === 'object' && !Array.isArray(v) ? { ...base[k], ...v } : v
    } catch { /* un archivo roto no tira la app: esa parte arranca vacía */ }
  }
  estado = base
  oyentes.forEach((f) => f())
}
/** Baja al disco lo que cambió. Se llama solo, y también al salir de la app. */
export function bajar() {
  if (espera) clearTimeout(espera)
  espera = null
  for (const k of pendientes) disco.guardar(k, JSON.stringify(estado[k]))
  pendientes.clear()
}
export const ver = () => estado
export function poner(cambio: Partial<Estado>) {
  estado = { ...estado, ...cambio }
  for (const k of Object.keys(cambio)) pendientes.add(k as keyof Estado)
  if (!espera) espera = setTimeout(bajar, 250)
  oyentes.forEach((f) => f())
}
const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }
/** Una parte del estado. El selector tiene que devolver algo que ya esté en el estado (no armar objetos nuevos). */
export function usar<T>(sel: (e: Estado) => T): T {
  return useSyncExternalStore(oir, () => sel(estado), () => sel(estado))
}

let alCambiar: () => void = () => {}
/** nube.ts se anota acá para subir un rato después de cada cambio. */
export const avisarA = (f: () => void) => { alCambiar = f }

type De<C extends Coleccion> = Estado[C][number]
export function agregar<C extends Coleccion>(c: C, r: Omit<De<C>, 'id'> & { id?: string }): De<C> {
  const nuevo = { ...r, id: r.id ?? uid(), _sucio: true, _v: 1 } as De<C>
  poner({ [c]: [nuevo, ...(estado[c] as Registro[])] } as any)
  alCambiar()
  return nuevo
}
export function cambiar<C extends Coleccion>(c: C, id: string, x: Partial<De<C>> | ((r: De<C>) => Partial<De<C>>)) {
  poner({ [c]: (estado[c] as any[]).map((r) => (r.id === id ? { ...r, ...(typeof x === 'function' ? (x as any)(r) : x), _sucio: true, _v: (r._v ?? 0) + 1 } : r)) } as any)
  alCambiar()
}
export function borrar(c: Coleccion, id: string) {
  const r = (estado[c] as Registro[]).find((x) => x.id === id)
  if (!r) return
  const borrados = r._nube ? { ...estado.borrados, [c]: [...(estado.borrados[c] ?? []), id] } : estado.borrados
  const mas: Partial<Estado> = {}
  if (c === 'asignaturas') { mas.tarjetas = estado.tarjetas.filter((t) => t.asignaturaId !== id); mas.examenes = estado.examenes.filter((t) => t.asignaturaId !== id) }
  if (c === 'diario') mas.sellos = Object.fromEntries(Object.entries(estado.sellos).filter(([, v]) => v !== id))
  if (c === 'recuerdos') for (const m of [(r as Recuerdo).foto, (r as Recuerdo).video]) if (m?.startsWith('m:')) disco.quitarMedio(m.slice(2))
  if ((c === 'recuerdos' || c === 'diario') && estado.cofres.some((x) => x.piezas.includes(id))) mas.cofres = estado.cofres.map((x) => (x.piezas.includes(id) ? { ...x, piezas: x.piezas.filter((p) => p !== id), _sucio: true, _v: (x._v ?? 0) + 1 } : x))
  poner({ [c]: (estado[c] as Registro[]).filter((x) => x.id !== id), borrados, ...mas } as any)
  alCambiar()
}
/** Después de vaciar la app: que las fotos tampoco queden en el teléfono. */
export function limpiar() { const todo = JSON.stringify(estado); void disco.limpiarMedios((n) => todo.includes(n)) }
/** Deja la app como recién instalada (conserva el tema). */
export function empezarDeNuevo() {
  poner({ ...vacio(), ajustes: { ...vacio().ajustes, tema: estado.ajustes.tema } })
  bajar()
  limpiar()
}
