import { useState, useEffect } from 'react'

/**
 * Custom hook for debouncing values
 * @param {any} value - The value to debounce
 * @param {number} delay - Delay in milliseconds (default: 300ms)
 * @returns {any} - Debounced value
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

/**
 * Custom hook for throttling function calls
 * @param {Function} callback - Function to throttle
 * @param {number} delay - Delay in milliseconds (default: 300ms)
 * @returns {Function} - Throttled function
 */
export function useThrottle(callback, delay = 300) {
  const [lastRun, setLastRun] = useState(Date.now())

  return (...args) => {
    const now = Date.now()
    if (now - lastRun >= delay) {
      callback(...args)
      setLastRun(now)
    }
  }
}







