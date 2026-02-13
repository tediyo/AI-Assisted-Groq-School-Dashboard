import { getCachedSchoolId } from '../utils/userCache'
import { useAuthStore } from '../store/auth'
import { restGet } from '../utils/restApi'

// Helper to get current user's school_id
async function getUserSchoolId() {
  const authStore = useAuthStore.getState()
  if (authStore.schoolId) {
    return authStore.schoolId
  }
  return await getCachedSchoolId()
}

/**
 * Get program capacity and enrollment data
 */
export async function getProgramCapacity(programId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      return {
        totalSeats: 0,
        enrolled: 0,
        reserved: 0,
        available: 0,
        utilization: 0,
      }
    }

    // Get program details
    const programResult = await restGet('courses', {
      eq: { id: programId, school_id: schoolId },
      select: 'id,title,credits,scholarship'
    }, { timeout: 10000 })

    const program = Array.isArray(programResult.data) ? programResult.data[0] : programResult.data
    if (!program) {
      throw new Error('Program not found')
    }

    const totalSeats = Number(program.credits) || 0

    // Get enrolled applications
    const enrolledResult = await restGet('applications', {
      eq: { school_id: schoolId, course_id: programId, status: 'enrolled' },
      select: 'id'
    }, { timeout: 10000 })

    const enrolled = enrolledResult.data?.length || enrolledResult.total || 0

    // Get accepted applications (reserved seats)
    const acceptedResult = await restGet('applications', {
      eq: { school_id: schoolId, course_id: programId, status: 'accepted' },
      select: 'id'
    }, { timeout: 10000 })

    const reserved = acceptedResult.data?.length || acceptedResult.total || 0
    const available = Math.max(0, totalSeats - enrolled - reserved)
    const utilization = totalSeats > 0 ? (enrolled / totalSeats) * 100 : 0

    return {
      totalSeats,
      enrolled,
      reserved,
      available,
      utilization: Math.round(utilization),
    }
  } catch (error) {
    console.error('Error fetching program capacity:', error)
    return {
      totalSeats: 0,
      enrolled: 0,
      reserved: 0,
      available: 0,
      utilization: 0,
    }
  }
}

/**
 * Get program statistics (conversion metrics, demographics, marketing)
 */
export async function getProgramStatistics(programId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      return {
        totalApplications: 0,
        conversionRate: 0,
        byStatus: {},
        byMarketingSource: {},
        demographics: {},
      }
    }

    // Get all applications for this program
    const result = await restGet('applications', {
      eq: { school_id: schoolId, course_id: programId },
      select: 'id,status,marketing_source,additional_info,created_at'
    }, { timeout: 15000 })

    const applications = result.data || []
    const totalApplications = applications.length || result.total || 0

    // Calculate conversion rate (accepted / total)
    const accepted = applications?.filter(a => a.status === 'accepted').length || 0
    const conversionRate = totalApplications > 0 ? (accepted / totalApplications) * 100 : 0

    // Group by status
    const byStatus = {}
    applications?.forEach(app => {
      byStatus[app.status] = (byStatus[app.status] || 0) + 1
    })

    // Group by marketing source
    const byMarketingSource = {}
    applications?.forEach(app => {
      const source = app.marketing_source || 
                    app.additional_info?.marketing_source || 
                    'Unknown'
      byMarketingSource[source] = (byMarketingSource[source] || 0) + 1
    })

    // Demographics (if available in additional_info)
    const demographics = {
      ageGroups: {},
      genders: {},
      countries: {},
    }

    applications?.forEach(app => {
      const info = app.additional_info || {}
      if (info.age) {
        const ageGroup = info.age < 25 ? '18-24' : info.age < 35 ? '25-34' : info.age < 45 ? '35-44' : '45+'
        demographics.ageGroups[ageGroup] = (demographics.ageGroups[ageGroup] || 0) + 1
      }
      if (info.gender) {
        demographics.genders[info.gender] = (demographics.genders[info.gender] || 0) + 1
      }
      if (info.country) {
        demographics.countries[info.country] = (demographics.countries[info.country] || 0) + 1
      }
    })

    return {
      totalApplications,
      conversionRate: Math.round(conversionRate * 10) / 10,
      byStatus,
      byMarketingSource,
      demographics,
    }
  } catch (error) {
    console.error('Error fetching program statistics:', error)
    return {
      totalApplications: 0,
      conversionRate: 0,
      byStatus: {},
      byMarketingSource: {},
      demographics: {},
    }
  }
}

/**
 * Get all programs with capacity data
 */
export async function getProgramsWithCapacity() {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return []

    // Add timeout to prevent hanging (Supabase client can hang in Chrome)
    const capacityTimeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Capacity data timeout')), 10000) // 10 second timeout
    })

    // Get all programs
    const programsResult = await restGet('courses', {
      eq: { school_id: schoolId },
      order: 'created_at.desc',
      select: 'id,title,credits,application_deadline,status,scholarship'
    }, { timeout: 10000 })

    const programs = programsResult.data || []

    // Get all enrolled applications grouped by course_id
    const enrolledResult = await restGet('applications', {
      eq: { school_id: schoolId, status: 'enrolled' },
      select: 'course_id'
    }, { timeout: 10000 })

    const enrolledApps = enrolledResult.data || []

    // Count enrolled per program
    const enrolledCounts = {}
    enrolledApps.forEach(app => {
      if (app.course_id) {
        enrolledCounts[app.course_id] = (enrolledCounts[app.course_id] || 0) + 1
      }
    })

    // Get accepted applications (reserved)
    const acceptedResult = await restGet('applications', {
      eq: { school_id: schoolId, status: 'accepted' },
      select: 'course_id'
    }, { timeout: 10000 })

    const acceptedApps = acceptedResult.data || []

    const reservedCounts = {}
    acceptedApps.forEach(app => {
      if (app.course_id) {
        reservedCounts[app.course_id] = (reservedCounts[app.course_id] || 0) + 1
      }
    })

    // Combine data
    return programs.map(program => {
      const totalSeats = Number(program.credits) || 0
      const enrolled = enrolledCounts[program.id] || 0
      const reserved = reservedCounts[program.id] || 0
      const available = Math.max(0, totalSeats - enrolled - reserved)
      const utilization = totalSeats > 0 ? (enrolled / totalSeats) * 100 : 0

      return {
        ...program,
        capacity: {
          totalSeats,
          enrolled,
          reserved,
          available,
          utilization: Math.round(utilization),
        },
      }
    })
  } catch (error) {
    if (error.message?.includes('timeout') || error.message?.includes('Request timeout')) {
      console.warn('Capacity data fetch timed out')
      return [] // Return empty array instead of hanging
    }
    console.error('Error fetching programs with capacity:', error)
    return []
  }
}

