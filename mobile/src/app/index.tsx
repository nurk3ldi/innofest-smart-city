import { Redirect } from 'expo-router'
import { View } from 'react-native'
import Background from '../components/Background'
import { useSession } from '../session'

export default function Index() {
  const { status } = useSession()
  if (status === 'loading') {
    return (
      <View style={{ flex: 1 }}>
        <Background />
      </View>
    )
  }
  return <Redirect href={status === 'signedIn' ? '/home' : '/welcome'} />
}
