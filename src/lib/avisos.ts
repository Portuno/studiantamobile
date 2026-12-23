/** Avisos en el teléfono: el fin del reloj y la víspera de cada examen. Sin servidor. */
import { Platform } from 'react-native'
import type * as Tipos from 'expo-notifications'
import { preguntaDe } from './album'
import { ver } from './almacen'
import { proximosHitos } from './dia'
import { clave, deClave, sumar } from './fechas'

/** Se carga recién al usarlo: Expo Go no trae todo este módulo y no puede tirar la app. */
function modulo(): typeof Tipos | null {
  if (Platform.OS === 'web') return null
  try { return require('expo-notifications') } catch { return null }
}
export async function permiso(): Promise<boolean> {
  const N = modulo()
  if (!N) return false
  try {
    N.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) })
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('studianta', { name: 'Studianta', importance: N.AndroidImportance.DEFAULT })
    const p = await N.getPermissionsAsync()
    return p.granted || (await N.requestPermissionsAsync()).granted
  } catch { return false }
}
async function programar(id: string, cuando: Date, titulo: string, cuerpo: string) {
  const N = modulo()
  if (!N || cuando.getTime() <= Date.now()) return
  await N.scheduleNotificationAsync({ identifier: id, content: { title: titulo, body: cuerpo }, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: cuando, channelId: 'studianta' } })
}
export async function avisarReloj(fin: number | null) {
  const N = modulo()
  if (!N) return
  try {
    await N.cancelScheduledNotificationAsync('reloj').catch(() => {})
    if (fin && (await permiso())) await programar('reloj', new Date(fin), 'Se terminó la arena', 'Buen trabajo. Tomate un descanso.')
  } catch {}
}
/** Las próximas noches a las 21:30, si ese día no está sellado. Se rearma cada vez que se abre la app. */
export async function avisarNoche() {
  const N = modulo()
  if (!N) return
  try {
    for (const n of await N.getAllScheduledNotificationsAsync()) if (n.identifier.startsWith('noche-')) await N.cancelScheduledNotificationAsync(n.identifier)
    if (!ver().ajustes.noche) return
    for (let i = 0; i < 7; i++) {
      const k = sumar(clave(), i)
      if (ver().sellos[k]) continue
      const d = deClave(k); d.setHours(21, 30, 0, 0)
      await programar(`noche-${k}`, d, '¿Cómo fue hoy?', preguntaDe(k))
    }
  } catch {}
}
export async function avisarExamenes() {
  const N = modulo()
  if (!N) return
  try {
    for (const n of await N.getAllScheduledNotificationsAsync()) if (n.identifier.startsWith('hito-')) await N.cancelScheduledNotificationAsync(n.identifier)
    if (!ver().ajustes.avisos) return
    for (const h of proximosHitos(ver(), sumar(clave(), 1)).slice(0, 20)) {
      const d = deClave(sumar(h.fecha, -1)); d.setHours(19, 0, 0, 0)
      await programar(`hito-${h.hitoId}`, d, `Mañana: ${h.titulo}`, `${h.tipo} de ${h.asignatura}${h.hora ? ` a las ${h.hora}` : ''}.`)
    }
  } catch {}
}
