import * as T from './three.js'
import { portable } from './stream.js'

// A directional shadow uses orthographic texture coordinates. Fade each
// receiver in light space, so the shadow of a tall tree fades with the patch
// of path it falls on, even when the trunk is well outside the player's view.
// Keep the engine's own lighting, bias and PCF filtering. Only materials in
// the game opt into this copy of the lighting chunk.
// UV distance 0.24–0.485 spans 15–31 m on desktop and 14–28 m on
// small screens. The outer margin keeps the filter off the map edge.
const direct = T.ShaderChunk.lights_fragment_begin.replace(
  'directionalLightShadow.shadowIntensity',
  'directionalLightShadow.shadowIntensity * (1.0 - smoothstep(0.24, 0.485, length(vDirectionalShadowCoord[ i ].xy - 0.5)))',
)

export function softenSun(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', direct)
}

export function receiveSun(mesh) {
  if (mesh.material.isShaderMaterial && !mesh.material.lights) return
  mesh.receiveShadow = true
  if (mesh.material.onBeforeCompile === T.Material.prototype.onBeforeCompile)
    mesh.material.onBeforeCompile = softenSun
}

export function daylight(world) {
  const sun = new T.DirectionalLight(0xffefcc, 2.15)
  const shadow = sun.shadow
  const radius = portable ? 29 : 32
  const resolution = portable ? 1280 : 2048
  sun.castShadow = true
  shadow.mapSize.setScalar(resolution)
  Object.assign(shadow.camera, {
    left: -radius,
    right: radius,
    bottom: -radius,
    top: radius,
    near: 0.2,
    far: 140,
  })
  shadow.camera.updateProjectionMatrix()
  shadow.bias = -0.00017
  shadow.normalBias = 0.029
  world.add(sun, sun.target)

  // Snap the centre in the shadow camera's own axes. Walking up a slope
  // or looking around then leaves the same texel under a fixed roof edge.
  const toward = new T.Vector3(-10.56, 16, 7.84).normalize()
  const right = new T.Vector3(toward.z, 0, -toward.x).normalize()
  const up = new T.Vector3().crossVectors(toward, right)
  const step = (2 * radius) / resolution
  function snap(center, axis) {
    const value = center.dot(axis)
    center.addScaledVector(axis, Math.round(value / step) * step - value)
  }
  function follow(x, y, z) {
    const center = sun.target.position.set(x, y, z)
    snap(center, right)
    snap(center, up)
    // Leave room on the sunward side for the high roofs and canopy.
    sun.position.copy(center).addScaledVector(toward, 90)
  }
  follow(0, 0, 0)
  return { sun, follow }
}
