import { create } from 'zustand'
import { createCourse, listCourses, updateCourse, deleteCourse, deleteCourses } from '../services/courses'
import { useAuthStore } from './auth'

// Get storage key based on current school ID (so each school has its own cache)
function getStorageKey() {
  const authStore = useAuthStore.getState()
  const schoolId = authStore.schoolId
  return schoolId ? `programs-storage-${schoolId}` : 'programs-storage-default'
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
    console.error('Error loading programs from storage:', error)
  }
  return null
}

// Save to localStorage
function saveToStorage(state) {
  try {
    const authStore = useAuthStore.getState()
    const storageKey = getStorageKey()
    const toSave = {
      programs: state.programs,
      pagination: state.pagination,
      lastFetchTime: state.lastFetchTime,
      schoolId: authStore.schoolId // Store school ID to verify on next load
    }
    localStorage.setItem(storageKey, JSON.stringify(toSave))
  } catch (error) {
    console.error('Error saving programs to storage:', error)
  }
}

// Clear programs storage (called on logout or school change)
export function clearProgramsStorage() {
  try {
    // Clear current school's storage
    const storageKey = getStorageKey()
    localStorage.removeItem(storageKey)
    
    // Clear all programs-storage-* keys (in case of orphaned data)
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('programs-storage-')) {
        localStorage.removeItem(key)
      }
    })
  } catch (error) {
    console.error('Error clearing programs storage:', error)
  }
}

// Initialize from storage - but don't load at module init (will load lazily when school ID is ready)
const storedData = null // Always start empty, load lazily

export const useProgramsStore = create((set, get) => ({
  programs: [], // Always start empty
  pagination: {
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  },
  loading: false,
  error: null,
  lastFetchTime: null, // Always start empty
  CACHE_DURATION: 30000, // 30 seconds cache
  
  // Clear all programs data (called when school changes or on logout)
  clearProgramsData: () => {
    console.log('🧹 Programs: Clearing all programs data from store')
    set({ 
      programs: [], 
      pagination: {
        page: 1,
        limit: 50,
        total: 0,
        totalPages: 0
      },
      lastFetchTime: null,
      error: null 
    })
  },

  fetchPrograms: async (options = {}, force = false) => {
    // Default to fetching all programs (high limit) if no limit specified
    const fetchOptions = { limit: 1000, ...options }
    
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
        console.warn('⚠️ Programs: School ID not available')
        set({ loading: false, error: 'School information not loaded yet' })
        return
      }
    }
    
    // Try to load from storage if we don't have data yet (lazy load)
    if (state.programs.length === 0 && !state.lastFetchTime) {
      const storedData = loadFromStorage()
      if (storedData && storedData.programs && storedData.programs.length > 0) {
        console.log('✅ Programs: Loaded', storedData.programs.length, 'programs from storage')
        set({ 
          programs: storedData.programs, 
          pagination: storedData.pagination || state.pagination,
          lastFetchTime: storedData.lastFetchTime 
        })
        state = get()
      }
    }
    
    // Check if school ID matches - if not, clear store and force refresh
    if (state.programs.length > 0) {
      const storedData = loadFromStorage()
      if (storedData && storedData.schoolId && storedData.schoolId !== currentSchoolId) {
        console.log('🏫 Programs: School ID mismatch detected, clearing store')
        set({ programs: [], lastFetchTime: null })
        clearProgramsStorage()
        force = true
        state = get()
      }
    }
    
    // Check cache - don't refetch if data is fresh
    if (!force && state.lastFetchTime && (now - state.lastFetchTime) < state.CACHE_DURATION && state.programs.length > 0) {
      return // Use cached data
    }

    set({ loading: true, error: null })
    try {
      const result = await listCourses(fetchOptions)
      // Handle both paginated { data: [...] } and legacy array responses
      const courses = Array.isArray(result) ? result : (result.data || [])
      // Map courses to programs format for display
      const programs = courses.map((course) => ({
        id: course.id,
        name: course.title,
        modality: course.online ? 'Online' : course.hybrid ? 'Hybrid' : 'On-campus',
        fee: course.tuition || 0,
        seats: course.credits || 0,
        open: course.status === 'active',
        ...course, // Keep all course data for editing
      }))
      
      // Update pagination metadata if available
      const pagination = Array.isArray(result) ? get().pagination : {
        page: result.page || 1,
        limit: result.limit || fetchOptions.limit || 1000,
        total: result.total || programs.length,
        totalPages: result.totalPages || Math.ceil((result.total || programs.length) / (result.limit || fetchOptions.limit || 1000))
      }
      
      const newState = { programs, pagination, loading: false, lastFetchTime: Date.now() }
      set(newState)
      saveToStorage({ ...get(), ...newState })
    } catch (error) {
      console.error('Error fetching programs:', error)
      set({ error: error.message, loading: false })
    }
  },

  createProgram: async (program) => {
    set({ loading: true, error: null })
    
    try {
      // Prepare course data for database
      const courseData = {
        title: program.title || program.name,
        course_code: program.course_code || null,
        short_description: program.short_description || '',
        description: program.description || program.short_description || '',
        category: program.category || 'General',
        subcategory: program.subcategory || null,
        tags: Array.isArray(program.tags) ? program.tags : [],
        level: program.level || 'mixed',
        duration_weeks: program.duration_weeks || 0,
        duration_hours: program.duration_hours || 0,
        duration_full_time: program.duration_full_time || false,
        credits: program.credits || program.seats || 0,
        prerequisites: Array.isArray(program.prerequisites) ? program.prerequisites : [],
        provider_name: program.provider_name || '',
        provider_type: program.provider_type || 'other',
        provider_website: program.provider_website || null,
        provider_accreditation: Array.isArray(program.provider_accreditation) ? program.provider_accreditation : [],
        municipality: program.municipality || null,
        county: program.county || null,
        region: program.region || null,
        address: program.address || null,
        coordinates_lat: program.coordinates_lat || null,
        coordinates_lng: program.coordinates_lng || null,
        online: program.online || false,
        hybrid: program.hybrid || false,
        career_paths: Array.isArray(program.career_paths) ? program.career_paths : [],
        skills: Array.isArray(program.skills) ? program.skills : [],
        tuition: program.tuition || program.fee || 0,
        currency: program.currency || 'SEK',
        free: program.free || false,
        scholarship: program.scholarship || false,
        start_date: program.start_date || null,
        end_date: program.end_date || null,
        application_deadline: program.application_deadline || null,
        flexible: program.flexible || false,
        difficulty_score: program.difficulty_score || 5,
        status: program.status || 'active',
        requirements_text: program.requirements_text || null,
        full_requirements_link: program.full_requirements_link || null,
        course_structure_details: program.course_structure_details || null,
        contact_email: program.contact_email || null,
        contact_phone: program.contact_phone || null,
        contact_website: program.contact_website || null,
        contact_address: program.contact_address || null,
        pace_percentage: program.pace_percentage || 100,
        distance_learning: program.distance_learning || false,
        time_of_day: program.time_of_day || 'day',
        student_aid_available: program.student_aid_available || false,
        // New fields
        about_course_benefits: Array.isArray(program.about_course_benefits) ? program.about_course_benefits : [],
        learning_outcomes: Array.isArray(program.learning_outcomes) ? program.learning_outcomes : [],
        job_opportunities_description: program.job_opportunities_description || null,
        job_opportunities_callout: program.job_opportunities_callout || null,
        job_roles: Array.isArray(program.job_roles) ? program.job_roles : [],
        financing_free: program.financing_free || false,
        financing_student_aid: program.financing_student_aid || false,
        financing_transitional_support: program.financing_transitional_support || false,
      }

      console.log('📞 About to call createCourse...')
      console.log('Course data keys:', Object.keys(courseData))
      console.log('Description length:', courseData.description?.length || 0)
      console.log('Short description length:', courseData.short_description?.length || 0)
      
      const createStartTime = Date.now()
      const created = await createCourse(courseData)
      const createDuration = Date.now() - createStartTime
      
      console.log(`✅ createCourse completed in ${createDuration}ms`)
      
      // Refresh programs list (don't wait for it - non-blocking)
      get().fetchPrograms({ limit: 1000 }, true).catch(err => {
        console.warn('Error refreshing programs list (non-critical):', err)
      })
      
      set({ loading: false })
      return created
    } catch (error) {
      console.error('Error creating program:', error)
      set({ error: error.message, loading: false })
      throw error
    }
  },

  updateProgram: async (id, updates) => {
    try {
      set({ loading: true, error: null })
      // Prepare update data (same structure as create)
      const updateData = {
        title: updates.title || updates.name,
        course_code: updates.course_code || null,
        short_description: updates.short_description || '',
        description: updates.description || updates.short_description || '',
        category: updates.category || 'General',
        subcategory: updates.subcategory || null,
        tags: Array.isArray(updates.tags) ? updates.tags : [],
        level: updates.level || 'mixed',
        duration_weeks: updates.duration_weeks || 0,
        duration_hours: updates.duration_hours || 0,
        duration_full_time: updates.duration_full_time || false,
        credits: updates.credits || updates.seats || 0,
        prerequisites: Array.isArray(updates.prerequisites) ? updates.prerequisites : [],
        provider_name: updates.provider_name || '',
        provider_type: updates.provider_type || 'other',
        provider_website: updates.provider_website || null,
        provider_accreditation: Array.isArray(updates.provider_accreditation) ? updates.provider_accreditation : [],
        municipality: updates.municipality || null,
        county: updates.county || null,
        region: updates.region || null,
        address: updates.address || null,
        coordinates_lat: updates.coordinates_lat || null,
        coordinates_lng: updates.coordinates_lng || null,
        online: updates.online || false,
        hybrid: updates.hybrid || false,
        career_paths: Array.isArray(updates.career_paths) ? updates.career_paths : [],
        skills: Array.isArray(updates.skills) ? updates.skills : [],
        tuition: updates.tuition || updates.fee || 0,
        currency: updates.currency || 'SEK',
        free: updates.free || false,
        scholarship: updates.scholarship || false,
        start_date: updates.start_date || null,
        end_date: updates.end_date || null,
        application_deadline: updates.application_deadline || null,
        flexible: updates.flexible || false,
        difficulty_score: updates.difficulty_score || 5,
        status: updates.status || 'active',
        requirements_text: updates.requirements_text || null,
        full_requirements_link: updates.full_requirements_link || null,
        course_structure_details: updates.course_structure_details || null,
        contact_email: updates.contact_email || null,
        contact_phone: updates.contact_phone || null,
        contact_website: updates.contact_website || null,
        contact_address: updates.contact_address || null,
        pace_percentage: updates.pace_percentage || 100,
        distance_learning: updates.distance_learning || false,
        time_of_day: updates.time_of_day || 'day',
        student_aid_available: updates.student_aid_available || false,
        // New fields
        about_course_benefits: Array.isArray(updates.about_course_benefits) ? updates.about_course_benefits : [],
        learning_outcomes: Array.isArray(updates.learning_outcomes) ? updates.learning_outcomes : [],
        job_opportunities_description: updates.job_opportunities_description || null,
        job_opportunities_callout: updates.job_opportunities_callout || null,
        job_roles: Array.isArray(updates.job_roles) ? updates.job_roles : [],
        financing_free: updates.financing_free || false,
        financing_student_aid: updates.financing_student_aid || false,
        financing_transitional_support: updates.financing_transitional_support || false,
      }

      await updateCourse(id, updateData)
      
      // Refresh programs list
      await get().fetchPrograms({ limit: 1000 }, true)
      
      set({ loading: false })
    } catch (error) {
      console.error('Error updating program:', error)
      set({ error: error.message, loading: false })
      throw error
    }
  },

  deleteProgram: async (id) => {
    try {
      set({ loading: true, error: null })
      await deleteCourse(id)
      
      // Refresh programs list
      await get().fetchPrograms({ limit: 1000 }, true)
      
      set({ loading: false })
    } catch (error) {
      console.error('Error deleting program:', error)
      set({ error: error.message, loading: false })
      throw error
    }
  },

  deletePrograms: async (ids) => {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new Error('No program IDs provided')
      }

      set({ loading: true, error: null })
      await deleteCourses(ids)
      
      // Refresh programs list
      await get().fetchPrograms({ limit: 1000 }, true)
      
      set({ loading: false })
    } catch (error) {
      console.error('Error deleting programs:', error)
      set({ error: error.message, loading: false })
      throw error
    }
  },
}))


