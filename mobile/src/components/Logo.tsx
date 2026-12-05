import Svg, { Path } from 'react-native-svg'

export default function Logo({ width = 34, color = '#141315' }: { width?: number; color?: string }) {
  return (
    <Svg width={width} height={(width * 48) / 88} viewBox="6 26 88 48">
      <Path d="M14 58 C30 34 42 34 50 50 S70 66 86 42" fill="none" stroke={color} strokeWidth={11} strokeLinecap="round" />
    </Svg>
  )
}
