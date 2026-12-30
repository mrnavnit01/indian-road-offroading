import * as T from 'three'
import { Vehicle } from './Vehicles'
import { dispose } from './Parts'

// Lazy offscreen 3D studio thumbnail generator for all 36 vehicles.
// Renders one vehicle at a time on a tiny 256×160 canvas and immediately disposes
// the temporary mesh so Android/laptop RAM stays completely clean.
const memCache = new Map<number, string>()

export function getCachedThumbnail(id: number): string | undefined {
  return memCache.get(id)
}

export function seedThumbnail(id: number, url: string) {
  if (url) memCache.set(id, url)
}

export function renderVehicleThumbnail(
  renderer: T.WebGLRenderer,
  env: T.Texture | null,
  id: number
): string | undefined {
  const existing = memCache.get(id)
  if (existing) return existing

  const prevSize = new T.Vector2()
  renderer.getSize(prevSize)
  const prevPR = renderer.getPixelRatio()
  const prevAutoClear = renderer.autoClear

  const stage = new T.Scene()
  stage.environment = env
  const cam = new T.PerspectiveCamera(28, 256 / 160, 0.1, 80)
  const keyLight = new T.DirectionalLight(0xfff1dc, 2.8)
  keyLight.position.set(4, 7, -5)
  stage.add(keyLight, new T.HemisphereLight(0xdcebff, 0xcab090, 1.55))

  let car: Vehicle | undefined
  try {
    car = new Vehicle(id)
    car.body.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(car.root)
    const size = box.getSize(new T.Vector3())
    const center = box.getCenter(new T.Vector3())
    const span = Math.max(size.x * 0.9, size.y * 1.3, size.z, 2.6)
    const dist = span * 1.48

    cam.position.set(center.x + dist * 0.78, center.y + dist * 0.42, center.z - dist * 0.88)
    cam.lookAt(center.x, center.y * 0.92, center.z)

    stage.add(car.root)
    renderer.autoClear = true
    renderer.setPixelRatio(1)
    renderer.setSize(256, 160, false)
    renderer.render(stage, cam)

    const url = renderer.domElement.toDataURL('image/png')
    memCache.set(id, url)
    stage.remove(car.root)
    return url
  } catch {
    return undefined
  } finally {
    if (car) dispose(car.root, true)
    renderer.setPixelRatio(prevPR)
    renderer.setSize(prevSize.x, prevSize.y, false)
    renderer.autoClear = prevAutoClear
  }
}
