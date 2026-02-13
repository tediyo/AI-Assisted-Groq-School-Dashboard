import { getCachedSchoolId } from '@/utils/userCache'

// Base API URL - works in both client and server
const getApiUrl = () => {
  if (typeof window !== 'undefined') {
    return window.location.origin
  }
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
}

/**
 * Helper to get current user's school_id
 */
async function getUserSchoolId() {
  return await getCachedSchoolId()
}

/**
 * Optimized fetch wrapper with AbortController support
 */
async function fetchWithAbort(url, options = {}) {
  const { signal, ...fetchOptions } = options
  
  const controller = signal || new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 20000) // 20s timeout

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
      },
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: response.statusText }))
      throw new Error(error.error || `HTTP ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.')
    }
    throw error
  }
}

/**
 * Get enrollment trends (YoY, QoQ, MoM)
 * 
 * OPTIMIZED: Uses API route with database-level aggregation
 */
export async function getEnrollmentTrends(dateRange = {}, options = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { trends: [], yoy: 0, qoq: 0, mom: 0 }

    const apiUrl = getApiUrl()
    const url = new URL(`${apiUrl}/api/reports/enrollment`)
    url.searchParams.set('school_id', schoolId)
    
    if (dateRange.startDate) {
      url.searchParams.set('start_date', dateRange.startDate)
    }
    if (dateRange.endDate) {
      url.searchParams.set('end_date', dateRange.endDate)
    }

    return await fetchWithAbort(url.toString(), {
      method: 'GET',
      signal: options.signal,
      cache: options.cache || 'default', // Use default cache like courses2
    })
  } catch (error) {
    console.error('Error fetching enrollment trends:', error)
    return { trends: [], yoy: 0, qoq: 0, mom: 0 }
  }
}

/**
 * Get marketing source analysis
 * 
 * OPTIMIZED: Uses API route with optimized aggregation
 */
export async function getMarketingSourceAnalysis(dateRange = {}, options = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { sources: [], total: 0, conversionBySource: {} }

    const apiUrl = getApiUrl()
    const url = new URL(`${apiUrl}/api/reports/marketing`)
    url.searchParams.set('school_id', schoolId)
    
    if (dateRange.startDate) {
      url.searchParams.set('start_date', dateRange.startDate)
    }
    if (dateRange.endDate) {
      url.searchParams.set('end_date', dateRange.endDate)
    }

    return await fetchWithAbort(url.toString(), {
      method: 'GET',
      signal: options.signal,
      cache: options.cache || 'default', // Use default cache like courses2
    })
  } catch (error) {
    console.error('Error fetching marketing source analysis:', error)
    return { sources: [], total: 0, conversionBySource: {} }
  }
}

/**
 * Get pipeline efficiency metrics
 * 
 * OPTIMIZED: Uses API route with single-pass processing
 */
export async function getPipelineEfficiency(dateRange = {}, options = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { 
      stages: [], 
      avgTimeByStage: {}, 
      dropoffRates: {},
      totalTime: 0
    }

    const apiUrl = getApiUrl()
    const url = new URL(`${apiUrl}/api/reports/pipeline`)
    url.searchParams.set('school_id', schoolId)
    
    if (dateRange.startDate) {
      url.searchParams.set('start_date', dateRange.startDate)
    }
    if (dateRange.endDate) {
      url.searchParams.set('end_date', dateRange.endDate)
    }

    return await fetchWithAbort(url.toString(), {
      method: 'GET',
      signal: options.signal,
      cache: options.cache || 'default', // Use default cache like courses2
    })
  } catch (error) {
    console.error('Error fetching pipeline efficiency:', error)
    return { 
      stages: [], 
      avgTimeByStage: {}, 
      dropoffRates: {},
      totalTime: 0
    }
  }
}

/**
 * Get demographic reports
 * 
 * OPTIMIZED: Uses API route with optimized processing
 */
export async function getDemographicsReport(dateRange = {}, options = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { 
      ageGroups: {}, 
      genders: {}, 
      countries: {},
      education: {}
    }

    const apiUrl = getApiUrl()
    const url = new URL(`${apiUrl}/api/reports/demographics`)
    url.searchParams.set('school_id', schoolId)
    
    if (dateRange.startDate) {
      url.searchParams.set('start_date', dateRange.startDate)
    }
    if (dateRange.endDate) {
      url.searchParams.set('end_date', dateRange.endDate)
    }

    return await fetchWithAbort(url.toString(), {
      method: 'GET',
      signal: options.signal,
      cache: options.cache || 'default', // Use default cache like courses2
    })
  } catch (error) {
    console.error('Error fetching demographics:', error)
    return { 
      ageGroups: {}, 
      genders: {}, 
      countries: {},
      education: {}
    }
  }
}

/**
 * Get conversion rate analysis
 * 
 * OPTIMIZED: Uses API route with efficient joins
 */
export async function getConversionRateAnalysis(dateRange = {}, options = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { 
      overall: 0, 
      byProgram: [], 
      bySource: [],
      byMonth: []
    }

    const apiUrl = getApiUrl()
    const url = new URL(`${apiUrl}/api/reports/conversion`)
    url.searchParams.set('school_id', schoolId)
    
    if (dateRange.startDate) {
      url.searchParams.set('start_date', dateRange.startDate)
    }
    if (dateRange.endDate) {
      url.searchParams.set('end_date', dateRange.endDate)
    }

    return await fetchWithAbort(url.toString(), {
      method: 'GET',
      signal: options.signal,
      cache: options.cache || 'default', // Use default cache like courses2
    })
  } catch (error) {
    console.error('Error fetching conversion rate analysis:', error)
    return { 
      overall: 0, 
      byProgram: [], 
      bySource: [],
      byMonth: []
    }
  }
}
