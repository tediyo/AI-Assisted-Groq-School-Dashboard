/**
 * Production-safe logger utility
 * Automatically disables logs in production builds
 * Keeps errors and warnings for debugging
 */

const isDevelopment = import.meta.env.DEV

export const logger = {
  /**
   * Log debug information (only in development)
   */
  log: (...args) => {
    if (isDevelopment) {
      console.log(...args)
    }
  },

  /**
   * Log warnings (always enabled for important issues)
   */
  warn: (...args) => {
    console.warn(...args)
  },

  /**
   * Log errors (always enabled)
   */
  error: (...args) => {
    console.error(...args)
  },

  /**
   * Log info (only in development)
   */
  info: (...args) => {
    if (isDevelopment) {
      console.info(...args)
    }
  },

  /**
   * Log debug (only in development, more verbose)
   */
  debug: (...args) => {
    if (isDevelopment) {
      console.debug(...args)
    }
  },

  /**
   * Group logs (only in development)
   */
  group: (...args) => {
    if (isDevelopment) {
      console.group(...args)
    }
  },

  /**
   * End log group (only in development)
   */
  groupEnd: () => {
    if (isDevelopment) {
      console.groupEnd()
    }
  },
}

export default logger

