import { Capacitor } from '@capacitor/core'

export const isMobileTouch: boolean =
  typeof window !== 'undefined' &&
  (Capacitor.isNativePlatform() ||
    window.matchMedia?.('(pointer: coarse)').matches === true)
