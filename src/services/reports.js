import { getCachedSchoolId } from '../utils/userCache'
import { useAuthStore } from '../store/auth'
import { restGet, restGetWithRelations } from '../utils/restApi'

// Helper to get current user's school_id
async function getUserSchoolId() {
  const authStore = useAuthStore.getState()
  if (authStore.schoolId) {
    return authStore.schoolId
  }
  return await getCachedSchoolId()
}

// Timeout wrapper for API calls
function withTimeout(promise, timeoutMs = 30000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
    )
  ])
}

/**
 * Get enrollment trends (YoY, QoQ, MoM)
 */
export async function getEnrollmentTrends(dateRange = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { trends: [], yoy: 0, qoq: 0, mom: 0 }

    const now = new Date()
    // Default to last 30 days for faster queries
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const startDate = dateRange.startDate 
      ? new Date(dateRange.startDate) 
      : defaultStart
    const endDate = dateRange.endDate 
      ? new Date(dateRange.endDate) 
      : now

    // Get applications grouped by month - only fetch what we need
    const result = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: startDate.toISOString() },
      lte: { created_at: endDate.toISOString() },
      order: 'created_at.desc',
      select: 'status,created_at,enrolled_at'
    }, {
      range: { from: 0, to: 2999 },
      timeout: 6000
    })

    const applications = result.data || []

    // Group by month - optimized loop
    const monthlyData = {}
    const appCount = applications?.length || 0
    
    for (let i = 0; i < appCount; i++) {
      const app = applications[i]
      if (!app?.created_at) continue
      const date = new Date(app.created_at)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { applications: 0, enrolled: 0 }
      }
      monthlyData[monthKey].applications++
      if (app.status === 'enrolled' || app.enrolled_at) {
        monthlyData[monthKey].enrolled++
      }
    }

    // Convert to array and sort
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

    // Calculate YoY, QoQ, MoM
    const currentMonth = trends[trends.length - 1]
    const lastMonth = trends[trends.length - 2]
    const lastQuarter = trends[trends.length - 4]
    const lastYear = trends[trends.length - 13]

    const mom = lastMonth && currentMonth
      ? (((currentMonth.applications - lastMonth.applications) / lastMonth.applications) * 100).toFixed(1)
      : '0'
    
    const qoq = lastQuarter && currentMonth
      ? (((currentMonth.applications - lastQuarter.applications) / lastQuarter.applications) * 100).toFixed(1)
      : '0'
    
    const yoy = lastYear && currentMonth
      ? (((currentMonth.applications - lastYear.applications) / lastYear.applications) * 100).toFixed(1)
      : '0'

    return { trends, yoy: parseFloat(yoy), qoq: parseFloat(qoq), mom: parseFloat(mom) }
  } catch (error) {
    console.error('Error fetching enrollment trends:', error)
    return { trends: [], yoy: 0, qoq: 0, mom: 0 }
  }
}

/**
 * Get marketing source analysis
 */
export async function getMarketingSourceAnalysis(dateRange = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { sources: [], total: 0, conversionBySource: {} }

    const now = new Date()
    // Default to last 30 days for faster queries
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const startDate = dateRange.startDate 
      ? new Date(dateRange.startDate) 
      : defaultStart
    const endDate = dateRange.endDate 
      ? new Date(dateRange.endDate) 
      : now

    const result = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: startDate.toISOString() },
      lte: { created_at: endDate.toISOString() },
      order: 'created_at.desc',
      select: 'status,marketing_source,additional_info'
    }, {
      range: { from: 0, to: 2999 },
      timeout: 6000
    })

    const applications = result.data || []

    const sourceData = {}
    const appCount = applications?.length || 0
    
    for (let i = 0; i < appCount; i++) {
      const app = applications[i]
      const source = app.marketing_source || 
                    app.additional_info?.marketing_source || 
                    'Unknown'
      if (!sourceData[source]) {
        sourceData[source] = { total: 0, accepted: 0, enrolled: 0 }
      }
      sourceData[source].total++
      if (app.status === 'accepted') sourceData[source].accepted++
      if (app.status === 'enrolled') sourceData[source].enrolled++
    }

    const sources = Object.entries(sourceData).map(([name, data]) => ({
      name,
      total: data.total,
      accepted: data.accepted,
      enrolled: data.enrolled,
      conversionRate: data.total > 0 
        ? ((data.accepted / data.total) * 100).toFixed(1) 
        : '0',
      enrollmentRate: data.total > 0 
        ? ((data.enrolled / data.total) * 100).toFixed(1) 
        : '0'
    })).sort((a, b) => b.total - a.total)

    const total = sources.reduce((sum, s) => sum + s.total, 0)
    const conversionBySource = {}
    sources.forEach(s => {
      conversionBySource[s.name] = parseFloat(s.conversionRate)
    })

    return { sources, total, conversionBySource }
  } catch (error) {
    console.error('Error fetching marketing source analysis:', error)
    return { sources: [], total: 0, conversionBySource: {} }
  }
}

/**
 * Get pipeline efficiency metrics
 */
export async function getPipelineEfficiency(dateRange = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { 
      stages: [], 
      avgTimeByStage: {}, 
      dropoffRates: {},
      totalTime: 0
    }

    const now = new Date()
    // Default to last 30 days for faster queries
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const startDate = dateRange.startDate 
      ? new Date(dateRange.startDate) 
      : defaultStart
    const endDate = dateRange.endDate 
      ? new Date(dateRange.endDate) 
      : now

    const result = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: startDate.toISOString() },
      lte: { created_at: endDate.toISOString() },
      order: 'created_at.desc',
      select: 'status,created_at,reviewed_at,accepted_at,rejected_at,enrolled_at'
    }, {
      range: { from: 0, to: 2999 },
      timeout: 6000
    })

    const applications = result.data || []

    const stages = {
      'pending': 0,
      'under_review': 0,
      'interview_scheduled': 0,
      'accepted': 0,
      'rejected': 0,
      'waitlisted': 0,
      'enrolled': 0
    }

    const stageTimes = {
      'pending_to_review': [],
      'review_to_decision': [],
      'decision_to_enrollment': []
    }

    const appCount = applications?.length || 0
    
    for (let i = 0; i < appCount; i++) {
      const app = applications[i]
      stages[app.status] = (stages[app.status] || 0) + 1

      // Calculate time between stages
      if (app.created_at && app.reviewed_at) {
        const time = (new Date(app.reviewed_at) - new Date(app.created_at)) / (1000 * 60 * 60 * 24) // days
        stageTimes['pending_to_review'].push(time)
      }
      if (app.reviewed_at && (app.accepted_at || app.rejected_at)) {
        const decisionDate = app.accepted_at || app.rejected_at
        const time = (new Date(decisionDate) - new Date(app.reviewed_at)) / (1000 * 60 * 60 * 24)
        stageTimes['review_to_decision'].push(time)
      }
      if (app.accepted_at && app.enrolled_at) {
        const time = (new Date(app.enrolled_at) - new Date(app.accepted_at)) / (1000 * 60 * 60 * 24)
        stageTimes['decision_to_enrollment'].push(time)
      }
    }

    const stagesArray = Object.entries(stages).map(([name, count]) => ({
      name,
      count,
      percentage: appCount > 0 
        ? ((count / appCount) * 100).toFixed(1) 
        : '0'
    }))

    const avgTimeByStage = {
      'pending_to_review': stageTimes['pending_to_review'].length > 0
        ? (stageTimes['pending_to_review'].reduce((a, b) => a + b, 0) / stageTimes['pending_to_review'].length).toFixed(1)
        : '0',
      'review_to_decision': stageTimes['review_to_decision'].length > 0
        ? (stageTimes['review_to_decision'].reduce((a, b) => a + b, 0) / stageTimes['review_to_decision'].length).toFixed(1)
        : '0',
      'decision_to_enrollment': stageTimes['decision_to_enrollment'].length > 0
        ? (stageTimes['decision_to_enrollment'].reduce((a, b) => a + b, 0) / stageTimes['decision_to_enrollment'].length).toFixed(1)
        : '0'
    }

    // Calculate dropoff rates
    const total = appCount
    const dropoffRates = {
      'pending_to_review': total > 0 
        ? (((stages['pending'] || 0) / total) * 100).toFixed(1) 
        : '0',
      'review_to_decision': (stages['under_review'] || 0) + (stages['interview_scheduled'] || 0) > 0
        ? (((stages['rejected'] || 0) / ((stages['under_review'] || 0) + (stages['interview_scheduled'] || 0))) * 100).toFixed(1)
        : '0',
      'decision_to_enrollment': (stages['accepted'] || 0) > 0
        ? ((((stages['accepted'] || 0) - (stages['enrolled'] || 0)) / (stages['accepted'] || 0)) * 100).toFixed(1)
        : '0'
    }

    return {
      stages: stagesArray,
      avgTimeByStage,
      dropoffRates,
      totalTime: Object.values(avgTimeByStage).reduce((sum, time) => sum + parseFloat(time), 0)
    }
  } catch (error) {
    console.error('Error fetching pipeline efficiency:', error)
    return { 
      stages: [], 
      avgTimeByStage: {}, 
      dropoffRates: {},
      totalTime: 0
    }
  }
}

/**
 * Get demographic reports
 */
export async function getDemographicsReport(dateRange = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { 
      ageGroups: {}, 
      genders: {}, 
      countries: {},
      education: {}
    }

    const now = new Date()
    // Default to last 30 days for faster queries
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const startDate = dateRange.startDate 
      ? new Date(dateRange.startDate) 
      : defaultStart
    const endDate = dateRange.endDate 
      ? new Date(dateRange.endDate) 
      : now

    const result = await restGet('applications', {
      eq: { school_id: schoolId },
      gte: { created_at: startDate.toISOString() },
      lte: { created_at: endDate.toISOString() },
      order: 'created_at.desc',
      select: 'additional_info,status'
    }, {
      range: { from: 0, to: 2999 },
      timeout: 6000
    })

    const applications = result.data || []

    const demographics = {
      ageGroups: {},
      genders: {},
      countries: {},
      education: {}
    }

    const total = applications?.length || 0
    
    for (let i = 0; i < total; i++) {
      const app = applications[i]
      const info = app.additional_info || {}
      
      // Age groups
      if (info.age) {
        const ageGroup = info.age < 25 ? '18-24' 
          : info.age < 35 ? '25-34' 
          : info.age < 45 ? '35-44' 
          : '45+'
        demographics.ageGroups[ageGroup] = (demographics.ageGroups[ageGroup] || 0) + 1
      }
      
      // Gender
      if (info.gender) {
        demographics.genders[info.gender] = (demographics.genders[info.gender] || 0) + 1
      }
      
      // Country
      if (info.country) {
        demographics.countries[info.country] = (demographics.countries[info.country] || 0) + 1
      }
      
      // Education level
      if (info.education_level || info.education) {
        const edu = info.education_level || info.education
        demographics.education[edu] = (demographics.education[edu] || 0) + 1
      }
    }

    return demographics
  } catch (error) {
    console.error('Error fetching demographics:', error)
    return { 
      ageGroups: {}, 
      genders: {}, 
      countries: {},
      education: {}
    }
  }
}

/**
 * Get conversion rate analysis
 */
export async function getConversionRateAnalysis(dateRange = {}) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return { 
      overall: 0, 
      byProgram: [], 
      bySource: [],
      byMonth: []
    }

    const now = new Date()
    // Default to last 30 days for faster queries
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const startDate = dateRange.startDate 
      ? new Date(dateRange.startDate) 
      : defaultStart
    const endDate = dateRange.endDate 
      ? new Date(dateRange.endDate) 
      : now

    // Fetch applications with course relations
    const result = await restGetWithRelations(
      'applications',
      {
        eq: { school_id: schoolId },
        gte: { created_at: startDate.toISOString() },
        lte: { created_at: endDate.toISOString() },
        select: 'status,course_id,marketing_source,additional_info,created_at'
      },
      [{
        table: 'courses',
        foreignKey: 'id',
        localKey: 'course_id',
        select: 'title',
        single: true
      }],
      {
        range: { from: 0, to: 2999 },
        timeout: 6000
      }
    )

    const applications = result.data || []

    const total = applications?.length || 0
    const accepted = applications?.filter(a => a.status === 'accepted').length || 0
    const overall = total > 0 ? ((accepted / total) * 100).toFixed(1) : '0'

    // By program
    const programData = {}
    applications?.forEach(app => {
      const programName = app.courses?.title || 'Unknown'
      if (!programData[programName]) {
        programData[programName] = { total: 0, accepted: 0 }
      }
      programData[programName].total++
      if (app.status === 'accepted') programData[programName].accepted++
    })

    const byProgram = Object.entries(programData).map(([name, data]) => ({
      name,
      total: data.total,
      accepted: data.accepted,
      rate: data.total > 0 ? ((data.accepted / data.total) * 100).toFixed(1) : '0'
    })).sort((a, b) => b.rate - a.rate)

    // By source
    const sourceData = {}
    
    for (let i = 0; i < appTotal; i++) {
      const app = applications[i]
      const source = app.marketing_source || 
                    app.additional_info?.marketing_source || 
                    'Unknown'
      if (!sourceData[source]) {
        sourceData[source] = { total: 0, accepted: 0 }
      }
      sourceData[source].total++
      if (app.status === 'accepted') sourceData[source].accepted++
    }

    const bySource = Object.entries(sourceData).map(([name, data]) => ({
      name,
      total: data.total,
      accepted: data.accepted,
      rate: data.total > 0 ? ((data.accepted / data.total) * 100).toFixed(1) : '0'
    })).sort((a, b) => b.rate - a.rate)

    // By month
    const monthlyData = {}
    
    for (let i = 0; i < appTotal; i++) {
      const app = applications[i]
      if (!app.created_at) continue
      const date = new Date(app.created_at)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { total: 0, accepted: 0 }
      }
      monthlyData[monthKey].total++
      if (app.status === 'accepted') monthlyData[monthKey].accepted++
    }

    const byMonth = Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        total: data.total,
        accepted: data.accepted,
        rate: data.total > 0 ? ((data.accepted / data.total) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => a.month.localeCompare(b.month))

    return {
      overall: parseFloat(overall),
      byProgram,
      bySource,
      byMonth
    }
  } catch (error) {
    console.error('Error fetching conversion rate analysis:', error)
    return { 
      overall: 0, 
      byProgram: [], 
      bySource: [],
      byMonth: []
    }
  }
}

