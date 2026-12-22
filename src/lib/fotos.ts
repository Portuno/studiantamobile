import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { decir } from '@/ui/piezas'

/** Elige o saca una foto y la deja en un tamaño razonable. null: no eligió. */
export async function elegir(de: 'camara' | 'galeria', lado = 1600): Promise<{ uri: string; datos: string } | null> {
  if (de === 'camara') {
    const p = await ImagePicker.requestCameraPermissionsAsync()
    if (!p.granted) { decir('Falta el permiso de la cámara', 'Podés darlo en los ajustes del teléfono, o elegir una foto de la galería.'); return null }
  }
  const r = await (de === 'camara' ? ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 }) : ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 }))
  const a = r.canceled ? null : r.assets[0]
  if (!a) return null
  const m = ImageManipulator.manipulate(a.uri)
  if (Math.max(a.width, a.height) > lado) m.resize(a.width >= a.height ? { width: lado } : { height: lado })
  const s = await (await m.renderAsync()).saveAsync({ compress: 0.72, format: SaveFormat.JPEG, base64: true })
  return { uri: s.uri, datos: `data:image/jpeg;base64,${s.base64}` }
}
