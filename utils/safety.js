// utils/safety.js
// Frontend mock for the Safety Score model. Mimics a real ML service.

import { Platform } from 'react-native'

// Simple deterministic hash to keep results stable per destination
function hashCode(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i)
  return Math.abs(h)
}

function timeOfDayIST() {
  const now = new Date()
  const tzOffsetIST = 5.5 * 60 // minutes
  const localOffset = -now.getTimezoneOffset() // minutes
  const diff = (tzOffsetIST - localOffset) * 60 * 1000
  const ist = new Date(now.getTime() + diff)
  const h = ist.getHours()
  if (h >= 5 && h < 12) return 'morning'
  if (h >= 12 && h < 17) return 'afternoon'
  if (h >= 17 && h < 21) return 'evening'
  return 'night'
}

function clamp(v, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, v))
}

export async function getSafetyScoreMock({ lat, lon, destination = '', startDate, travelMode = 'flight' }) {
  // Base from destination hash (0..100)
  const base = (hashCode(destination || 'Unknown') % 41) + 50 // 50..90

  // Time-of-day adjustment
  const tod = timeOfDayIST()
  let todAdj = 0
  if (tod === 'night') todAdj = -12
  else if (tod === 'evening') todAdj = -6
  else if (tod === 'morning') todAdj = +4

  // Travel mode
  const modeAdj = travelMode === 'car' ? -3 : travelMode === 'train' ? -1 : travelMode === 'bus' ? -4 : +0

  // Simple weather proxy using coordinates (no real API):
  // more inland lat (|lat| high) => slightly lower score; coastal (|lat| low) => slightly higher
  const coordAdj = lat != null ? (Math.max(0, 25 - Math.abs(lat)) / 25) * 6 - 3 : 0

  // Trip start proximity: if within 2 hours of start, lower score slightly due to hustle
  let startAdj = 0
  if (startDate) {
    const ts = new Date(startDate).getTime()
    if (isFinite(ts)) {
      const diffMs = ts - Date.now()
      if (diffMs <= 0) startAdj = +2
      else if (diffMs < 2 * 3600 * 1000) startAdj = -2
    }
  }

  const noise = (hashCode(`${destination}-${tod}-${travelMode}-${Platform.OS}`) % 7) - 3 // -3..+3

  const score = clamp(Math.round(base + todAdj + modeAdj + coordAdj + startAdj + noise))

  const details = {
    destination,
    timeOfDay: tod,
    travelMode,
    adjustments: { todAdj, modeAdj, coordAdj, startAdj, noise },
  }

  return { score, details }
}
