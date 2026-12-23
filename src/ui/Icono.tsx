import Svg, { Path } from 'react-native-svg'
const c = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
const T: Record<string, string[]> = {
  carta: ['M4 6h16v12H4z', 'M4 7l8 6 8-6'],
  libro: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
  calendario: ['M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M16 2v4', 'M8 2v4', 'M3 10h18'],
  pluma: ['M20 4C12 4 7 9 6 18', 'M6 18c8 0 13-4 14-14', 'M4 21l6-8'],
  reloj: ['M5 22h14', 'M5 2h14', 'M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22', 'M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2'],
  balanza: ['M12 3v18', 'M7 21h10', 'M4 7h16', 'M4 7l-2.5 7a3 3 0 0 0 5 0z', 'M20 7l-2.5 7a3 3 0 0 0 5 0z'].map((p) => p.replace('l-2.5 7a3 3 0 0 0 5 0z', 'l-2.5 7h5z')),
  ciclo: ['M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z', 'M17 3v4', 'M15 5h4'],
  ojo: ['M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z', c(12, 12, 3)],
  meta: ['M5 21V4', 'M5 4h12l-2.5 4L17 12H5'],
  hoja: ['M11 20A7 7 0 0 1 4 13C4 7 10 4 20 4c0 10-3 16-9 16z', 'M4 21c2-6 6-9 10-11'],
  calculadora: ['M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M8 6h8', 'M8 11h.01', 'M12 11h.01', 'M16 11h.01', 'M8 15h.01', 'M12 15h.01', 'M16 15v3', 'M8 18h.01', 'M12 18h.01'],
  persona: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', c(12, 7, 4)],
  mas: ['M12 5v14', 'M5 12h14'], menos: ['M5 12h14'], cerrar: ['M18 6L6 18', 'M6 6l12 12'], listo: ['M20 6L9 17l-5-5'],
  atras: ['M15 18l-6-6 6-6'], sigue: ['M9 18l6-6-6-6'], abajo: ['M6 9l6 6 6-6'],
  camara: ['M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z', c(12, 13, 4)],
  foto: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', c(8.5, 8.5, 1.5), 'M21 15l-5-5L5 21'],
  micro: ['M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z', 'M19 10v1a7 7 0 0 1-14 0v-1', 'M12 18v4'],
  enviar: ['M12 19V5', 'M5 12l7-7 7 7'], parar: ['M7 7h10v10H7z'],
  basura: ['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
  editar: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
  candado: ['M5 11h14v11H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  sol: [c(12, 12, 4.5), 'M12 2v2', 'M12 20v2', 'M4.9 4.9l1.4 1.4', 'M17.7 17.7l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.9 19.1l1.4-1.4', 'M17.7 6.3l1.4-1.4'],
  luna: ['M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z'], blanco: [c(12, 12, 9), c(12, 12, 5), c(12, 12, 1)],
  viento: ['M9.6 4.6A2 2 0 1 1 11 8H2', 'M12.6 19.4A2 2 0 1 0 14 16H2', 'M17.7 7.7A2.5 2.5 0 1 1 19.5 12H2'], rayo: ['M13 2L3 14h9l-1 8 10-12h-9z'],
  tarjetas: ['M8 7h12v13H8z', 'M4 16V4h11'], examen: ['M9 3h6v4H9z', 'M15 5h4v17H5V5h4', 'M9 14l2 2 4-4'], resumen: ['M4 6h16', 'M4 11h16', 'M4 16h10'],
  donde: ['M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z', c(12, 10, 2.5)], nube: ['M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z'],
  musica: ['M9 18V5l11-2v13', c(6.5, 18, 2.5), c(17.5, 16, 2.5)], play: ['M7 4l13 8-13 8z'],
  enlace: ['M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7', 'M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'], lista: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
  cofre: ['M4 10a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v10H4z', 'M4 12h16', 'M10.5 12v3h3v-3'], vuelve: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5l3 2'], pregunta: ['M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4', 'M12 17.5h.01', c(12, 12, 10)],
  album: ['M4 3h6v11H4z', 'M4 18h6v3H4z', 'M14 3h6v5h-6z', 'M14 12h6v9h-6z'], buscar: [c(11, 11, 7), 'M21 21l-5-5'],
  salir: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'], compartir: ['M12 15V3', 'M7 8l5-5 5 5', 'M5 13v7h14v-7'],
}
export type NombreIcono = keyof typeof T | string
export function Icono({ n, t = 22, color, g = 1.6 }: { n: NombreIcono; t?: number; color: string; g?: number }) {
  return (
    <Svg width={t} height={t} viewBox="0 0 24 24" fill="none">
      {(T[n] ?? T.carta).map((d, i) => <Path key={i} d={d} stroke={color} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
  )
}
