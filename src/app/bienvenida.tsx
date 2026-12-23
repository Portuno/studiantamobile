import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MODULOS_INICIALES, poner, usar, ver } from '@/lib/almacen'
import { guardarPerfil } from '@/lib/nube'
import { MODULOS } from '@/ui/modulos'
import { Boton, Campo, Ficha, Fila, Fondo, T } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'

export default function Bienvenida() {
  const s = useSafeAreaInsets()
  const p = usar((e) => e.perfil)
  const [paso, setPaso] = useState(0)
  const [nombre, setNombre] = useState(p.nombre)
  const [carrera, setCarrera] = useState(p.carrera)
  const [mods, setMods] = useState(MODULOS_INICIALES)
  const terminar = () => {
    const m = MODULOS.map((x) => x.id).filter((x) => mods.includes(x))
    poner({ ajustes: { ...ver().ajustes, modulos: m }, ciclo: { ...ver().ciclo, activo: m.includes('ciclo') }, perfil: { ...ver().perfil, nombre: nombre.trim() || ver().perfil.nombre, carrera: carrera.trim() || ver().perfil.carrera, bienvenida: true } })
    void guardarPerfil()
  }
  return (
    <Fondo>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, paddingTop: s.top + 24, paddingBottom: s.bottom + 28, gap: 24, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          <View style={{ alignItems: 'center' }}><Sello t={paso ? 88 : 190} aro={paso ? [paso > 0, paso > 1, false] : undefined} /></View>
          {paso === 0 && <>
            <View style={{ gap: 12 }}><T tipo="grande" centro style={{ fontSize: 40, lineHeight: 48 }}>Studianta</T><T tipo="lectura" centro>Todo lo que una chica necesita, en un mismo lugar.</T></View>
            <View style={{ gap: 10 }}><Boton onPress={() => setPaso(1)}>Empezar</Boton><Boton clase="texto" onPress={() => router.push('/entrar')}>Ya tengo cuenta</Boton></View>
          </>}
          {paso === 1 && <>
            <T tipo="titulo" centro>¿Cómo te llamás?</T>
            <Campo rotulo="Tu nombre" value={nombre} onChangeText={setNombre} autoCapitalize="words" autoComplete="name-given" returnKeyType="next" />
            <Campo rotulo="Qué estudiás (opcional)" value={carrera} onChangeText={setCarrera} autoCapitalize="sentences" />
            <Boton apagado={!nombre.trim()} onPress={() => setPaso(2)}>Seguir</Boton>
          </>}
          {paso === 2 && <>
            <View style={{ gap: 8 }}><T tipo="titulo" centro>¿Qué querés tener a mano?</T><T tipo="lectura" suave centro>Tu álbum, materias, calendario y Oráculo ya están. Lo demás lo elegís vos y lo cambiás cuando quieras.</T></View>
            <Fila style={{ justifyContent: 'center' }}>{MODULOS.map((m) => <Ficha key={m.id} icono={m.icono} puesta={mods.includes(m.id)} onPress={() => setMods((x) => (x.includes(m.id) ? x.filter((y) => y !== m.id) : [...x, m.id]))}>{m.nombre}</Ficha>)}</Fila>
            <Boton onPress={terminar}>Abrir mi primera carta</Boton>
          </>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  )
}
