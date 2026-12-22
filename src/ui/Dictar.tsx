import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable } from 'react-native'
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio'
import { router } from 'expo-router'
import { dictar, SinCuenta } from '@/lib/ia'
import { Icono } from './Icono'
import { decir, toque } from './piezas'
import { useTema } from './tema'

/** Tocar para hablar, tocar para terminar. El audio se pasa a texto y no se guarda. */
export function Dictar({ alTexto }: { alTexto: (t: string) => void }) {
  const c = useTema()
  const rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const [fase, setFase] = useState<'no' | 'oye' | 'piensa'>('no')
  const tope = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (tope.current) clearTimeout(tope.current) }, [])
  const terminar = async () => {
    if (tope.current) clearTimeout(tope.current)
    setFase('piensa')
    try {
      await rec.stop()
      await setAudioModeAsync({ allowsRecording: false })
      const t = rec.uri ? await dictar(rec.uri) : ''
      if (t) alTexto(t)
    } catch (e: any) { if (e instanceof SinCuenta) router.push('/entrar'); else decir('No se pudo pasar a texto', e?.message) } finally { setFase('no') }
  }
  const tocar = async () => {
    toque()
    if (fase === 'oye') return terminar()
    if (fase !== 'no') return
    try {
      if (!(await requestRecordingPermissionsAsync()).granted) { decir('Falta el permiso del micrófono', 'Podés darlo en los ajustes del teléfono.'); return }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      await rec.prepareToRecordAsync()
      rec.record()
      setFase('oye')
      tope.current = setTimeout(() => void terminar(), 180_000)
    } catch (e: any) { setFase('no'); decir('No se pudo grabar', e?.message) }
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={fase === 'oye' ? 'Terminar de dictar' : 'Dictar'} onPress={() => void tocar()} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: fase === 'oye' ? c.rosa : 'transparent' }}>
      {fase === 'piensa' ? <ActivityIndicator color={c.rosaTinta} /> : <Icono n={fase === 'oye' ? 'parar' : 'micro'} t={21} color={fase === 'oye' ? '#fff' : c.suave} />}
    </Pressable>
  )
}
