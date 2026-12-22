/** El sello de cera de Studianta. El aro tiene tres tramos (mente, cuerpo y alma) que se doran con lo que pasó en el día. */
import { Image } from 'expo-image'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTema } from './tema'

const arco = (r: number, desde: number, hasta: number) => {
  const p = (a: number) => `${50 + r * Math.sin((a * Math.PI) / 180)} ${50 - r * Math.cos((a * Math.PI) / 180)}`
  return `M${p(desde)} A${r} ${r} 0 ${hasta - desde > 180 ? 1 : 0} 1 ${p(hasta)}`
}
export function Sello({ t = 64, aro, apagado }: { t?: number; aro?: [boolean, boolean, boolean]; apagado?: boolean }) {
  const c = useTema()
  const d = aro ? t * 0.8 : t
  return (
    <View style={{ width: t, height: t, alignItems: 'center', justifyContent: 'center' }}>
      {aro && (
        <Svg width={t} height={t} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          {aro.map((si, i) => <Path key={i} d={arco(47.5, i * 120 + 6, i * 120 + 114)} stroke={si ? c.oro : c.borde} strokeWidth={3.6} strokeLinecap="round" fill="none" />)}
        </Svg>
      )}
      <Image source={require('../../assets/sello.png')} style={{ width: d, height: d, opacity: apagado ? 0.32 : 1 }} contentFit="contain" accessibilityIgnoresInvertColors />
    </View>
  )
}
