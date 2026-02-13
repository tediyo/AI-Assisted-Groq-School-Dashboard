import { getCachedSchoolId } from '../utils/userCache'
import { useAuthStore } from '../store/auth'
import { restGet, restPost, restPatch, restDelete, restGetWithRelations } from '../utils/restApi'

// Helper to get current user's school_id
async function getUserSchoolId() {
  const authStore = useAuthStore.getState()
  if (authStore.schoolId) {
    return authStore.schoolId
  }
  return await getCachedSchoolId()
}

/**
 * Get all scholarships for a program
 */
export async function getScholarships(courseId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return []

    try {
      const result = await restGet('scholarships', {
        eq: { course_id: courseId, school_id: schoolId },
        order: 'created_at.desc'
      }, { timeout: 10000 })

      return result.data || []
    } catch (error) {
      // Silently handle missing table
      if (error.message?.includes('does not exist')) {
        return []
      }
      throw error
    }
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

    try {
      const data = await restPost('scholarships', {
        ...scholarshipData,
        course_id: courseId,
        school_id: schoolId,
      }, { timeout: 15000 })

      return data
    } catch (error) {
      // Check if table doesn't exist
      if (error.message?.includes('does not exist')) {
        throw new Error(
          'Scholarships table does not exist. Please run: docs/supabase_scholarships_schema.sql in Supabase SQL editor.'
        )
      }
      throw error
    }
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

    await restPatch('scholarships', {
      eq: { id: scholarshipId, school_id: schoolId }
    }, updates, { timeout: 15000 })

    // Fetch updated scholarship
    const result = await restGet('scholarships', {
      eq: { id: scholarshipId, school_id: schoolId }
    }, { timeout: 10000 })

    const data = Array.isArray(result.data) ? result.data[0] : result.data
    if (!data) {
      throw new Error('Failed to fetch updated scholarship')
    }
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

    await restDelete('scholarships', {
      eq: { id: scholarshipId, school_id: schoolId }
    }, { timeout: 15000 })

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

    try {
      // Fetch scholarship applications with application relations
      const result = await restGetWithRelations(
        'scholarship_applications',
        {
          eq: { scholarship_id: scholarshipId, school_id: schoolId },
          order: 'created_at.desc'
        },
        [{
          table: 'applications',
          foreignKey: 'id',
          localKey: 'application_id',
          select: 'id,student_name,student_email,status',
          single: true
        }],
        { timeout: 15000 }
      )

      return result.data || []
    } catch (error) {
      if (error.message?.includes('does not exist')) {
        return []
      }
      throw error
    }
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

