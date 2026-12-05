import { router } from 'expo-router'
import { useRef } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import type { Issue } from '../api/types'
import { CITY_CENTER } from '../config'
import { STATUS_COLOR } from '../theme'

const DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#242324' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8f8b8d' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1b1a1b' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3a3839' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#4a4748' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#151516' }] },
]

export default function IssueMap({ issues, height = 340 }: { issues: Issue[]; height?: number }) {
  const ref = useRef<MapView>(null)
  return (
    <View style={[styles.frame, { height }]}>
      <MapView
        ref={ref}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={DARK_STYLE}
        userInterfaceStyle="dark"
        initialRegion={{ latitude: CITY_CENTER.lat, longitude: CITY_CENTER.lng, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
        pitchEnabled={false}
      >
        {issues.map((issue) => (
          <Marker
            key={issue.id}
            coordinate={{ latitude: issue.lat, longitude: issue.lng }}
            tracksViewChanges={false}
            anchor={{ x: 0.5, y: 0.5 }}
            onPress={() => router.push(`/issue/${issue.id}`)}
          >
            <View style={[styles.dot, { backgroundColor: STATUS_COLOR[issue.status] ?? '#fff' }]} />
          </Marker>
        ))}
      </MapView>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { borderRadius: 28, overflow: 'hidden', backgroundColor: '#242324' },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: 'rgba(0,0,0,0.45)' },
})
