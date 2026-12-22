import { Falla } from '@/servidor/nan'
import { bien, corriente, mal, permiso, quien } from '@/servidor/puerta'
import { hacer } from '@/servidor/tareas'

export const OPTIONS = permiso
export async function POST(req: Request) {
  try {
    await quien(req)
    let b: any
    try { b = await req.json() } catch { throw new Falla(400, 'Pedido vacío.') }
    const r = await hacer(String(b?.tarea ?? ''), b?.datos ?? {})
    return 'flujo' in r ? corriente(r.flujo) : bien(r.json)
  } catch (e) { return mal(e) }
}
