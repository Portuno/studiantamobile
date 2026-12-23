/** Los tipos hablan el idioma de la base de studianta.com (mismas palabras en los campos JSON). */
export type EstadoMateria = 'Cursando' | 'Final Pendiente' | 'Aprobada'
export type TipoHito = 'Examen' | 'Entrega' | 'Parcial' | 'Trabajo Práctico'
export type Hito = { id: string; title: string; date: string; time?: string; type: TipoHito; listo?: boolean }
export type Horario = { id: string; day: string; startTime: string; endTime: string }
export type Apunte = { id: string; title: string; content: string; date: string; importantFragments?: string[]; isSealed?: boolean }
export type Material = { id: string; name: string; type: string; content?: string; date: string; fileUrl?: string; category: 'programa' | 'contenido' }

/** Lo que lleva todo registro que se sincroniza. */
export type Registro = {
  id: string
  /** Cambió acá y todavía no subió. */
  _sucio?: boolean
  /** Ya existe en la nube. */
  _nube?: boolean
  /** Sube con cada cambio: evita dar por subido algo que cambió mientras subía. */
  _v?: number
  /** Vino cifrado y no se pudo abrir: no se muestra ni se vuelve a subir. */
  _cerrado?: boolean
}

export type Asignatura = Registro & {
  name: string; career: string; professor?: string; email?: string; phone?: string; room?: string; aula?: string
  status: EstadoMateria; absences: number; maxAbsences: number; grade?: number
  termStart?: string; termEnd?: string
  milestones: Hito[]; schedules: Horario[]; notes: Apunte[]; materials: Material[]
}
export type Evento = Registro & { title: string; description?: string; date: string; time?: string; endTime?: string; color: string; priority: 'low' | 'high' }
export type Animo = 'Radiante' | 'Enfocada' | 'Equilibrada' | 'Agotada' | 'Estresada'
export type Entrada = Registro & { date: string; mood: Animo; content: string; photos?: string[]; isLocked: boolean }
export type Movimiento = Registro & {
  type: 'Ingreso' | 'Egreso'; amount: number; payment_method: string; is_extra: boolean; is_recurring: boolean
  tags: string[]; status: 'Pendiente' | 'Completado'; due_date?: string; description?: string; date: string; recurring_config?: any
}
export type Alimento = { name: string; quantity: number; unit: string; calories: number; protein: number; carbs: number; fats: number }
export type Comida = Registro & {
  date: string; time: string; input_type: 'text' | 'photo'; input_text?: string; foods: Alimento[]
  total_calories: number; total_protein: number; total_carbs: number; total_fats: number
  estimated_glucose_impact: 'low' | 'medium' | 'high' | 'spike'; energy_score: number; brain_food_tags: string[]
}
export type PasoMeta = { id: string; text: string; done: boolean }
export type Meta = Registro & { name: string; description: string; imageUrl?: string; checklist: PasoMeta[]; status: 'en_proceso' | 'conseguido' | 'archivado'; orden: number }

/** Un pedacito de un día: foto, video o enlace. Lo escrito va al diario. `foto` y `video` son archivos del teléfono («m:nombre»); las rutas, su copia en la nube. */
export type Recuerdo = Registro & {
  dia: string; creado: string; clase: 'foto' | 'video' | 'enlace'; nota?: string
  foto?: string; video?: string; rutaFoto?: string; rutaVideo?: string
  /** Alto sobre ancho. */
  forma?: number; segs?: number; url?: string; titulo?: string; sitio?: string
  /** Lo que el Oráculo sacó en limpio, y qué le pidió ella que mirara. */
  ficha?: FichaIA; pedido?: string
  /** Falta armar la ficha: cuántas veces se intentó, más uno. Vive solo en el teléfono. */
  porHacer?: number
}
export type TipoFicha = 'receta' | 'lugar' | 'evento' | 'estudio' | 'compra' | 'look' | 'rutina' | 'lectura' | 'pantalla' | 'musica' | 'consejo' | 'noticia' | 'otro'
export type FichaIA = {
  tipo: TipoFicha; titulo: string; resumen: string; respuesta?: string
  secciones: { titulo: string; puntos: string[] }[]; datos: { que: string; valor: string }[]
  evento?: { titulo: string; fecha: string; hora?: string }; lugares: string[]
  /** De dónde salió: la página, solo el texto de la publicación, lo que se dice en el video o la imagen. */
  fuente: 'pagina' | 'pie' | 'voz' | 'imagen'; hecha: string
}
/** Una colección. `piezas`: ids de recuerdos y de entradas del diario, la última agregada primero. */
export type Cofre = Registro & { nombre: string; color: number; creado: string; piezas: string[] }

/** Lo que vive solo en este teléfono. */
export type Sesion = { id: string; fecha: string; minutos: number; asignaturaId?: string; completa: boolean }
export type Tarjeta = { id: string; asignaturaId: string; frente: string; dorso: string; caja: number; proxima: string }
export type Pregunta = { pregunta: string; opciones: string[]; correcta: number; porque: string }
export type Examen = { id: string; asignaturaId: string; titulo: string; fecha: string; preguntas: Pregunta[]; respuestas: number[]; terminado: boolean }
export type DiaCiclo = { sangrado?: 0 | 1 | 2 | 3; sintomas?: string[]; nota?: string }
export type Ciclo = { activo: boolean; duracion: number; periodo: number; dias: Record<string, DiaCiclo> }
export type Mensaje = { id: string; rol: 'user' | 'assistant'; texto: string; asignaturaId?: string }
export type Perfil = { nombre: string; carrera: string; institucion: string; moneda: string; bienvenida: boolean }
export type Ajustes = { tema: 'auto' | 'dia' | 'noche'; candado: boolean; modulos: string[]; avisos: boolean; noche: boolean; /** Hasta cuándo ya se le ofreció guardar un enlace copiado. */ copiado?: number }

export type Estado = {
  perfil: Perfil; ajustes: Ajustes
  asignaturas: Asignatura[]; eventos: Evento[]; diario: Entrada[]; movimientos: Movimiento[]; comidas: Comida[]; metas: Meta[]; recuerdos: Recuerdo[]; cofres: Cofre[]
  /** Borrados que todavía no se avisaron a la nube: tabla → ids. */
  borrados: Record<string, string[]>
  sesiones: Sesion[]; tarjetas: Tarjeta[]; examenes: Examen[]; ciclo: Ciclo; chat: Mensaje[]
  /** Días sellados: AAAA-MM-DD → id de la entrada del diario. */
  sellos: Record<string, string>
  /** Lo que hizo por su cuerpo cada día (dormir bien, moverse…). */
  cuidados: Record<string, string[]>
  reloj: { inicio: number; minutos: number; asignaturaId?: string; pausa?: number } | null
  /** De quién son estos datos. */
  duena: string | null
  tablero: string | null
}
export type Coleccion = 'asignaturas' | 'eventos' | 'diario' | 'movimientos' | 'comidas' | 'metas' | 'recuerdos' | 'cofres'
