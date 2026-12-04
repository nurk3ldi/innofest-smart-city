import { StatusBar } from 'expo-status-bar'
import { StyleSheet, View } from 'react-native'
import { colors } from './src/theme'

export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
})
