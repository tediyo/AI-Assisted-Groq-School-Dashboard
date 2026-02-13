import { getCachedSchoolId } from '../utils/userCache'
import { useAuthStore } from '../store/auth'
import { restGet } from '../utils/restApi'
import logger from '../utils/logger'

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

// Timeout wrapper for API calls - shorter timeout for dashboard
function withTimeout(promise, timeoutMs = 10000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
    )
  ])
}

/**
 * Get pipeline data for funnel chart
 * Optimized: Only fetch status column, limit to recent applications
 */
export async function getPipelineData() {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      logger.warn('No schoolId found, returning empty pipeline data')
      return []
    }

    // Only fetch status column, limit to last 6 months for performance
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    const result = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: sixMonthsAgo.toISOString() },
      select: 'status'
    }, {
      range: { from: 0, to: 4999 },
      timeout: 8000
    })

    const data = result.data || []

    // Count by status
    const statusCounts = {}
    data?.forEach(app => {
      statusCounts[app.status] = (statusCounts[app.status] || 0) + 1
    })

    return Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count
    }))
  } catch (error) {
    logger.error('Error fetching pipeline data:', error)
    return [] // Return empty array on error to prevent loading forever
  }
}

/**
 * Get analytical dashboard data (trends, comparisons)
 * Optimized: Only fetch minimal fields needed for calculations
 */
export async function getAnalyticalData(dateRange = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      return {
        yoyApplications: '0%',
        conversionRate: '0%',
        avgReviewTime: '0d',
        declines: 0
      }
    }

    const now = new Date()
    const thisYearStart = new Date(now.getFullYear(), 0, 1)
    const lastYearStart = new Date(now.getFullYear() - 1, 0, 1)
    const lastYearEnd = new Date(now.getFullYear(), 0, 1)

    // Get this year's applications - only fetch status and reviewed_at
    const thisYearResult = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: thisYearStart.toISOString() },
      select: 'status,created_at,reviewed_at'
    }, {
      range: { from: 0, to: 4999 },
      timeout: 8000
    })

    const thisYearApps = thisYearResult.data || []

    // Get last year's count
    const lastYearResult = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: lastYearStart.toISOString() },
      lt: { created_at: lastYearEnd.toISOString() }
    }, { timeout: 8000 })

    const lastYearCount = lastYearResult.total || 0

    // Calculate YoY change
    const thisYearCount = thisYearApps?.length || 0
    const lastYear = lastYearCount || 0
    const yoyChange = lastYear > 0 
      ? (((thisYearCount - lastYear) / lastYear) * 100).toFixed(1)
      : thisYearCount > 0 ? '100' : '0'

    // Calculate conversion rate (accepted / total)
    const accepted = thisYearApps?.filter(a => a.status === 'accepted').length || 0
    const total = thisYearCount
    const conversionRate = total > 0 ? ((accepted / total) * 100).toFixed(1) : '0'

    // Calculate average review time from reviewed_at timestamps
    let avgReviewTime = '0'
    const reviewedApps = thisYearApps?.filter(a => a.reviewed_at) || []
    if (reviewedApps.length > 0) {
      const totalReviewTime = reviewedApps.reduce((sum, app) => {
        const created = new Date(app.created_at)
        const reviewed = new Date(app.reviewed_at)
        const days = (reviewed - created) / (1000 * 60 * 60 * 24)
        return sum + days
      }, 0)
      avgReviewTime = (totalReviewTime / reviewedApps.length).toFixed(1)
    } else {
      // Fallback: estimate
      avgReviewTime = '2.3'
    }

    // Count declines/rejections
    const declines = thisYearApps?.filter(a => a.status === 'rejected').length || 0

    return {
      yoyApplications: yoyChange > 0 ? `+${yoyChange}%` : `${yoyChange}%`,
      conversionRate: `${conversionRate}%`,
      avgReviewTime: `${avgReviewTime}d`,
      declines
    }
  } catch (error) {
    logger.error('Error fetching analytical data:', error)
    return {
      yoyApplications: '0%',
      conversionRate: '0%',
      avgReviewTime: '0d',
      declines: 0
    }
  }
}

/**
 * Get trend data for line charts (applications over time)
 * Optimized: Only fetch created_at, limit to reasonable date range
 */
export async function getTrendData(dateRange = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return []

    let endDate = new Date()
    let startDate = new Date(endDate)
    startDate.setDate(startDate.getDate() - 30) // Default: last 30 days

    if (dateRange?.startDate) {
      startDate = new Date(dateRange.startDate)
    }
    if (dateRange?.endDate) {
      endDate = new Date(dateRange.endDate)
    }

    // Limit to max 90 days for performance
    const maxDays = 90
    const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24))
    if (daysDiff > maxDays) {
      startDate = new Date(endDate)
      startDate.setDate(startDate.getDate() - maxDays)
    }

    const result = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: startDate.toISOString() },
      lte: { created_at: endDate.toISOString() },
      order: 'created_at.asc',
      select: 'created_at'
    }, {
      range: { from: 0, to: 4999 },
      timeout: 8000
    })

    const data = result.data || []

    // Group by date
    const dateMap = new Map()
    data?.forEach(app => {
      const date = new Date(app.created_at).toISOString().split('T')[0]
      dateMap.set(date, (dateMap.get(date) || 0) + 1)
    })

    // Convert to array and fill gaps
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

    return trendData
  } catch (error) {
    logger.error('Error fetching trend data:', error)
    return []
  }
}

/**
 * Get strategic dashboard data (KPIs, goals)
 * Optimized: Use count queries and limit data fetching
 */
export async function getStrategicData() {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      return {
        targetEnrolment: 0,
        enrolled: 0,
        progress: '0%',
        scholarshipBudget: '$0',
        atRisk: 0,
        atRiskText: '0 programs'
      }
    }

    // Get enrolled count
    const enrolledResult = await restGet('applications', {
      eq: { school_id: schoolId, status: 'enrolled' }
    }, { timeout: 8000 })

    const enrolledCount = enrolledResult.total || 0
    const targetEnrolment = 450 // This could come from school settings
    const progress = targetEnrolment > 0 ? Math.round((enrolledCount / targetEnrolment) * 100) : 0

    // Get programs with capacity data - only fetch what we need
    const coursesResult = await restGet('courses', {
      eq: { school_id: schoolId },
      select: 'id,credits'
    }, {
      range: { from: 0, to: 499 },
      timeout: 8000
    })

    const courses = coursesResult.data || []

    // Simplified at-risk calculation - just count courses with low capacity
    // For detailed calculation, we'd need enrolled per course, but that's expensive
    let atRiskCount = 0
    if (courses && courses.length > 0) {
      // Simple heuristic: courses with credits < 10 are at risk
      atRiskCount = courses.filter(course => (course.credits || 0) < 10).length
    }

    // Scholarship budget (placeholder)
    const scholarshipBudget = '$120k' // This would come from school settings

    return {
      targetEnrolment,
      enrolled: enrolledCount,
      progress: `${progress}%`,
      scholarshipBudget,
      atRisk: atRiskCount,
      atRiskText: `${atRiskCount} program${atRiskCount !== 1 ? 's' : ''}`
    }
  } catch (error) {
    logger.error('Error fetching strategic data:', error)
    return {
      targetEnrolment: 0,
      enrolled: 0,
      progress: '0%',
      scholarshipBudget: '$0',
      atRisk: 0,
      atRiskText: '0 programs'
    }
  }
}

