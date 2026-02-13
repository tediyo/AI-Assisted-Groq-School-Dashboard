import { supabase } from '../lib/supabase' // Keep for auth.getSession() only
import { getCachedSchoolId } from '../utils/userCache'
import { useAuthStore } from '../store/auth'
import { restGet, restPost, restPatch, restDelete } from '../utils/restApi'
import logger from '../utils/logger'

// Detect Chrome browser
const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor)

// Helper to get current user's school_id - tries auth store first (fast), then cache
async function getUserSchoolId() {
  // Try auth store first (most reliable and fast - already loaded)
  const authStore = useAuthStore.getState()
  if (authStore.schoolId) {
    return authStore.schoolId
  }
  // Fallback to cache
  return await getCachedSchoolId()
}

// Diagnostic function to test database connection and minimal insert
async function testMinimalInsert(schoolId) {
  try {
    logger.log('Testing minimal insert...')
    const testData = {
      title: 'Test Course',
      short_description: 'Test',
      description: 'Test',
      category: 'Technology',
      provider_name: 'Test Provider',
      provider_type: 'university',
      municipality: 'Test',
      region: 'Test',
      school_id: schoolId,
    }
    
    // Add timeout to minimal insert test (10 seconds)
    const testTimeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Minimal insert test timeout')), 10000)
    })
    
    const insertPromise = supabase
      .from('courses')
      .insert([testData])
      .select()
      .single()
    
    const result = await Promise.race([insertPromise, testTimeout])
    
    if (result.error) {
      console.error('Minimal insert test failed:', result.error)
      return { success: false, error: result.error }
    }
    
    logger.log('Minimal insert test succeeded:', result.data.id)
    // Clean up test data
    await restDelete('courses', { eq: { id: result.data.id } }, { timeout: 10000 })
    return { success: true }
  } catch (error) {
    console.error('Minimal insert test error:', error)
    if (error.message === 'Minimal insert test timeout') {
      return { 
        success: false, 
        error: { 
          message: 'Minimal insert test timed out - this confirms ALL inserts are hanging, not just UTF-8 text. This suggests:\n- RLS INSERT policy is blocking/hanging\n- Database trigger on INSERT is hanging\n- Network/connectivity issue\n\nPlease run docs/diagnose_insert_hanging.sql in Supabase SQL Editor to diagnose.' 
        } 
      }
    }
    return { success: false, error }
  }
}

export async function createCourse(course) {
  try {
    // Get school_id from auth store (fast, already loaded)
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    // Prepare the course data
    const courseData = { ...course, school_id: schoolId }
    
    // Remove any undefined values
    Object.keys(courseData).forEach(key => {
      if (courseData[key] === undefined) {
        delete courseData[key]
      }
    })
    
    // Prefer REST API (faster, avoids client latency)
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    const authStore = useAuthStore.getState()
    const session = authStore.session

    const restHeaders = {
        'Content-Type': 'application/json; charset=utf-8',
        'apikey': supabaseAnonKey,
      'Prefer': 'return=representation'
      }
      
      if (session?.access_token) {
      restHeaders['Authorization'] = `Bearer ${session.access_token}`
    }

    const restApiUrl = `${supabaseUrl}/rest/v1/courses`
    const body = JSON.stringify([courseData])

    const restController = new AbortController()
    const REST_TIMEOUT_MS = 8000 // 8 seconds
    const restTimeout = setTimeout(() => restController.abort(), REST_TIMEOUT_MS)

    try {
      const fetchResponse = await fetch(restApiUrl, {
        method: 'POST',
        headers: restHeaders,
        body,
        signal: restController.signal
      })

      clearTimeout(restTimeout)
      
      if (!fetchResponse.ok) {
        const errorText = await fetchResponse.text()
        throw new Error(`REST API error: ${fetchResponse.status} ${errorText}`)
      }
      
      const data = await fetchResponse.json()
      if (Array.isArray(data) && data.length > 0) {
        return data[0]
            }
      return data
    } catch (restError) {
      clearTimeout(restTimeout)

      // If REST API timed out, fall back to Supabase client immediately (shorter timeout)
      if (restError.name === 'AbortError' || restError.message === 'Request timeout') {
        logger.warn('REST API timed out, falling back to Supabase client...')

        const CLIENT_TIMEOUT_MS = 8000
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Request timeout')), CLIENT_TIMEOUT_MS)
        })

        const insertPromise = supabase
          .from('courses')
          .insert([courseData])
          .select()
          .single()

        const result = await Promise.race([insertPromise, timeoutPromise])

        if (result.error) {
          if (result.error.message && result.error.message.includes('school_id does not exist')) {
            throw new Error(
              'Database schema missing school_id column. Please run the migration script: docs/add_school_id_to_courses.sql in your Supabase SQL editor.'
            )
    }
    
          if (result.error.code === '42501' || result.error.message?.includes('row-level security') || result.error.message?.includes('permission denied')) {
            throw new Error(`RLS Policy Error: ${result.error.message}`)
          }

          if (result.error.code === '23505') {
            throw new Error('A course with this information already exists.')
          }

          throw result.error
        }

        return result.data
      }

      // For other errors (auth, RLS, etc.), rethrow with context
      if (restError.message && restError.message.includes('school_id does not exist')) {
        throw new Error(
          'Database schema missing school_id column. Please run the migration script: docs/add_school_id_to_courses.sql in your Supabase SQL editor.'
        )
      }
      
      if (restError.code === '42501' || restError.message?.includes('row-level security') || restError.message?.includes('permission denied')) {
        throw new Error(`RLS Policy Error: ${restError.message}`)
      }
      
      if (restError.code === '23505') {
        throw new Error('A course with this information already exists.')
      }
      
      throw restError
    }
  } catch (error) {
    console.error('Error creating course:', error)
    
    // If it's a timeout error, provide a more helpful message
    if (error.message === 'Request timeout') {
      throw new Error('Request took too long. This might be due to:\n- Database constraints or triggers\n- RLS policy evaluation issues\n- Network connectivity problems\n\nPlease check your database logs or try again.')
    }
    
    throw error
  }
}

export async function listCourses(options = {}) {
  try {
    const schoolId = await getUserSchoolId()
    
    if (!schoolId) {
      // If user has no school, return empty array
      // They need to create a school first
      return { data: [], total: 0, page: 1, limit: options.limit || 50 }
    }

    const page = options.page || 1
    const limit = options.limit || 50
    const from = (page - 1) * limit
    const to = from + limit - 1

    // Use REST API instead of Supabase client (Supabase client hangs in Chrome)
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    
    // Try to get session (with timeout - we know this can be slow)
    let session = null
    try {
      const sessionTimeout = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Session timeout')), 3000)
      })
      const sessionResult = await Promise.race([supabase.auth.getSession(), sessionTimeout])
      session = sessionResult.data?.session
    } catch (sessionErr) {
      // Continue without session - RLS is disabled anyway
      logger.log('ListCourses: No session, proceeding without auth token')
    }
    
    // Use REST API to fetch courses with pagination
    const queryUrl = `${supabaseUrl}/rest/v1/courses?school_id=eq.${schoolId}&order=created_at.desc&select=*`
    
    const headers = {
      'apikey': supabaseAnonKey,
      'Prefer': 'return=representation',
      'Range': `${from}-${to}` // Pagination range
    }
    
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`
    }
    
    const fetchTimeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Fetch timeout')), 10000)
    })
    
    const fetchPromise = fetch(queryUrl, {
      method: 'GET',
      headers: headers
    })
    
    const response = await Promise.race([fetchPromise, fetchTimeout])
    
    if (!response.ok) {
      const errorText = await response.text()
      // Check if the error is about missing school_id column
      if (errorText.includes('school_id does not exist')) {
        throw new Error(
          'Database schema missing school_id column. Please run the migration script: docs/add_school_id_to_courses.sql in your Supabase SQL editor.'
        )
      }
      throw new Error(`REST API error: ${response.status} ${errorText}`)
    }
    
    const data = await response.json()
    // Get total count from Content-Range header
    const contentRange = response.headers.get('content-range')
    const total = contentRange ? parseInt(contentRange.split('/')[1]) : data?.length || 0
    
    return { 
      data: data || [], 
      total, 
      page, 
      limit,
      totalPages: Math.ceil(total / limit)
    }
  } catch (error) {
    if (error.message === 'Fetch timeout' || error.message === 'Session timeout') {
      logger.error('Error listing courses: Request timed out')
      // Return empty result instead of throwing - prevents page from hanging
      return { data: [], total: 0, page: 1, limit: options.limit || 50, totalPages: 0 }
    }
    logger.error('Error listing courses:', error)
    throw error
  }
}

export async function updateCourse(id, updates) {
  try {
    const schoolId = await getUserSchoolId()
    
    // First check if course exists and we have permission
    const checkResult = await restGet('courses', {
      eq: { id }
    }, { timeout: 10000 })

    const existing = Array.isArray(checkResult.data) ? checkResult.data[0] : checkResult.data
    if (!existing) {
      throw new Error('Course not found or you do not have permission to update it')
    }
    
    // Check permission: can update if course has no school_id OR if it's from user's school
    if (existing.school_id && existing.school_id !== schoolId) {
      throw new Error('You do not have permission to update this course')
    }

    // Update using REST API
    await restPatch('courses', { eq: { id } }, updates, { timeout: 15000 })

    // Fetch updated course
    const result = await restGet('courses', {
      eq: { id }
    }, { timeout: 10000 })

    const data = Array.isArray(result.data) ? result.data[0] : result.data
    if (!data) {
      throw new Error('Failed to fetch updated course')
    }
    return data
  } catch (error) {
    console.error('Error updating course:', error)
    throw error
  }
}

export async function deleteCourse(id) {
  try {
    const schoolId = await getUserSchoolId()
    
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    // First check if course exists and we have permission
    const { data: existing, error: checkError } = await supabase
      .from('courses')
      .select('id, school_id')
      .eq('id', id)
      .single()

    if (checkError || !existing) {
      throw new Error('Course not found or you do not have permission to delete it')
    }
    
    // Check permission: can delete if course has no school_id OR if it's from user's school
    if (existing.school_id && existing.school_id !== schoolId) {
      throw new Error('You do not have permission to delete this course')
    }

    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', id)

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error('Error deleting course:', error)
    throw error
  }
}

export async function deleteCourses(ids) {
  try {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error('No course IDs provided')
    }

    const schoolId = await getUserSchoolId()
    
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    // First check if all courses exist and we have permission
    const checkResult = await restGet('courses', {
      in: { id: ids }
    }, { timeout: 10000 })

    const existing = checkResult.data || []
    if (existing.length === 0) {
      throw new Error('No courses found to delete')
    }

    // Check permission: can delete if course has no school_id OR if it's from user's school
    const unauthorized = existing.filter(c => c.school_id && c.school_id !== schoolId)
    if (unauthorized.length > 0) {
      throw new Error(`You do not have permission to delete ${unauthorized.length} course(s)`)
    }

    // Delete all courses using REST API
    await restDelete('courses', { in: { id: ids } }, { timeout: 15000 })
    return { success: true, deleted: ids.length }
  } catch (error) {
    console.error('Error deleting courses:', error)
    throw error
  }
}



