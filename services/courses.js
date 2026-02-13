import { supabase } from '@/lib/supabase'
import { getCachedSchoolId } from '@/utils/userCache'

// Helper to get current user's school_id - uses cache
async function getUserSchoolId() {
  // Use cache (service functions can't use React hooks/context)
  return await getCachedSchoolId()
}

// Diagnostic function to test database connection and minimal insert
async function testMinimalInsert(schoolId) {
  try {
    console.log('Testing minimal insert...')
    const testData = {
      title: 'Test Course',
      short_description: 'Test',
      description: 'Test',
      category: 'Technology',
      provider_name: 'Test Provider',
      provider_type: 'university',
      municipality: 'Test',
      county: 'Test',
      region: 'Test',
      school_id: schoolId,
    }
    
    const { data, error } = await supabase
      .from('courses')
      .insert([testData])
      .select()
      .single()
    
    if (error) {
      console.error('Minimal insert test failed:', error)
      return { success: false, error }
    }
    
    console.log('Minimal insert test succeeded:', data.id)
    // Clean up test data
    await supabase.from('courses').delete().eq('id', data.id)
    return { success: true }
  } catch (error) {
    console.error('Minimal insert test error:', error)
    return { success: false, error }
  }
}

export async function createCourse(course) {
  try {
    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      throw new Error('User not authenticated. Please log in again.')
    }
    console.log('Authenticated user ID:', user.id)

    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    // Verify school_id exists in user_profiles
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('school_id')
      .eq('user_id', user.id)
      .maybeSingle()
    
    if (profileError) {
      console.error('Error checking user profile:', profileError)
    }
    
    if (!profile || profile.school_id !== schoolId) {
      console.warn('School ID mismatch:', {
        fromCache: schoolId,
        fromDB: profile?.school_id,
        userId: user.id
      })
    }

    console.log('Creating course with school_id:', schoolId)
    console.log('User profile school_id:', profile?.school_id)
    // Log a summary of course data (not full object to avoid console spam)
    const courseSummary = {
      title: course.title,
      course_code: course.course_code,
      category: course.category,
      has_benefits: Array.isArray(course.about_course_benefits) && course.about_course_benefits.length > 0,
      has_outcomes: Array.isArray(course.learning_outcomes) && course.learning_outcomes.length > 0,
      has_job_roles: Array.isArray(course.job_roles) && course.job_roles.length > 0,
    }
    console.log('Course data summary:', courseSummary)

    // Create timeout promise (2 minutes to match form timeout)
    // Note: If this times out, RLS is likely still enabled - run docs/CHECK_AND_FIX_TIMEOUT.sql
    const TIMEOUT_MS = 120000 // 2 minutes
    let timeoutId
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error('Request timeout'))
      }, TIMEOUT_MS)
    })

    // Prepare the course data - ensure all fields are properly formatted
    const courseData = { ...course, school_id: schoolId }
    
    // Remove any undefined values that might cause issues
    Object.keys(courseData).forEach(key => {
      if (courseData[key] === undefined) {
        delete courseData[key]
      }
    })
    
    // Verify school_id is a valid UUID
    if (!schoolId || typeof schoolId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(schoolId)) {
      throw new Error(`Invalid school_id format: ${schoolId}`)
    }
    
    console.log('Prepared course data keys:', Object.keys(courseData).length, 'fields')
    console.log('Course school_id (UUID format):', courseData.school_id)

    // Simplified approach - use insert with select (same as working API route)
    const startTime = Date.now()
    console.log('Starting database insert at', new Date().toISOString())
    console.log('Timeout set to:', TIMEOUT_MS, 'ms (', Math.round(TIMEOUT_MS/1000), 'seconds)')
    
    // Simple insert with select - this matches the working API route approach
    const insertPromise = supabase
      .from('courses')
      .insert([courseData])
      .select()
      .single()
    
    let data, error
    try {
      console.log('Waiting for database response...')
      const result = await Promise.race([insertPromise, timeoutPromise])
      if (timeoutId) clearTimeout(timeoutId)
      console.log('Database responded, processing result...')
      data = result.data
      error = result.error
    } catch (raceError) {
      if (timeoutId) clearTimeout(timeoutId)
      if (raceError.message === 'Request timeout') {
        const duration = Date.now() - startTime
        console.error(`INSERT timed out after ${duration}ms (${Math.round(duration/1000)}s)`)
        console.error('This suggests the database INSERT operation itself is hanging.')
        console.error('Possible causes:')
        console.error('1. Database trigger on INSERT is slow/hanging')
        console.error('2. Network connectivity issues')
        console.error('3. Supabase service is experiencing issues')
        console.error('4. Large payload with many fields')
        console.error('\nTo diagnose:')
        console.error('1. Run docs/CHECK_DATABASE_TRIGGERS.sql in Supabase SQL Editor')
        console.error('2. Check Supabase dashboard for errors')
        console.error('3. Try creating a course via API route (which works) to compare')
        throw new Error(`INSERT operation timed out after ${Math.round(duration/1000)}s.\n\nPossible causes:\n- Database trigger on INSERT is hanging (check docs/CHECK_DATABASE_TRIGGERS.sql)\n- Network/connectivity issue\n- Large payload taking too long\n\nSince the API route works, this might be a client-side network issue.`)
      }
      throw raceError
    }
    
    const duration = Date.now() - startTime
    console.log(`Course creation completed in ${duration}ms`)

    if (error) {
      console.error('Supabase error:', error)
      
      // Check if the error is about missing school_id column
      if (error.message && error.message.includes('school_id does not exist')) {
        const helpfulError = new Error(
          'Database schema missing school_id column. Please run the migration script: docs/add_school_id_to_courses.sql in your Supabase SQL editor.'
        )
        helpfulError.originalError = error
        throw helpfulError
      }
      
      // Check for RLS policy errors
      if (error.code === '42501' || error.message?.includes('row-level security') || error.message?.includes('permission denied')) {
        console.error('RLS Policy Error Details:', {
          code: error.code,
          message: error.message,
          school_id_being_inserted: courseData.school_id,
          user_id: user?.id,
          user_school_id_from_profile: profile?.school_id
        })
        throw new Error(`RLS Policy Error: ${error.message}\n\nDebug info:\n- School ID being inserted: ${courseData.school_id}\n- User ID: ${user?.id}\n- User profile school_id: ${profile?.school_id}\n\nPlease verify:\n1. The RLS policy allows INSERT for authenticated users\n2. The school_id matches the user's school_id in user_profiles\n3. The get_user_school_id() function is working correctly`)
      }
      
      // Check for constraint violations
      if (error.code === '23505') {
        throw new Error('A course with this information already exists.')
      }
      
      throw error
    }
    
    console.log('Course created successfully:', data)
    return data
  } catch (error) {
    console.error('Error creating course:', error)
    
    // If it's a timeout error, provide a more helpful message
    if (error.message === 'Request timeout' || error.message.includes('timeout')) {
      throw new Error('Request took too long. This is likely due to RLS (Row Level Security) being enabled.\n\nTo fix:\n1. Open Supabase SQL Editor\n2. Run: ALTER TABLE courses DISABLE ROW LEVEL SECURITY;\n3. Try creating the course again\n\nSee docs/CHECK_AND_FIX_TIMEOUT.sql for a complete fix.')
    }
    
    throw error
  }
}

export async function listCourses() {
  try {
    const schoolId = await getUserSchoolId()
    
    if (!schoolId) {
      // If user has no school, return empty array
      // They need to create a school first
      return []
    }

    // Only fetch courses from user's school
    // Filter by school_id explicitly - don't show legacy courses without school_id
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false })

    if (error) {
      // Check if the error is about missing school_id column
      if (error.message && error.message.includes('school_id does not exist')) {
        const helpfulError = new Error(
          'Database schema missing school_id column. Please run the migration script: docs/add_school_id_to_courses.sql in your Supabase SQL editor.'
        )
        helpfulError.originalError = error
        throw helpfulError
      }
      throw error
    }
    
    return data || []
  } catch (error) {
    console.error('Error listing courses:', error)
    throw error
  }
}

export async function updateCourse(id, updates) {
  try {
    // RLS policies will enforce that we can only update courses from our school or without school_id
    // First check if course exists and we have permission
    const { data: existing, error: checkError } = await supabase
      .from('courses')
      .select('id, school_id')
      .eq('id', id)
      .single()

    if (checkError || !existing) {
      throw new Error('Course not found or you do not have permission to update it')
    }

    const schoolId = await getUserSchoolId()
    
    // Check permission: can update if course has no school_id OR if it's from user's school
    if (existing.school_id && existing.school_id !== schoolId) {
      throw new Error('You do not have permission to update this course')
    }

    const { data, error } = await supabase
      .from('courses')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error updating course:', error)
    throw error
  }
}

export async function deleteCourse(id) {
  try {
    // RLS policies will enforce that we can only delete courses from our school or without school_id
    // First check if course exists and we have permission
    const { data: existing, error: checkError } = await supabase
      .from('courses')
      .select('id, school_id')
      .eq('id', id)
      .single()

    if (checkError || !existing) {
      throw new Error('Course not found or you do not have permission to delete it')
    }

    const schoolId = await getUserSchoolId()
    
    // Check permission: can delete if course has no school_id OR if it's from user's school
    if (existing.school_id && existing.school_id !== schoolId) {
      throw new Error('You do not have permission to delete this course')
    }

    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', id)

    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting course:', error)
    throw error
  }
}


