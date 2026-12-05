import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import type { LocalFile } from '../api/client'

const MAX_SIDE = 1600

export async function compress(asset: { uri: string; width: number; height: number }, index: number): Promise<LocalFile> {
  const context = ImageManipulator.manipulate(asset.uri)
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    context.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE })
  }
  const image = await context.renderAsync()
  const result = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG })
  return { uri: result.uri, name: `photo${index + 1}.jpg`, type: 'image/jpeg' }
}
