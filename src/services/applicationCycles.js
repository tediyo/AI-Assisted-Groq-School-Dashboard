import { supabase } from '../lib/supabase'
import { getCachedSchoolId } from '../utils/userCache'
import { useAuthStore } from '../store/auth'

// Helper to get current user's school_id
async function getUserSchoolId() {
  const authStore = useAuthStore.getState()
  if (authStore.schoolId) {
    return authStore.schoolId
  }
  return await getCachedSchoolId()
}

/**
 * Get all application cycles for a program
 */
export async function getApplicationCycles(courseId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) return []

    const { data, error } = await supabase
      .from('application_cycles')
      .select('*')
      .eq('course_id', courseId)
      .eq('school_id', schoolId)
      .order('application_deadline', { ascending: true })

    if (error) {
      // Silently handle missing table
      if (error.message?.includes('does not exist') || error.code === '42P01') {
        return []
      }
      throw error
    }

    return data || []
  } catch (error) {
    console.error('Error fetching application cycles:', error)
    return []
  }
}

/**
 * Create a new application cycle
 */
export async function createApplicationCycle(courseId, cycleData) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    const { data, error } = await supabase
      .from('application_cycles')
      .insert([{
        ...cycleData,
        course_id: courseId,
        school_id: schoolId,
      }])
      .select()
      .single()

    if (error) {
      // Check if table doesn't exist
      if (error.message?.includes('does not exist') || error.code === '42P01') {
        throw new Error(
          'Application cycles table does not exist. Please run: docs/supabase_application_cycles_schema.sql in Supabase SQL editor.'
        )
      }
      throw error
    }

    return data
  } catch (error) {
    console.error('Error creating application cycle:', error)
    throw error
  }
}

/**
 * Update an application cycle
 */
export async function updateApplicationCycle(cycleId, updates) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    const { data, error } = await supabase
      .from('application_cycles')
      .update(updates)
      .eq('id', cycleId)
      .eq('school_id', schoolId)
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error updating application cycle:', error)
    throw error
  }
}

/**
 * Delete an application cycle
 */
export async function deleteApplicationCycle(cycleId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      throw new Error('User must be associated with a school')
    }

    const { error } = await supabase
      .from('application_cycles')
      .delete()
      .eq('id', cycleId)
      .eq('school_id', schoolId)

    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting application cycle:', error)
    throw error
  }
}

/**
 * Get cycle capacity (enrolled and reserved seats for a cycle)
 */
export async function getCycleCapacity(cycleId) {
  try {
    const schoolId = await getUserSchoolId()
    if (!schoolId) {
      return {
        enrolled: 0,
        reserved: 0,
        available: 0,
      }
    }

    // Get cycle details
    const { data: cycle, error: cycleError } = await supabase
      .from('application_cycles')
      .select('total_seats, reserved_seats')
      .eq('id', cycleId)
      .eq('school_id', schoolId)
      .single()

    if (cycleError) throw cycleError

    const totalSeats = cycle.total_seats || 0
    const reserved = cycle.reserved_seats || 0

    // Count enrolled applications for this cycle
    // Note: This requires cycle_id column in applications table
    // For now, we'll use a workaround if cycle_id doesn't exist
    const { data: enrolledApps, error: enrolledError } = await supabase
      .from('applications')
      .select('id')
      .eq('school_id', schoolId)
      .eq('status', 'enrolled')
      // If cycle_id column exists, filter by it
      // .eq('cycle_id', cycleId)

    // For now, return based on cycle's own data
    // In a full implementation, you'd link applications to cycles
    const enrolled = 0 // Would be calculated from applications with cycle_id
    const available = Math.max(0, totalSeats - enrolled - reserved)

    return {
      totalSeats,
      enrolled,
      reserved,
      available,
    }
  } catch (error) {
    console.error('Error fetching cycle capacity:', error)
    return {
      enrolled: 0,
      reserved: 0,
      available: 0,
    }
  }
}

