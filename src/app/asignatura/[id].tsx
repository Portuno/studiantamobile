import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as DocumentPicker from 'expo-document-picker'
import { agregar, borrar, cambiar, poner, uid, usar, ver } from '@/lib/almacen'
import { avisarExamenes } from '@/lib/avisos'
import { contexto, materialDe } from '@/lib/contexto'
import { clave, cuando, DIAS, diaDe, leerHora, medio, sumar } from '@/lib/fechas'
import { elegir } from '@/lib/fotos'
import { pedir, SinCuenta } from '@/lib/ia'
import * as disco from '@/lib/disco'
import type { Apunte, Asignatura, EstadoMateria, Hito, TipoHito } from '@/lib/tipos'
import { CampoFecha } from '@/ui/Fecha'
import { Dictar } from '@/ui/Dictar'
import { Icono } from '@/ui/Icono'
import { Aviso, Boton, BotonIcono, Campo, decir, Ficha, Fila, Hoja, Pantalla, preguntar, Seccion, T, Tarjeta, Vacio } from '@/ui/piezas'
import { F, useTema } from '@/ui/tema'

type Solapa = 'resumen' | 'apuntes' | 'estudiar'
export default function Materia() {
  const { id, solapa } = useLocalSearchParams<{ id: string; solapa?: Solapa }>()
  const a = usar((e) => e.asignaturas.find((x) => x.id === id))
  const [s, setS] = useState<Solapa>(solapa ?? 'resumen')
  const [editar, setEditar] = useState(false)
  if (!a) return <Pantalla volver titulo="Materia"><Vacio texto="Esta materia ya no está." boton="Ver mis materias" onPress={() => router.replace('/asignaturas')} /></Pantalla>
  return (
    <Pantalla volver titulo={a.name} accion={<BotonIcono n="editar" nombre="Editar materia" onPress={() => setEditar(true)} />}
      fijo={<Fila style={{ paddingBottom: 6 }}>{([['resumen', 'Cursada'], ['apuntes', 'Apuntes'], ['estudiar', 'Estudiar']] as const).map(([k, n]) => <Ficha key={k} puesta={s === k} onPress={() => setS(k)}>{n}</Ficha>)}</Fila>}>
      {s === 'resumen' ? <Cursada a={a} /> : s === 'apuntes' ? <Apuntes a={a} /> : <Estudiar a={a} />}
      <Editar a={a} abierta={editar} cerrar={() => setEditar(false)} />
    </Pantalla>
  )
}
function Cursada({ a }: { a: Asignatura }) {
  const c = useTema()
  const [hor, setHor] = useState(false)
  const [hito, setHito] = useState<Hito | 'nuevo' | null>(null)
  const [plan, setPlan] = useState<Hito | null>(null)
  const hoy = clave()
  const hitos = [...a.milestones].sort((x, y) => x.date.localeCompare(y.date))
  return (
    <>
      <Seccion titulo="Exámenes y entregas" accion={<BotonIcono n="mas" nombre="Agregar examen o entrega" onPress={() => setHito('nuevo')} />}>
        {!hitos.length && <Vacio texto="Anotá el próximo parcial y te armo un plan para llegar tranquila." />}
        {hitos.map((h) => {
          const futuro = h.date.slice(0, 10) >= hoy && !h.listo
          return <Tarjeta key={h.id} onPress={() => setHito(h)} style={{ opacity: futuro ? 1 : 0.6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ alignItems: 'center', minWidth: 48 }}><T tipo="titulo" color={c.rosaTinta}>{medio(h.date).split(' ')[0]}</T><T tipo="nota">{medio(h.date).split(' ')[1]}</T></View>
              <View style={{ flex: 1 }}><T style={{ fontFamily: F.uiM }}>{h.title}</T><T tipo="nota">{h.type}, {h.listo ? 'hecho' : cuando(h.date.slice(0, 10))}{h.time ? ` a las ${h.time.slice(0, 5)}` : ''}</T></View>
              {futuro && <Boton clase="texto" onPress={() => setPlan(h)}>Plan</Boton>}
            </View>
          </Tarjeta>
        })}
      </Seccion>
      <Seccion titulo="Horarios" accion={<BotonIcono n="mas" nombre="Agregar horario" onPress={() => setHor(true)} />}>
        {!a.schedules.length && <T suave>Todavía no cargaste cuándo la cursás.</T>}
        {[...a.schedules].sort((x, y) => ((DIAS.indexOf(x.day) + 6) % 7) - ((DIAS.indexOf(y.day) + 6) % 7)).map((h) => (
          <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center' }}><T style={{ flex: 1, fontFamily: F.uiM }}>{h.day}</T><T tipo="numero" suave>{h.startTime.slice(0, 5)} a {h.endTime.slice(0, 5)}</T><BotonIcono n="cerrar" t={16} nombre={`Quitar ${h.day} ${h.startTime}`} color={c.suave} onPress={() => cambiar('asignaturas', a.id, (r) => ({ schedules: r.schedules.filter((x) => x.id !== h.id) }))} /></View>))}
      </Seccion>
      <Seccion titulo="Faltas">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <BotonIcono n="menos" nombre="Quitar una falta" style={{ borderWidth: 1.2, borderColor: c.borde, backgroundColor: c.papel }} onPress={() => cambiar('asignaturas', a.id, (r) => ({ absences: Math.max(0, r.absences - 1) }))} />
          <View style={{ flex: 1 }}><T tipo="titulo" centro style={{ fontFamily: F.cuerpoM }} color={a.maxAbsences && a.absences >= a.maxAbsences ? c.peligro : c.tinta}>{a.absences}{a.maxAbsences ? ` de ${a.maxAbsences}` : ''}</T><T tipo="nota" centro>{!a.maxAbsences ? 'Poné el máximo en Editar' : a.absences >= a.maxAbsences ? 'Llegaste al máximo' : `Te ${a.maxAbsences - a.absences === 1 ? 'queda 1' : `quedan ${a.maxAbsences - a.absences}`}`}</T></View>
          <BotonIcono n="mas" nombre="Sumar una falta" style={{ borderWidth: 1.2, borderColor: c.borde, backgroundColor: c.papel }} onPress={() => cambiar('asignaturas', a.id, (r) => ({ absences: r.absences + 1 }))} />
        </View>
      </Seccion>
      <Horarios a={a} abierta={hor} cerrar={() => setHor(false)} />
      {hito && <HojaHito a={a} hito={hito === 'nuevo' ? null : hito} cerrar={() => setHito(null)} />}
      {plan && <Plan a={a} h={plan} cerrar={() => setPlan(null)} />}
    </>
  )
}
function Horarios({ a, abierta, cerrar }: { a: Asignatura; abierta: boolean; cerrar: () => void }) {
  const [dias, setDias] = useState<string[]>([])
  const [d, setD] = useState('')
  const [h, setH] = useState('')
  const i = leerHora(d), f = leerHora(h)
  const mal = i && f && f <= i ? 'Tiene que terminar después de empezar.' : ''
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Cuándo la cursás">
      <Fila>{DIAS.slice(1).concat(DIAS[0]).map((x) => <Ficha key={x} puesta={dias.includes(x)} onPress={() => setDias((v) => (v.includes(x) ? v.filter((y) => y !== x) : [...v, x]))}>{x}</Ficha>)}</Fila>
      <View style={{ flexDirection: 'row', gap: 12 }}><Campo rotulo="Empieza" placeholder="10:00" value={d} onChangeText={setD} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} /><Campo rotulo="Termina" placeholder="12:00" value={h} onChangeText={setH} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} /></View>
      {mal ? <Aviso>{mal}</Aviso> : null}
      <Boton apagado={!dias.length || !i || !f || !!mal} onPress={() => { cambiar('asignaturas', a.id, (r) => ({ schedules: [...r.schedules, ...dias.map((day) => ({ id: uid(), day, startTime: i!, endTime: f! }))] })); setDias([]); setD(''); setH(''); cerrar() }}>Guardar</Boton>
    </Hoja>
  )
}
function HojaHito({ a, hito, cerrar }: { a: Asignatura; hito: Hito | null; cerrar: () => void }) {
  const [t, setT] = useState(hito?.title ?? '')
  const [tipo, setTipo] = useState<TipoHito>(hito?.type ?? 'Parcial')
  const [f, setF] = useState(hito?.date.slice(0, 10) ?? sumar(clave(), 14))
  const [h, setH] = useState(hito?.time?.slice(0, 5) ?? '')
  const guardar = (mas: Partial<Hito> = {}) => {
    const x: Hito = { ...(hito ?? { id: uid() }), title: t.trim() || tipo, type: tipo, date: f, time: leerHora(h) ?? undefined, ...mas }
    cambiar('asignaturas', a.id, (r) => ({ milestones: hito ? r.milestones.map((m) => (m.id === hito.id ? x : m)) : [...r.milestones, x] }))
    void avisarExamenes(); cerrar()
  }
  return (
    <Hoja abierta cerrar={cerrar} titulo={hito ? 'Editar' : 'Examen o entrega'}>
      <Fila>{(['Parcial', 'Examen', 'Entrega', 'Trabajo Práctico'] as const).map((x) => <Ficha key={x} puesta={tipo === x} onPress={() => setTipo(x)}>{x}</Ficha>)}</Fila>
      <Campo rotulo="Nombre" placeholder="Primer parcial" value={t} onChangeText={setT} />
      <CampoFecha rotulo="Fecha" valor={f} poner={setF} />
      <Campo rotulo="Hora (opcional)" placeholder="09:00" value={h} onChangeText={setH} keyboardType="numbers-and-punctuation" error={h && !leerHora(h) ? 'Escribila así: 9:30' : undefined} />
      <Boton apagado={!!h && !leerHora(h)} onPress={() => guardar()}>Guardar</Boton>
      {hito && <View style={{ flexDirection: 'row', gap: 10 }}><Boton clase="linea" icono="listo" style={{ flex: 1 }} onPress={() => guardar({ listo: !hito.listo })}>{hito.listo ? 'Pendiente' : 'Ya pasó'}</Boton><Boton clase="peligro" icono="basura" style={{ flex: 1 }} onPress={() => { cambiar('asignaturas', a.id, (r) => ({ milestones: r.milestones.filter((m) => m.id !== hito.id) })); void avisarExamenes(); cerrar() }}>Borrar</Boton></View>}
    </Hoja>
  )
}
function Plan({ a, h, cerrar }: { a: Asignatura; h: Hito; cerrar: () => void }) {
  const c = useTema()
  const [p, setP] = useState<{ consejo: string; bloques: { fecha: string; hora: string; minutos: number; titulo: string }[] } | null>(null)
  const [va, setVa] = useState(false)
  const [error, setError] = useState('')
  const armar = async () => {
    setVa(true); setError('')
    try { setP(await pedir('plan', { hoy: clave(), examen: `${h.type}: ${h.title}`, fecha: h.date.slice(0, 10), asignatura: a.name, contexto: `${contexto(ver(), '')}\n\nTemas que tiene cargados: ${a.notes.map((n) => n.title).join('; ') || 'ninguno todavía'}` })) } catch (e: any) { if (e instanceof SinCuenta) { cerrar(); router.push('/entrar') } else setError(e.message) } finally { setVa(false) }
  }
  const agendar = () => {
    for (const b of p!.bloques) {
      const [hh, mm] = b.hora.split(':').map(Number), fin = Math.min(hh * 60 + mm + b.minutos, 1439)
      agregar('eventos', { title: b.titulo, description: `Estudio: ${a.name}`, date: b.fecha, time: b.hora, endTime: `${String(Math.floor(fin / 60)).padStart(2, '0')}:${String(fin % 60).padStart(2, '0')}`, color: '#D4AF37', priority: 'low' })
    }
    cerrar(); router.push('/calendario')
  }
  return (
    <Hoja abierta cerrar={cerrar} titulo={`Plan para ${h.title}`}>
      {!p && <><T tipo="lectura">Miro tus clases, tus compromisos y los temas que cargaste, y reparto el estudio hasta el {medio(h.date)}. Nada se agenda hasta que lo aceptes.</T>{error ? <Aviso>{error}</Aviso> : null}<Boton cargando={va} onPress={() => void armar()}>{va ? 'Pensando, puede tardar un minuto' : 'Armar el plan'}</Boton></>}
      {p && <>
        {p.consejo ? <T tipo="lectura">{p.consejo}</T> : null}
        <View style={{ gap: 12 }}>{p.bloques.map((b, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}><View style={{ width: 62 }}><T tipo="numero">{medio(b.fecha)}</T><T tipo="nota">{b.hora}</T></View><View style={{ width: 3, borderRadius: 2, backgroundColor: c.oro }} /><View style={{ flex: 1 }}><T>{b.titulo}</T><T tipo="nota">{b.minutos} min</T></View></View>)}</View>
        <Boton icono="calendario" onPress={agendar}>Pasar a mi calendario</Boton>
      </>}
    </Hoja>
  )
}
function Apuntes({ a }: { a: Asignatura }) {
  const [abierto, setAbierto] = useState<Partial<Apunte> | null>(null)
  const [va, setVa] = useState('')
  const foto = async (de: 'camara' | 'galeria') => {
    const f = await elegir(de, 1800)
    if (!f) return
    setVa('Leyendo tu hoja')
    try { const r = await pedir<{ texto: string }>('leer-foto', { imagen: f.datos }); setAbierto({ title: `Hoja del ${medio(clave())}`, content: r.texto }) } catch (e: any) { if (e instanceof SinCuenta) router.push('/entrar'); else decir('No pude leer la foto', e.message) } finally { setVa('') }
  }
  const archivo = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['text/plain', 'text/markdown'], copyToCacheDirectory: true })
    if (r.canceled) return
    const t = new TextDecoder().decode(await disco.bytesDe(r.assets[0].uri)).trim()
    if (t) setAbierto({ title: r.assets[0].name.replace(/\.\w+$/, ''), content: t }); else decir('El archivo está vacío')
  }
  return (
    <>
      <Fila><Ficha icono="pluma" onPress={() => setAbierto({})}>Escribir</Ficha><Ficha icono="camara" onPress={() => void foto('camara')}>Foto de la hoja</Ficha><Ficha icono="foto" onPress={() => void foto('galeria')}>De la galería</Ficha><Ficha icono="resumen" onPress={() => void archivo()}>Archivo de texto</Ficha></Fila>
      {va ? <Aviso>{`${va}…`}</Aviso> : null}
      {!a.notes.length && !va && <Vacio texto="Sacale una foto a tus hojas y las paso a texto. De ahí salen los resúmenes, las tarjetas y los exámenes de práctica." />}
      {[...a.notes].sort((x, y) => y.date.localeCompare(x.date)).map((n) => <Tarjeta key={n.id} onPress={() => setAbierto(n)}><T tipo="sub">{n.title}</T><T tipo="nota" numberOfLines={2}>{n.content.replace(/<[^>]+>/g, ' ')}</T><T tipo="nota">{n.date ? medio(diaDe(n.date)) : ''}</T></Tarjeta>)}
      {a.materials.length > 0 && <Seccion titulo="Material de la web">{a.materials.map((m) => <View key={m.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><T style={{ flex: 1 }}>{m.name}</T><T tipo="nota">{m.type}</T></View>)}</Seccion>}
      {abierto && <EditarApunte a={a} n={abierto} cerrar={() => setAbierto(null)} />}
    </>
  )
}
function EditarApunte({ a, n, cerrar }: { a: Asignatura; n: Partial<Apunte>; cerrar: () => void }) {
  // Los apuntes de la web traen formato (HTML): se leen limpios y solo se reescriben si los cambia.
  const html = /<\/?[a-z][^>]*>/i.test(n.content ?? '')
  const limpio = (n.content ?? '').replace(/<br\s*\/?>|<\/(p|div|h\d|li)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
  const [t, setT] = useState(n.title ?? '')
  const [x, setX] = useState(html ? limpio : n.content ?? '')
  const guardar = () => {
    const igual = html && x === limpio
    const r: Apunte = { ...(n as Apunte), id: n.id ?? uid(), title: t.trim() || 'Sin título', content: igual ? n.content! : x.trim(), date: n.date ?? new Date().toISOString() }
    cambiar('asignaturas', a.id, (s) => ({ notes: n.id ? s.notes.map((y) => (y.id === n.id ? r : y)) : [r, ...s.notes] }))
    cerrar()
  }
  return (
    <Hoja abierta cerrar={cerrar} titulo={n.id ? 'Apunte' : 'Nuevo apunte'}>
      <Campo rotulo="Título" value={t} onChangeText={setT} />
      <Campo rotulo="Contenido" value={x} onChangeText={setX} multiline scrollEnabled={false} />
      {html && <T tipo="nota">Este apunte viene de la web con formato. Si lo editás acá, queda como texto simple.</T>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Dictar alTexto={(d) => setX((v) => (v ? `${v.trimEnd()}\n${d}` : d))} /><Boton style={{ flex: 1 }} apagado={!x.trim()} onPress={guardar}>Guardar</Boton></View>
      {n.id && <Boton clase="peligro" icono="basura" onPress={() => preguntar('¿Borrar este apunte?', 'No se puede recuperar.', 'Borrar', () => { cambiar('asignaturas', a.id, (s) => ({ notes: s.notes.filter((y) => y.id !== n.id) })); cerrar() })}>Borrar</Boton>}
    </Hoja>
  )
}
function Estudiar({ a }: { a: Asignatura }) {
  const c = useTema()
  const e = usar((x) => x)
  const [va, setVa] = useState('')
  const [error, setError] = useState('')
  const [dif, setDif] = useState('media')
  const mat = materialDe(a)
  const tarjetas = e.tarjetas.filter((t) => t.asignaturaId === a.id)
  const tocan = tarjetas.filter((t) => t.proxima <= clave()).length
  const examenes = e.examenes.filter((x) => x.asignaturaId === a.id)
  const correr = async (que: string, f: () => Promise<void>) => { setVa(que); setError(''); try { await f() } catch (x: any) { if (x instanceof SinCuenta) router.push('/entrar'); else setError(x.message) } finally { setVa('') } }
  const poco = mat.trim().length < 80
  const base = { asignatura: a.name, material: mat }
  return (
    <>
      {poco && <Aviso>Para resumir y practicar hace falta material: cargá un apunte o una foto de tus hojas en Apuntes.</Aviso>}
      {error ? <Aviso>{error}</Aviso> : null}
      <Tarjeta onPress={() => router.push({ pathname: '/oraculo', params: { asignatura: a.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Icono n="ojo" t={26} color={c.oroTinta} /><View style={{ flex: 1 }}><T tipo="sub">Preguntarle al Oráculo</T><T tipo="nota">Lee tus apuntes de {a.name} antes de contestar</T></View></Tarjeta>
      <Seccion titulo="Tarjetas">
        {tarjetas.length > 0 && <Tarjeta onPress={() => router.push({ pathname: '/estudiar', params: { asignatura: a.id } })}><T tipo="sub">{tocan ? `Repasar ${tocan}` : 'Por hoy no toca ninguna'}</T><T tipo="nota">{tarjetas.length} en total; las que sabés vuelven más espaciadas</T></Tarjeta>}
        <Boton clase="linea" icono="tarjetas" apagado={poco || !!va} cargando={va === 't'} onPress={() => void correr('t', async () => {
          const r = await pedir<{ tarjetas: { frente: string; dorso: string }[] }>('tarjetas', { ...base, cantidad: 12 })
          const ya = new Set(ver().tarjetas.filter((t) => t.asignaturaId === a.id).map((t) => t.frente))
          poner({ tarjetas: [...ver().tarjetas, ...r.tarjetas.filter((t) => !ya.has(t.frente)).map((t) => ({ ...t, id: uid(), asignaturaId: a.id, caja: 0, proxima: clave() }))] })
        })}>{tarjetas.length ? 'Hacer más tarjetas' : 'Hacer tarjetas con mis apuntes'}</Boton>
      </Seccion>
      <Seccion titulo="Examen de práctica">
        <Fila>{['fácil', 'media', 'difícil'].map((d) => <Ficha key={d} puesta={dif === d} onPress={() => setDif(d)}>{d[0].toUpperCase() + d.slice(1)}</Ficha>)}</Fila>
        <Boton clase="linea" icono="examen" apagado={poco || !!va} cargando={va === 'x'} onPress={() => void correr('x', async () => {
          const r = await pedir('examen', { ...base, cantidad: 8, dificultad: dif })
          const x = { id: uid(), asignaturaId: a.id, titulo: r.titulo, fecha: clave(), preguntas: r.preguntas, respuestas: [], terminado: false }
          poner({ examenes: [x, ...ver().examenes] })
          router.push({ pathname: '/estudiar', params: { examen: x.id } })
        })}>Armar un examen</Boton>
        {examenes.slice(0, 6).map((x) => { const b = x.preguntas.filter((p, i) => x.respuestas[i] === p.correcta).length; return <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/estudiar', params: { examen: x.id } })} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10 }}><T style={{ flex: 1 }} numberOfLines={1}>{x.titulo}</T><T tipo="nota">{x.terminado ? `${b} de ${x.preguntas.length}` : 'Seguir'}</T></Pressable> })}
      </Seccion>
      <Seccion titulo="Resumen">
        <Boton clase="linea" icono="resumen" apagado={poco || !!va} cargando={va === 'r'} onPress={() => void correr('r', async () => {
          const r = await pedir<{ texto: string }>('resumen', { asignatura: a.name, material: a.notes.filter((n) => !n.title.startsWith('Resumen del ')).map((n) => `## ${n.title}\n${n.content}`).join('\n\n') || mat })
          cambiar('asignaturas', a.id, (s) => ({ notes: [{ id: uid(), title: `Resumen del ${medio(clave())}`, content: r.texto, date: new Date().toISOString() }, ...s.notes] }))
          decir('Resumen listo', 'Quedó guardado en Apuntes.')
        })}>Resumir mis apuntes</Boton>
      </Seccion>
    </>
  )
}
function Editar({ a, abierta, cerrar }: { a: Asignatura; abierta: boolean; cerrar: () => void }) {
  const p = (x: Partial<Asignatura>) => cambiar('asignaturas', a.id, x)
  const [nota, setNota] = useState(a.grade ? String(a.grade).replace('.', ',') : '')
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Editar materia">
      <Campo rotulo="Nombre" value={a.name} onChangeText={(t) => p({ name: t })} />
      <Campo rotulo="Docente" value={a.professor ?? ''} onChangeText={(t) => p({ professor: t })} />
      <Campo rotulo="Correo del docente" value={a.email ?? ''} onChangeText={(t) => p({ email: t })} autoCapitalize="none" keyboardType="email-address" />
      <View style={{ flexDirection: 'row', gap: 12 }}><Campo rotulo="Aula" value={a.aula ?? ''} onChangeText={(t) => p({ aula: t })} style={{ flex: 1 }} /><Campo rotulo="Faltas máximas" value={a.maxAbsences ? String(a.maxAbsences) : ''} onChangeText={(t) => p({ maxAbsences: Number(t.replace(/\D/g, '')) || 0 })} keyboardType="number-pad" style={{ flex: 1 }} /></View>
      <Fila>{(['Cursando', 'Final Pendiente', 'Aprobada'] as EstadoMateria[]).map((x) => <Ficha key={x} puesta={a.status === x} onPress={() => p({ status: x })}>{x}</Ficha>)}</Fila>
      {a.status === 'Aprobada' && <Campo rotulo="Nota final" value={nota} onChangeText={(t) => { setNota(t); const n = Number(t.replace(',', '.')); p({ grade: t && Number.isFinite(n) ? n : undefined }) }} keyboardType="decimal-pad" />}
      <Boton onPress={cerrar}>Listo</Boton>
      <Boton clase="peligro" icono="basura" onPress={() => preguntar(`¿Borrar ${a.name}?`, 'Se borran también sus apuntes, exámenes y tarjetas. No se puede recuperar.', 'Borrar', () => { cerrar(); router.back(); setTimeout(() => borrar('asignaturas', a.id), 350) })}>Borrar materia</Boton>
    </Hoja>
  )
}
