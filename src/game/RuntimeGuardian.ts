// Lightweight 100% offline Self-Healing Runtime Guardian, Auto-Graphics Governor,
// Physics Watchdog & Capped Ring-Buffer Bug Report Logger (zero per-frame heap alloc).
import { clamp } from './types'
import { isMobileTouch } from './Platform'
import { heightAt } from './Terrain'
import type { VehiclePhysics } from './VehiclePhysics'

export type LogEntry = {
  t: string
  dev: string
  map: number
  car: number
  fps: number
  q: number
  surf: string
  reason: string
}

const LOG_KEY = 'rampur.diag.log.v1'
const MAX_LOGS = 30

export class RuntimeGuardian {
  autoFixes = 0
  lastReason = ''
  fpsSamples = new Float32Array(12)
  sampleIdx = 0
  sampleCount = 0
  sampleTimer = 0
  adjustCooldown = 0
  highStreak = 0
  stuckTimer = 0
  upsideTimer = 0
  logs: LogEntry[] = []

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(LOG_KEY) || '[]')
      if (Array.isArray(saved)) this.logs = saved.slice(-MAX_LOGS)
    } catch {}
  }

  record(map: number, car: number, fps: number, q: number, surf: string, reason: string) {
    this.autoFixes++
    this.lastReason = reason
    this.logs.push({
      t: new Date().toISOString().slice(11, 19),
      dev: isMobileTouch ? 'mobile' : 'desktop',
      map,
      car,
      fps,
      q,
      surf,
      reason
    })
    if (this.logs.length > MAX_LOGS) this.logs.shift()
    try { localStorage.setItem(LOG_KEY, JSON.stringify(this.logs)) } catch {}
  }

  // Rolling median FPS governor with hysteresis (zero GC, ~4s cooldown)
  tickGovernor(
    dt: number,
    fps: number,
    currentRes: number,
    enabled: boolean,
    minRes: number
  ): number {
    if (!enabled || fps <= 0) return currentRes
    this.adjustCooldown = Math.max(0, this.adjustCooldown - dt)
    this.sampleTimer += dt
    if (this.sampleTimer < 0.25) return currentRes
    this.sampleTimer = 0

    this.fpsSamples[this.sampleIdx++ % this.fpsSamples.length] = fps
    this.sampleCount = Math.min(this.fpsSamples.length, this.sampleCount + 1)
    if (this.sampleCount < 6 || this.adjustCooldown > 0) return currentRes

    let sum = 0
    for (let i = 0; i < this.sampleCount; i++) sum += this.fpsSamples[i]
    const avg = sum / this.sampleCount

    if (avg < 28 && currentRes > minRes) {
      this.highStreak = 0
      this.adjustCooldown = 4.0
      return clamp(+(currentRes - 0.1).toFixed(2), minRes, 1.0)
    }
    if (avg > 48 && currentRes < 1.0) {
      this.highStreak += 1
      if (this.highStreak >= 12) {
        this.highStreak = 0
        this.adjustCooldown = 4.5
        return clamp(+(currentRes + 0.08).toFixed(2), minRes, 1.0)
      }
    } else {
      this.highStreak = 0
    }
    return currentRes
  }

  // Zero-allocation self-healing physics watchdog
  watchPhysics(
    dt: number,
    p: VehiclePhysics,
    map: number,
    fps: number,
    q: number
  ): string {
    // 1. Heal NaN / Infinity
    if (!Number.isFinite(p.x + p.y + p.z + p.v + p.vy + p.side + p.yaw + p.roll + p.pitch)) {
      p.reset(p.safe, 0)
      this.record(map, p.car, fps, q, p.surface, 'Healed NaN/Infinity physics state')
      return 'Vehicle stabilized'
    }
    // 2. Under-terrain fall-through rescue
    const ground = heightAt(p.x, p.z)
    if (p.y < ground - 3.5) {
      p.reset(p.safe, p.yaw)
      this.record(map, p.car, fps, q, p.surface, 'Rescued under-terrain fall-through')
      return 'Recovered to road'
    }
    // 3. Extreme runaway velocity / explosion clamp
    if (Math.abs(p.v) > 95 || Math.abs(p.vy) > 42 || Math.abs(p.side) > 48) {
      p.v = clamp(p.v, -25, 45)
      p.vy = clamp(p.vy, -12, 12)
      p.side = clamp(p.side, -12, 12)
      this.record(map, p.car, fps, q, p.surface, 'Clamped runaway physics velocity')
      return 'Speed stabilized'
    }
    // 4. Sustained flipped/upside-down soft-lock recovery
    if (Math.abs(p.roll) > 0.82 && Math.abs(p.v) < 1.2) {
      this.upsideTimer += dt
      if (this.upsideTimer > 4.0) {
        this.upsideTimer = 0
        p.reset(p.safe, p.yaw)
        this.record(map, p.car, fps, q, p.surface, 'Auto-flipped upside-down vehicle')
        return 'Vehicle uprighted'
      }
    } else {
      this.upsideTimer = 0
    }
    return ''
  }

  exportReport(meta: { map: number; car: number; fps: number; q: number; res: number; steerMode: string }): string {
    return JSON.stringify(
      {
        app: 'Indian Road 4x4',
        platform: isMobileTouch ? 'Android/Mobile Touch' : 'Desktop',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
        autoFixes: this.autoFixes,
        current: meta,
        recentEvents: this.logs.slice(-20)
      },
      null,
      2
    )
  }
}
