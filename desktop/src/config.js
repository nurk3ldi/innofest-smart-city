import { app } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

function userFile(name) {
  return join(app.getPath('userData'), name)
}

function readJson(name) {
  try {
    return JSON.parse(readFileSync(userFile(name), 'utf8'))
  } catch {
    return null
  }
}

export function serverUrl() {
  const raw = process.env.SNAPPO_URL || readJson('config.json')?.url || packageJson.snappo.url
  return String(raw).replace(/\/+$/, '')
}

export function configPath() {
  return userFile('config.json')
}

export function saveServerUrl(url) {
  writeFileSync(userFile('config.json'), JSON.stringify({ url }, null, 2))
}

export function loadBounds() {
  const bounds = readJson('window.json')
  return bounds && Number.isFinite(bounds.width) && Number.isFinite(bounds.height) ? bounds : null
}

export function saveBounds(bounds) {
  try {
    writeFileSync(userFile('window.json'), JSON.stringify(bounds))
  } catch {}
}
