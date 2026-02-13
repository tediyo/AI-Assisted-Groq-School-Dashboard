import { create } from 'zustand'
import { 
  getEnrollmentTrends, 
  getMarketingSourceAnalysis, 
  getPipelineEfficiency, 
  getDemographicsReport,
  getConversionRateAnalysis 
} from '../services/reports'
import { useApplicationsStore } from './applications'
import { useProgramsStore } from './programs'
import { useAuthStore } from './auth'

// Get storage key based on current school ID (so each school has its own cache)
function getStorageKey() {
  const authStore = useAuthStore.getState()
  const schoolId = authStore.schoolId
  return schoolId ? `reports-storage-${schoolId}` : 'reports-storage-default'
}

// Load from localStorage (for current school)
// IMPORTANT: Only loads if school ID is available
function loadFromStorage() {
  try {
    const authStore = useAuthStore.getState()
    const schoolId = authStore.schoolId
    
    // Don't load if school ID isn't available yet (will load later when school ID is ready)
    if (!schoolId) {
      return null
    }
    
    const storageKey = getStorageKey()
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      const parsed = JSON.parse(stored)
      // Verify this data is for the current school
      if (parsed.schoolId === schoolId) {
        return parsed
      } else {
        // School changed, clear old data
        localStorage.removeItem(storageKey)
      }
    }
  } catch (error) {
    console.error('Error loading reports from storage:', error)
  }
  return null
}

// Save to localStorage
function saveToStorage(state) {
  try {
    const authStore = useAuthStore.getState()
    const storageKey = getStorageKey()
    const toSave = {
      enrollment: state.enrollment,
      marketing: state.marketing,
      pipeline: state.pipeline,
      demographics: state.demographics,
      conversion: state.conversion,
      lastFetchTime: state.lastFetchTime,
      dateRange: state.dateRange,
      schoolId: authStore.schoolId // Store school ID to verify on next load
    }
    localStorage.setItem(storageKey, JSON.stringify(toSave))
  } catch (error) {
    console.error('Error saving reports to storage:', error)
  }
}

// Clear reports storage (called on logout or school change)
export function clearReportsStorage() {
  try {
    // Clear current school's storage
    const storageKey = getStorageKey()
    localStorage.removeItem(storageKey)
    
    // Clear all reports-storage-* keys (in case of orphaned data)
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('reports-storage-')) {
        localStorage.removeItem(key)
      }
    })
  } catch (error) {
    console.error('Error clearing reports storage:', error)
  }
}

// Helper to compute reports from store data (when possible)
function computeReportsFromStores(dateRange = null) {
  const applications = useApplicationsStore.getState().applications
  const programs = useProgramsStore.getState().programs

  // Compute enrollment trends from applications
  const now = new Date()
  const startDate = dateRange?.startDate ? new Date(dateRange.startDate) : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const endDate = dateRange?.endDate ? new Date(dateRange.endDate) : now

  const filteredApps = applications.filter(app => {
    const created = new Date(app.created_at)
    return created >= startDate && created <= endDate
  })

  // Group by month
  const monthlyData = {}
  filteredApps.forEach(app => {
    const date = new Date(app.created_at)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = { applications: 0, enrolled: 0 }
    }
    monthlyData[monthKey].applications++
    if (app.status === 'enrolled') {
      monthlyData[monthKey].enrolled++
    }
  })

  const trends = Object.entries(monthlyData)
    .map(([month, data]) => ({
      month,
      applications: data.applications,
      enrolled: data.enrolled,
      conversionRate: data.applications > 0 
        ? ((data.enrolled / data.applications) * 100).toFixed(1) 
        : '0'
    }))
    .sort((a, b) => a.month.localeCompare(b.month))

  // Compute marketing source analysis
  const sourceMap = {}
  filteredApps.forEach(app => {
    const source = app.additional_info?.marketing_source || app.marketing_source || 'Unknown'
    if (!sourceMap[source]) {
      sourceMap[source] = { total: 0, accepted: 0, enrolled: 0 }
    }
    sourceMap[source].total++
    if (app.status === 'accepted') sourceMap[source].accepted++
    if (app.status === 'enrolled') sourceMap[source].enrolled++
  })

  const sources = Object.entries(sourceMap).map(([name, data]) => ({
    name,
    total: data.total,
    accepted: data.accepted,
    enrolled: data.enrolled,
    conversionRate: data.total > 0 ? ((data.accepted / data.total) * 100).toFixed(1) : '0',
    enrollmentRate: data.total > 0 ? ((data.enrolled / data.total) * 100).toFixed(1) : '0'
  }))

  // Compute pipeline efficiency
  const statusCounts = {}
  filteredApps.forEach(app => {
    statusCounts[app.status] = (statusCounts[app.status] || 0) + 1
  })

  const stages = Object.entries(statusCounts).map(([name, count]) => ({
    name,
    count,
    percentage: filteredApps.length > 0 ? ((count / filteredApps.length) * 100).toFixed(1) : '0'
  }))

  // Compute conversion rates
  const overall = filteredApps.length > 0 
    ? ((filteredApps.filter(a => a.status === 'accepted').length / filteredApps.length) * 100).toFixed(1)
    : '0'

  const byProgram = {}
  filteredApps.forEach(app => {
    const programName = app.courses?.title || 'Unknown'
    if (!byProgram[programName]) {
      byProgram[programName] = { total: 0, accepted: 0 }
    }
    byProgram[programName].total++
    if (app.status === 'accepted') byProgram[programName].accepted++
  })

  const conversionByProgram = Object.entries(byProgram).map(([name, data]) => ({
    name,
    total: data.total,
    accepted: data.accepted,
    rate: data.total > 0 ? ((data.accepted / data.total) * 100).toFixed(1) : '0'
  }))

  return {
    enrollment: {
      trends,
      yoy: '0', // Would need historical data
      qoq: '0',
      mom: '0'
    },
    marketing: {
      sources,
      total: filteredApps.length,
      conversionBySource: {}
    },
    pipeline: {
      stages,
      avgTimeByStage: {},
      dropoffRates: {},
      totalTime: 0
    },
    demographics: {
      ageGroups: {},
      genders: {},
      countries: {},
      education: {}
    },
    conversion: {
      overall,
      byProgram: conversionByProgram,
      bySource: sources.map(s => ({ name: s.name, rate: s.conversionRate })),
      byMonth: trends.map(t => ({ month: t.month, rate: t.conversionRate }))
    }
  }
}

// Initialize from storage - but don't load at module init (will load lazily when school ID is ready)
const storedData = null // Always start empty, load lazily

export const useReportsStore = create((set, get) => ({
  enrollment: { trends: [], yoy: 0, qoq: 0, mom: 0 }, // Always start empty
  marketing: { sources: [], total: 0, conversionBySource: {} }, // Always start empty
  pipeline: { stages: [], avgTimeByStage: {}, dropoffRates: {}, totalTime: 0 }, // Always start empty
  demographics: { ageGroups: {}, genders: {}, countries: {}, education: {} }, // Always start empty
  conversion: { overall: 0, byProgram: [], bySource: [], byMonth: [] }, // Always start empty
  loading: false,
  lastFetchTime: null, // Always start empty
  dateRange: null, // Always start empty
  initialized: false, // Always start empty
  
  // Clear all reports data (called when school changes or on logout)
  clearReportsData: () => {
    console.log('🧹 Reports: Clearing all reports data from store')
    set({ 
      enrollment: { trends: [], yoy: 0, qoq: 0, mom: 0 },
      marketing: { sources: [], total: 0, conversionBySource: {} },
      pipeline: { stages: [], avgTimeByStage: {}, dropoffRates: {}, totalTime: 0 },
      demographics: { ageGroups: {}, genders: {}, countries: {}, education: {} },
      conversion: { overall: 0, byProgram: [], bySource: [], byMonth: [] },
      lastFetchTime: null,
      dateRange: null,
      initialized: false,
      error: null 
    })
  },

  // Load report data for a specific tab
  loadReport: async (tab, dateRange = null, force = false) => {
    let state = get()
    const dateRangeKey = dateRange ? JSON.stringify(dateRange) : 'default'
    const now = Date.now()
    
    // CRITICAL: Check if school ID is available - if not, wait a bit and retry
    const authStore = useAuthStore.getState()
    const currentSchoolId = authStore.schoolId
    
    if (!currentSchoolId) {
      // Wait a bit for auth to load, then retry
      await new Promise(resolve => setTimeout(resolve, 500))
      const retryAuthStore = useAuthStore.getState()
      if (!retryAuthStore.schoolId) {
        console.warn('⚠️ Reports: School ID not available')
        set({ loading: false, error: 'School information not loaded yet' })
        return
      }
    }
    
    // Try to load from storage if we don't have data yet (lazy load)
    if (!state.initialized && !state.lastFetchTime) {
      const storedData = loadFromStorage()
      if (storedData && storedData.initialized) {
        console.log('✅ Reports: Loaded reports from storage')
        set({ 
          enrollment: storedData.enrollment || state.enrollment,
          marketing: storedData.marketing || state.marketing,
          pipeline: storedData.pipeline || state.pipeline,
          demographics: storedData.demographics || state.demographics,
          conversion: storedData.conversion || state.conversion,
          lastFetchTime: storedData.lastFetchTime,
          dateRange: storedData.dateRange,
          initialized: storedData.initialized
        })
        state = get()
      }
    }
    
    // Check if school ID matches - if not, clear store and force refresh
    if (state.initialized) {
      const storedData = loadFromStorage()
      if (storedData && storedData.schoolId && storedData.schoolId !== currentSchoolId) {
        console.log('🏫 Reports: School ID mismatch detected, clearing store')
        get().clearReportsData()
        force = true
        state = get()
      }
    }
    
    // Check if we have cached data for this tab and date range
    const hasCachedData = state[tab] && (
      (state[tab].trends && state[tab].trends.length > 0) ||
      (state[tab].sources && state[tab].sources.length > 0) ||
      (state[tab].stages && state[tab].stages.length > 0) ||
      (state[tab].byProgram && state[tab].byProgram.length > 0)
    )
    const isStale = state.lastFetchTime && (now - state.lastFetchTime) > 300000 // 5 minutes
    
    // If we have data and it's not stale, use it
    if (!force && hasCachedData && state.dateRange === dateRangeKey && !isStale) {
      // Update from stores if data exists (no API call)
      if (useApplicationsStore.getState().applications.length > 0) {
        get().updateFromStores(dateRange)
        return
      }
      return // Use cached data
    }
    
    // If we have data but it's stale, use it and fetch in background
    if (!force && hasCachedData && state.dateRange === dateRangeKey && isStale) {
      // Fetch in background without blocking
      get().loadReport(tab, dateRange, true).catch(err => {
        console.warn('Background report refresh failed (non-critical):', err)
      })
      return // Return immediately with existing data
    }
    
    // If we have applications data, compute from stores instead of API
    if (!force && useApplicationsStore.getState().applications.length > 0) {
      get().updateFromStores(dateRange)
      return
    }

    set({ loading: true })
    try {
      const range = dateRange ? {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      } : null

      let result
      switch (tab) {
        case 'enrollment':
          result = await getEnrollmentTrends(range)
          break
        case 'marketing':
          result = await getMarketingSourceAnalysis(range)
          break
        case 'pipeline':
          result = await getPipelineEfficiency(range)
          break
        case 'demographics':
          result = await getDemographicsReport(range)
          break
        case 'conversion':
          result = await getConversionRateAnalysis(range)
          break
        default:
          set({ loading: false })
          return
      }

      const newState = {
        [tab]: result,
        loading: false,
        lastFetchTime: Date.now(),
        dateRange: dateRangeKey,
        initialized: true
      }
      
      set(newState)
      saveToStorage({ ...get(), ...newState })
    } catch (error) {
      console.error('Error loading report:', error)
      // Don't clear report data on error - keep existing data
      set({ loading: false, error: error.message })
    }
  },

  // Update reports from store data (no API call)
  updateFromStores: (dateRange = null) => {
    try {
      const computed = computeReportsFromStores(dateRange)
      const dateRangeKey = dateRange ? JSON.stringify(dateRange) : 'default'
      const newState = {
        ...computed,
        dateRange: dateRangeKey,
        lastFetchTime: Date.now(),
        initialized: true
      }
      set(newState)
      saveToStorage(newState)
    } catch (error) {
      console.error('Error updating reports from stores:', error)
    }
  },

  // Force refresh from API
  refresh: async (tab, dateRange = null) => {
    await get().loadReport(tab, dateRange, true)
  }
}))

// Subscribe to applications store changes and auto-update reports
let unsubscribeApplications = null

export function setupReportsAutoUpdate() {
  // Unsubscribe from previous subscription
  if (unsubscribeApplications) unsubscribeApplications()

  // Subscribe to applications store - watch for changes
  let prevApplications = null
  
  unsubscribeApplications = useApplicationsStore.subscribe(
    (state) => {
      const currentApplications = state.applications
      
      // Check if applications actually changed
      const appsChanged = JSON.stringify(prevApplications) !== JSON.stringify(currentApplications)
      
      if (appsChanged) {
        prevApplications = currentApplications
        
        // Update reports from store data
        const reportsStore = useReportsStore.getState()
        if (reportsStore.initialized && currentApplications.length > 0) {
          const dateRange = reportsStore.dateRange ? JSON.parse(reportsStore.dateRange) : null
          reportsStore.updateFromStores(dateRange)
        }
      }
    }
  )
}

// Cleanup function
export function cleanupReportsSubscriptions() {
  if (unsubscribeApplications) {
    unsubscribeApplications()
    unsubscribeApplications = null
  }
}

