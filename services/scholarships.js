import { supabase } from '@/lib/supabase'
import { getCachedSchoolId } from '@/utils/userCache'

// Helper to get current user's school_id
async function getUserSchoolId() {
  // Use cache (service functions can't use React hooks/context)
  return await getCachedSchoolId()
}

/**
 * Get all scholarships for a program
 */
export async function getScholarships(courseId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return []

    const { data, error } = await supabase
      .from('scholarships')
      .select('*')
      .eq('course_id', courseId)
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false })

    if (error) {
      // Silently handle missing table
      if (error.message?.includes('does not exist') || error.code === '42P01') {
        return []
      }
      throw error
    }

    return data || []
  } catch (error) {
    console.error('Error fetching scholarships:', error)
    return []
  }
}

/**
 * Create a new scholarship
 */
export async function createScholarship(courseId, scholarshipData) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    const { data, error } = await supabase
      .from('scholarships')
      .insert([{
        ...scholarshipData,
        course_id: courseId,
        school_id: schoolId,
      }])
      .select()
      .single()

    if (error) {
      // Check if table doesn't exist
      if (error.message?.includes('does not exist') || error.code === '42P01') {
        throw new Error(
          'Scholarships table does not exist. Please run: docs/supabase_scholarships_schema.sql in Supabase SQL editor.'
        )
      }
      throw error
    }

    return data
  } catch (error) {
    console.error('Error creating scholarship:', error)
    throw error
  }
}

/**
 * Update a scholarship
 */
export async function updateScholarship(scholarshipId, updates) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    const { data, error } = await supabase
      .from('scholarships')
      .update(updates)
      .eq('id', scholarshipId)
      .eq('school_id', schoolId)
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error updating scholarship:', error)
    throw error
  }
}

/**
 * Delete a scholarship
 */
export async function deleteScholarship(scholarshipId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    const { error } = await supabase
      .from('scholarships')
      .delete()
      .eq('id', scholarshipId)
      .eq('school_id', schoolId)

    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting scholarship:', error)
    throw error
  }
}

/**
 * Get scholarship applications for a scholarship
 */
export async function getScholarshipApplications(scholarshipId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return []

    const { data, error } = await supabase
      .from('scholarship_applications')
      .select(`
        *,
        applications (
          id,
          student_name,
          student_email,
          status
        )
      `)
      .eq('scholarship_id', scholarshipId)
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false })

    if (error) {
      if (error.message?.includes('does not exist') || error.code === '42P01') {
        return []
      }
      throw error
    }

    return data || []
  } catch (error) {
    console.error('Error fetching scholarship applications:', error)
    return []
  }
}

/**
 * Get scholarship statistics for a program
 */
export async function getScholarshipStatistics(courseId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      return {
        totalScholarships: 0,
        totalBudget: 0,
        awardedCount: 0,
        availableCount: 0,
      }
    }

    const scholarships = await getScholarships(courseId)

    const totalScholarships = scholarships.length
    const totalBudget = scholarships.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
    const awardedCount = scholarships.reduce((sum, s) => sum + (s.awarded_count || 0), 0)
    const availableCount = scholarships.reduce((sum, s) => {
      const total = s.total_available || 0
      const awarded = s.awarded_count || 0
      return sum + Math.max(0, total - awarded)
    }, 0)

    return {
      totalScholarships,
      totalBudget,
      awardedCount,
      availableCount,
    }
  } catch (error) {
    console.error('Error fetching scholarship statistics:', error)
    return {
      totalScholarships: 0,
      totalBudget: 0,
      awardedCount: 0,
      availableCount: 0,
    }
  }
}

