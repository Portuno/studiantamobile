import { conectado } from '@/servidor/nan'
import { bien } from '@/servidor/puerta'

/** Dice si el servidor llega a NaN con su clave. No la muestra ni gasta créditos. */
export async function GET() { return bien({ oraculo: await conectado() }) }
