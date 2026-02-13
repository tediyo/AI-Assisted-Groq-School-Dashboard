import { create } from 'zustand'
import { listApplications, getApplication, updateApplicationStatus, getApplicationStats } from '../services/applications'
import { useAuthStore } from './auth'

// Get storage key based on current school ID (so each school has its own cache)
function getStorageKey() {
  const authStore = useAuthStore.getState()
  const schoolId = authStore.schoolId
  return schoolId ? `applications-storage-${schoolId}` : 'applications-storage-default'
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
    console.error('Error loading applications from storage:', error)
  }
  return null
}

// Save to localStorage
function saveToStorage(state) {
  try {
    const authStore = useAuthStore.getState()
    const storageKey = getStorageKey()
    const toSave = {
      applications: state.applications,
      stats: state.stats,
      lastFetchTime: state.lastFetchTime,
      lastStatsFetchTime: state.lastStatsFetchTime,
      schoolId: authStore.schoolId // Store school ID to verify on next load
    }
    localStorage.setItem(storageKey, JSON.stringify(toSave))
  } catch (error) {
    console.error('Error saving applications to storage:', error)
  }
}

// Clear applications storage (called on logout or school change)
export function clearApplicationsStorage() {
  try {
    // Clear current school's storage
    const storageKey = getStorageKey()
    localStorage.removeItem(storageKey)
    
    // Clear all applications-storage-* keys (in case of orphaned data)
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('applications-storage-')) {
        localStorage.removeItem(key)
      }
    })
  } catch (error) {
    console.error('Error clearing applications storage:', error)
  }
}

// Initialize from storage - but don't load at module init (will load lazily when school ID is ready)
const storedData = null // Always start empty, load lazily

export const useApplicationsStore = create((set, get) => ({
  applications: [], // Always start empty
  selectedApplication: null,
  stats: {
    total: 0,
    pending: 0,
    under_review: 0,
    accepted: 0,
    rejected: 0,
    waitlisted: 0,
  },
  loading: false,
  error: null,
  lastFetchTime: null, // Always start empty
  lastStatsFetchTime: null, // Always start empty
  CACHE_DURATION: 30000, // 30 seconds cache
  
  // Clear all applications data (called when school changes or on logout)
  clearApplicationsData: () => {
    console.log('🧹 Applications: Clearing all applications data from store')
    set({ 
      applications: [], 
      selectedApplication: null,
      stats: {
        total: 0,
        pending: 0,
        under_review: 0,
        accepted: 0,
        rejected: 0,
        waitlisted: 0,
      },
      lastFetchTime: null,
      lastStatsFetchTime: null,
      error: null 
    })
  },

  fetchApplications: async (filters = {}, force = false) => {
    let state = get()
    const now = Date.now()
    
    // CRITICAL: Check if school ID is available - if not, wait a bit and retry
    const authStore = useAuthStore.getState()
    const currentSchoolId = authStore.schoolId
    
    if (!currentSchoolId) {
      // Wait a bit for auth to load, then retry
      await new Promise(resolve => setTimeout(resolve, 500))
      const retryAuthStore = useAuthStore.getState()
      if (!retryAuthStore.schoolId) {
        console.warn('⚠️ Applications: School ID not available')
        set({ loading: false, error: 'School information not loaded yet' })
        return
      }
    }
    
    // Try to load from storage if we don't have data yet (lazy load)
    if (state.applications.length === 0 && !state.lastFetchTime) {
      const storedData = loadFromStorage()
      if (storedData && storedData.applications && storedData.applications.length > 0) {
        console.log('✅ Applications: Loaded', storedData.applications.length, 'applications from storage')
        set({ 
          applications: storedData.applications, 
          stats: storedData.stats || state.stats,
          lastFetchTime: storedData.lastFetchTime,
          lastStatsFetchTime: storedData.lastStatsFetchTime
        })
        state = get()
      }
    }
    
    // Check if school ID matches - if not, clear store and force refresh
    if (state.applications.length > 0) {
      const storedData = loadFromStorage()
      if (storedData && storedData.schoolId && storedData.schoolId !== currentSchoolId) {
        console.log('🏫 Applications: School ID mismatch detected, clearing store')
        set({ applications: [], lastFetchTime: null, lastStatsFetchTime: null })
        clearApplicationsStorage()
        force = true
        state = get()
      }
    }
    
    // If we have data in store (from localStorage or previous fetch), use it unless forced
    // Only fetch from API if:
    // 1. Force is true (explicit refresh)
    // 2. We have no data at all
    // 3. Data is very stale (more than 5 minutes) AND we're not in a loading state
    const isStale = state.lastFetchTime && (now - state.lastFetchTime) > 300000 // 5 minutes
    const hasData = state.applications.length > 0
    
    if (!force && hasData && !isStale) {
      return // Use cached data
    }
    
    // If we have data but it's stale, use it and fetch in background (non-blocking)
    if (!force && hasData && isStale) {
      // Fetch in background without blocking
      get().fetchApplications(filters, true).catch(err => {
        console.warn('Background refresh failed (non-critical):', err)
      })
      return // Return immediately with existing data
    }

    set({ loading: true, error: null })
    try {
      // Add timeout to prevent infinite loading (reduced since we prefer cached data)
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout. Please try again.')), 15000)
      )
      
      const result = await Promise.race([
        listApplications(filters),
        timeoutPromise
      ])
      
      // Handle both paginated and non-paginated responses
      const applications = result.data || result || []
      const newState = { applications, loading: false, lastFetchTime: Date.now() }
      set(newState)
      saveToStorage({ ...get(), ...newState })
    } catch (error) {
      console.error('Error fetching applications:', error)
      // Don't clear applications on error - keep existing data
      const currentState = get()
      set({ 
        // Don't set error in store (we removed error display)
        loading: false,
        // Keep existing applications if we have them
        applications: currentState.applications.length > 0 ? currentState.applications : []
      })
    }
  },

  fetchApplication: async (id) => {
    const state = get()
    
    // Check if we already have this application cached
    if (state.selectedApplication?.id === id && state.selectedApplication) {
      // Return cached application immediately
      return state.selectedApplication
    }
    
    // Check if application exists in applications list (from localStorage or previous fetch)
    const cachedApp = state.applications.find(app => app.id === id)
    if (cachedApp) {
      // Use cached application from list
      set({ selectedApplication: cachedApp, loading: false, error: null })
      return cachedApp
    }
    
    // Clear previous application before fetching new one
    set({ selectedApplication: null, loading: true, error: null })
    
    try {
      // Add timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 15000)
      )
      
      const application = await Promise.race([
        getApplication(id),
        timeoutPromise
      ])
      
      set({ selectedApplication: application, loading: false, error: null })
      return application
    } catch (error) {
      console.error('Error fetching application:', error)
      // Don't set error in store (we removed error display)
      set({ loading: false })
      
      // Try to use cached application from list if available
      const currentState = get()
      const fallbackApp = currentState.applications.find(app => app.id === id)
      if (fallbackApp) {
        set({ selectedApplication: fallbackApp })
        return fallbackApp
      }
      
      // If no cached data available, keep loading false but don't throw
      // This prevents infinite loading state
      return null
    }
  },

  updateApplication: async (id, updates) => {
    try {
      set({ loading: true, error: null })
      
      const updated = await updateApplicationStatus(id, updates)
      
      // Update in local state
      const applications = get().applications.map(app => 
        app.id === id ? { ...app, ...updated } : app
      )
      
      // Update selected application if it's the one being updated
      const selectedApplication = get().selectedApplication
      if (selectedApplication && selectedApplication.id === id) {
        set({ selectedApplication: { ...selectedApplication, ...updated } })
      }
      
      const newState = { applications, loading: false }
      set(newState)
      saveToStorage({ ...get(), ...newState })
      
      // Refresh stats
      await get().fetchStats()
      
      return updated
    } catch (error) {
      console.error('Error updating application:', error)
      set({ error: error.message, loading: false })
      throw error
    }
  },

  fetchStats: async (force = false) => {
    // Stats are less critical, can use longer cache
    const state = get()
    const now = Date.now()
    if (!force && state.lastStatsFetchTime && (now - state.lastStatsFetchTime) < 60000 && state.stats.total > 0) {
      return // Use cached stats
    }

    try {
      const stats = await getApplicationStats()
      const newState = { stats, lastStatsFetchTime: Date.now() }
      set(newState)
      saveToStorage({ ...get(), ...newState })
    } catch (error) {
      console.error('Error fetching stats:', error)
      // Don't throw - stats are not critical
    }
  },

  clearSelected: () => {
    set({ selectedApplication: null })
  },
}))

