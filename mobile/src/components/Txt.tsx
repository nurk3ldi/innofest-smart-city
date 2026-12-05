import { Text, type TextProps } from 'react-native'
import { colors, font } from '../theme'

interface TxtProps extends TextProps {
  size?: number
  weight?: keyof typeof font
  color?: string
  center?: boolean
}

export default function Txt({ size = 15, weight = 'regular', color = colors.text, center, style, ...rest }: TxtProps) {
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: font[weight], fontSize: size, color, lineHeight: Math.round(size * 1.4) },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  )
}
