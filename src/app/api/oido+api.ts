import { Falla, oir } from '@/servidor/nan'
import { bien, mal, permiso, quien } from '@/servidor/puerta'

export const OPTIONS = permiso
/** El dictado: llega el audio pelado en el cuerpo, vuelve el texto. No se guarda. */
export async function POST(req: Request) {
  try {
    await quien(req)
    const audio = await req.arrayBuffer()
    if (audio.byteLength < 800) throw new Falla(400, 'No se escuchó nada.')
    if (audio.byteLength > 20_000_000) throw new Falla(413, 'El audio es muy largo.')
    const tipo = req.headers.get('content-type') || 'audio/m4a'
    return bien({ texto: await oir(new Blob([audio], { type: tipo }), tipo === 'video/mp4' ? 'video.mp4' : tipo.includes('webm') ? 'voz.webm' : 'voz.m4a', !tipo.startsWith('video/')) })
  } catch (e) { return mal(e) }
}
