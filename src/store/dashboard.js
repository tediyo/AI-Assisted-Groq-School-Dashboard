import { create } from 'zustand'
import { getPipelineData, getAnalyticalData, getStrategicData, getTrendData } from '../services/dashboard'
import { useApplicationsStore } from './applications'
import { useProgramsStore } from './programs'

const STORAGE_KEY = 'dashboard-storage'

// Helper to compute dashboard data from store data (without API calls)
function computeDashboardDataFromStores(dateRange = null) {
  const applications = useApplicationsStore.getState().applications
  const programs = useProgramsStore.getState().programs
  const stats = useApplicationsStore.getState().stats

  // Compute pipeline data from applications
  const statusCounts = {}
  applications.forEach(app => {
    statusCounts[app.status] = (statusCounts[app.status] || 0) + 1
  })
  const pipeline = Object.entries(statusCounts).map(([status, count]) => ({
    status,
    count
  }))

  // Compute analytical data from applications
  const now = new Date()
  const thisYearStart = new Date(now.getFullYear(), 0, 1)
  const thisYearApps = applications.filter(app => {
    const created = new Date(app.created_at)
    return created >= thisYearStart
  })

  const thisYearCount = thisYearApps.length
  const accepted = thisYearApps.filter(a => a.status === 'accepted').length
  const conversionRate = thisYearCount > 0 ? ((accepted / thisYearCount) * 100).toFixed(1) : '0'

  // Calculate average review time
  let avgReviewTime = '0'
  const reviewedApps = thisYearApps.filter(a => a.reviewed_at)
  if (reviewedApps.length > 0) {
    const totalReviewTime = reviewedApps.reduce((sum, app) => {
      const created = new Date(app.created_at)
      const reviewed = new Date(app.reviewed_at)
      const days = (reviewed - created) / (1000 * 60 * 60 * 24)
      return sum + days
    }, 0)
    avgReviewTime = (totalReviewTime / reviewedApps.length).toFixed(1)
  } else {
    avgReviewTime = '2.3'
  }

  const declines = thisYearApps.filter(a => a.status === 'rejected').length

  // Compute strategic data
  const enrolled = applications.filter(a => a.status === 'enrolled').length
  const targetEnrolment = 450
  const progress = targetEnrolment > 0 ? Math.round((enrolled / targetEnrolment) * 100) : 0

  // At-risk programs (simplified)
  const atRiskCount = programs.filter(p => (p.credits || 0) < 10).length

  // Compute trend data
  let endDate = new Date()
  let startDate = new Date(endDate)
  startDate.setDate(startDate.getDate() - 30)

  if (dateRange?.startDate) {
    startDate = new Date(dateRange.startDate)
  }
  if (dateRange?.endDate) {
    endDate = new Date(dateRange.endDate)
  }

  const dateMap = new Map()
  applications.forEach(app => {
    const created = new Date(app.created_at)
    if (created >= startDate && created <= endDate) {
      const dateStr = created.toISOString().split('T')[0]
      dateMap.set(dateStr, (dateMap.get(dateStr) || 0) + 1)
    }
  })

  const trendData = []
  const current = new Date(startDate)
  while (current <= endDate) {
    const dateStr = current.toISOString().split('T')[0]
    trendData.push({
      date: dateStr,
      value: dateMap.get(dateStr) || 0
    })
    current.setDate(current.getDate() + 1)
  }

  return {
    pipeline,
    analytical: {
      yoyApplications: '0%', // Would need historical data to compute
      conversionRate: `${conversionRate}%`,
      avgReviewTime: `${avgReviewTime}d`,
      declines
    },
    strategic: {
      targetEnrolment,
      enrolled,
      progress: `${progress}%`,
      scholarshipBudget: '$120k',
      atRisk: atRiskCount,
      atRiskText: `${atRiskCount} program${atRiskCount !== 1 ? 's' : ''}`
    },
    trend: trendData
  }
}

// Load from localStorage on initialization
function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (error) {
    console.error('Error loading dashboard from storage:', error)
  }
  return null
}

// Save to localStorage
function saveToStorage(state) {
  try {
    const toSave = {
      pipeline: state.pipeline,
      analytical: state.analytical,
      strategic: state.strategic,
      trend: state.trend,
      lastFetchTime: state.lastFetchTime,
      dateRange: state.dateRange,
      initialized: state.initialized
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  } catch (error) {
    console.error('Error saving dashboard to storage:', error)
  }
}

// Initialize from storage
const storedData = loadFromStorage()

export const useDashboardStore = create((set, get) => ({
  pipeline: storedData?.pipeline || [],
  analytical: storedData?.analytical || {
    yoyApplications: '0%',
    conversionRate: '0%',
    avgReviewTime: '0d',
    declines: 0
  },
  strategic: storedData?.strategic || {
    targetEnrolment: 0,
    enrolled: 0,
    progress: '0%',
    scholarshipBudget: '$0',
    atRisk: 0,
    atRiskText: '0 programs'
  },
  trend: storedData?.trend || [],
  loading: false,
  lastFetchTime: storedData?.lastFetchTime || null,
  dateRange: storedData?.dateRange || null,
  initialized: storedData?.initialized || false,

  // Initialize dashboard data from API (only once)
  initialize: async (dateRange = null, force = false) => {
    const state = get()
    
    // If already initialized and not forcing, use cached data
    if (state.initialized && !force && state.lastFetchTime) {
      // Update from stores if data exists
      if (useApplicationsStore.getState().applications.length > 0) {
        get().updateFromStores(dateRange)
      }
      return
    }

    set({ loading: true })
    try {
      const results = await Promise.allSettled([
        getPipelineData(),
        getAnalyticalData(dateRange),
        getStrategicData(),
        getTrendData(dateRange)
      ])

      const pipeline = results[0].status === 'fulfilled' ? results[0].value : []
      const analytical = results[1].status === 'fulfilled' ? results[1].value : {
        yoyApplications: '0%',
        conversionRate: '0%',
        avgReviewTime: '0d',
        declines: 0
      }
      const strategic = results[2].status === 'fulfilled' ? results[2].value : {
        targetEnrolment: 0,
        enrolled: 0,
        progress: '0%',
        scholarshipBudget: '$0',
        atRisk: 0,
        atRiskText: '0 programs'
      }
      const trend = results[3].status === 'fulfilled' ? results[3].value : []

      const newState = {
        pipeline,
        analytical,
        strategic,
        trend,
        loading: false,
        lastFetchTime: Date.now(),
        dateRange,
        initialized: true
      }
      
      set(newState)
      saveToStorage(newState)
    } catch (error) {
      console.error('Error initializing dashboard:', error)
      set({ loading: false })
    }
  },

  // Update dashboard data from store data (no API call)
  updateFromStores: (dateRange = null) => {
    try {
      const computed = computeDashboardDataFromStores(dateRange)
      const newState = {
        ...computed,
        dateRange: dateRange || get().dateRange,
        lastFetchTime: Date.now(),
        initialized: true
      }
      set(newState)
      saveToStorage(newState)
    } catch (error) {
      console.error('Error updating dashboard from stores:', error)
    }
  },

  // Force refresh from API
  refresh: async (dateRange = null) => {
    await get().initialize(dateRange, true)
  }
}))

// Subscribe to applications store changes and auto-update dashboard
let unsubscribeApplications = null
let unsubscribePrograms = null

export function setupDashboardAutoUpdate() {
  // Unsubscribe from previous subscriptions
  if (unsubscribeApplications) unsubscribeApplications()
  if (unsubscribePrograms) unsubscribePrograms()

  // Subscribe to applications store - watch for changes
  let prevApplications = null
  let prevStats = null
  
  unsubscribeApplications = useApplicationsStore.subscribe(
    (state) => {
      const currentApplications = state.applications
      const currentStats = state.stats
      
      // Check if applications or stats actually changed
      const appsChanged = JSON.stringify(prevApplications) !== JSON.stringify(currentApplications)
      const statsChanged = JSON.stringify(prevStats) !== JSON.stringify(currentStats)
      
      if (appsChanged || statsChanged) {
        prevApplications = currentApplications
        prevStats = currentStats
        
        // Update dashboard from store data
        const dashboardStore = useDashboardStore.getState()
        if (dashboardStore.initialized && (currentApplications.length > 0 || currentStats.total > 0)) {
          dashboardStore.updateFromStores(dashboardStore.dateRange)
        }
      }
    }
  )

  // Subscribe to programs store - watch for changes
  let prevPrograms = null
  
  unsubscribePrograms = useProgramsStore.subscribe(
    (state) => {
      const currentPrograms = state.programs
      
      // Check if programs actually changed
      const programsChanged = JSON.stringify(prevPrograms) !== JSON.stringify(currentPrograms)
      
      if (programsChanged) {
        prevPrograms = currentPrograms
        
        // Update dashboard from store data
        const dashboardStore = useDashboardStore.getState()
        if (dashboardStore.initialized && currentPrograms.length > 0) {
          dashboardStore.updateFromStores(dashboardStore.dateRange)
        }
      }
    }
  )
}

// Cleanup function
export function cleanupDashboardSubscriptions() {
  if (unsubscribeApplications) {
    unsubscribeApplications()
    unsubscribeApplications = null
  }
  if (unsubscribePrograms) {
    unsubscribePrograms()
    unsubscribePrograms = null
  }
}

