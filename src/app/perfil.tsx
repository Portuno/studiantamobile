import { useState } from 'react'
import { Platform, View } from 'react-native'
import { router } from 'expo-router'
import * as LocalAuthentication from 'expo-local-authentication'
import Constants from 'expo-constants'
import * as Sharing from 'expo-sharing'
import { empezarDeNuevo, poner, usar, ver } from '@/lib/almacen'
import { avisarExamenes, avisarNoche, permiso } from '@/lib/avisos'
import * as disco from '@/lib/disco'
import { clave } from '@/lib/fechas'
import { guardarPerfil, salir, sincronizar, usarNube } from '@/lib/nube'
import { MONEDAS } from '@/lib/plata'
import type { Ajustes } from '@/lib/tipos'
import { MODULOS } from '@/ui/modulos'
import { Aviso, Boton, Campo, decir, Ficha, Fila, Pantalla, preguntar, Seccion, T, Tarjeta } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'

export default function Perfil() {
  const p = usar((e) => e.perfil)
  const a = usar((e) => e.ajustes)
  const sellos = usar((e) => e.sellos)
  const nube = usarNube()
  const [va, setVa] = useState(false)
  const n = Object.keys(sellos).length
  const aj = (x: Partial<Ajustes>) => poner({ ajustes: { ...ver().ajustes, ...x } })
  const pf = (x: Partial<typeof p>) => poner({ perfil: { ...ver().perfil, ...x } })
  const candado = async () => {
    if (a.candado) return aj({ candado: false })
    if (!(await LocalAuthentication.isEnrolledAsync())) return decir('Este teléfono no tiene bloqueo', 'Poné huella, cara o clave en los ajustes del teléfono y volvé.')
    if ((await LocalAuthentication.authenticateAsync({ promptMessage: 'Poner candado a Studianta' })).success) aj({ candado: true })
  }
  const avisos = async () => {
    if (!a.avisos && !(await permiso())) return decir('Falta el permiso de avisos', 'Podés darlo en los ajustes del teléfono.')
    aj({ avisos: !a.avisos }); void avisarExamenes()
  }
  const noche = async () => {
    if (!a.noche && !(await permiso())) return decir('Falta el permiso de avisos', 'Podés darlo en los ajustes del teléfono.')
    aj({ noche: !a.noche }); void avisarNoche()
  }
  const exportar = async () => {
    const e: any = { ...ver() }; delete e.duena; delete e.tablero; delete e.borrados
    const u = disco.escribirSalida(`studianta-${clave()}.json`, JSON.stringify(e, null, 2))
    if (Platform.OS !== 'web') await Sharing.shareAsync(u, { mimeType: 'application/json' })
  }
  const irse = () => preguntar('¿Cerrar sesión?', `Tus cosas quedan en tu cuenta. En este teléfono se borran, incluidos ${nube.album ? '' : 'las fotos y videos de tu álbum, tus cofres, '}el ciclo, las tarjetas y los exámenes de práctica, que solo viven acá.`, 'Cerrar sesión', async () => { setVa(true); try { await salir(true); router.replace('/') } catch (e: any) { decir('Todavía no', e.message) } finally { setVa(false) } })
  return (
    <Pantalla volver titulo="Tu perfil">
      <View style={{ alignItems: 'center', gap: 8 }}><Sello t={96} apagado={!n} /><T tipo="lectura" suave>{n ? `${n} ${n === 1 ? 'día sellado' : 'días sellados'}` : 'Todavía no sellaste ningún día'}</T></View>
      <Seccion titulo="Cuenta">
        {nube.id ? <Tarjeta><T>{nube.correo}</T><T tipo="nota">{nube.fase === 'subiendo' ? 'Sincronizando' : nube.fase === 'error' ? 'Sin sincronizar' : 'Al día con studianta.com'}</T>{nube.fase === 'error' && <><T tipo="nota">{nube.error}</T><Boton clase="linea" onPress={() => void sincronizar()}>Probar de nuevo</Boton></>}{!nube.album && nube.fase !== 'subiendo' && <T tipo="nota">Las fotos, videos y cofres de tu álbum están solo en este teléfono.</T>}</Tarjeta>
          : <><T suave>Sin cuenta, todo queda en este teléfono. Con cuenta se guarda en studianta.com y podés usar el Oráculo.</T><Boton icono="nube" onPress={() => router.push('/entrar')}>Entrar o crear cuenta</Boton></>}
      </Seccion>
      <Seccion titulo="Vos">
        <Campo rotulo="Nombre" value={p.nombre} onChangeText={(t) => pf({ nombre: t })} onEndEditing={() => void guardarPerfil()} />
        <Campo rotulo="Qué estudiás" value={p.carrera} onChangeText={(t) => pf({ carrera: t })} onEndEditing={() => void guardarPerfil()} />
        <Campo rotulo="Dónde" value={p.institucion} onChangeText={(t) => pf({ institucion: t })} onEndEditing={() => void guardarPerfil()} />
        <T tipo="rotulo" suave>Moneda</T><Fila>{MONEDAS.map((m) => <Ficha key={m} puesta={p.moneda === m} onPress={() => { pf({ moneda: m }); void guardarPerfil() }}>{m}</Ficha>)}</Fila>
      </Seccion>
      <Seccion titulo="Tus módulos"><Fila>{MODULOS.map((m) => <Ficha key={m.id} icono={m.icono} puesta={a.modulos.includes(m.id)} onPress={() => aj({ modulos: a.modulos.includes(m.id) ? a.modulos.filter((x) => x !== m.id) : [...a.modulos, m.id] })}>{m.nombre}</Ficha>)}</Fila></Seccion>
      <Seccion titulo="Aspecto"><Fila>{([['auto', 'Como el teléfono'], ['dia', 'Día'], ['noche', 'Noche']] as const).map(([k, t]) => <Ficha key={k} puesta={a.tema === k} onPress={() => aj({ tema: k })}>{t}</Ficha>)}</Fila></Seccion>
      {Platform.OS !== 'web' && <Seccion titulo="Privacidad y avisos"><Fila><Ficha icono="candado" puesta={a.candado} onPress={() => void candado()}>Pedir huella al abrir</Ficha><Ficha icono="calendario" puesta={a.avisos} onPress={() => void avisos()}>Avisarme la víspera de un examen</Ficha><Ficha icono="luna" puesta={a.noche} onPress={() => void noche()}>Recordarme sellar el día</Ficha></Fila></Seccion>}
      <Seccion titulo="Tus datos">
        <Boton clase="linea" icono="compartir" onPress={() => void exportar()}>Descargar todo lo mío</Boton>
        {nube.id ? <Boton clase="peligro" icono="salir" cargando={va} onPress={irse}>Cerrar sesión</Boton> : <Boton clase="peligro" icono="basura" onPress={() => preguntar('¿Borrar todo?', 'Se borra lo que anotaste en este teléfono y no se puede recuperar.', 'Borrar todo', () => { empezarDeNuevo(); router.replace('/') })}>Borrar todo de este teléfono</Boton>}
        {nube.id ? null : <Aviso>Si desinstalás la app sin cuenta, lo que anotaste se pierde.</Aviso>}
      </Seccion>
      <T tipo="nota" centro>Studianta {Constants.expoConfig?.version}</T>
    </Pantalla>
  )
}
