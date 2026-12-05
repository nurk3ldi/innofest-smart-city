import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import { colors } from '../theme'

export default function Background() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[colors.pageTop, colors.pageMid, colors.page]}
        locations={[0, 0.6, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 200" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="warm" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.glow} stopOpacity="0.38" />
            <Stop offset="1" stopColor={colors.glow} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="violet" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.glowViolet} stopOpacity="0.28" />
            <Stop offset="1" stopColor={colors.glowViolet} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="72" cy="40" rx="60" ry="55" fill="url(#warm)" />
        <Ellipse cx="10" cy="175" rx="55" ry="50" fill="url(#violet)" />
      </Svg>
    </View>
  )
}
