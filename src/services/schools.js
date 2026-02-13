import { supabase } from '../lib/supabase'
import { getCachedUser, getCachedProfile, clearUserCache } from '../utils/userCache'

export async function createSchool(schoolData) {
  try {
    // First try direct insert
    const { data, error } = await supabase
      .from('schools')
      .insert([schoolData])
      .select()
      .single()

    if (error) {
      // If RLS blocks it, try using the database function
      if (error.code === '42501' || error.message?.includes('row-level security')) {
        console.log('RLS blocked direct insert, trying function approach...')
        
        const { data: schoolId, error: functionError } = await supabase.rpc(
          'create_school_for_user',
          {
            school_name: schoolData.name,
            school_slug: schoolData.slug,
            school_email: schoolData.email || null,
            school_phone: schoolData.phone || null,
            school_address: schoolData.address || null
          }
        )

        if (functionError) {
          console.error('Function also failed:', functionError)
          throw functionError
        }

        if (!schoolId) {
          throw new Error('Function returned no school ID')
        }

        console.log('School created via function, ID:', schoolId)

        // Fetch the created school - use maybeSingle() in case it doesn't exist yet
        const { data: fetchedSchool, error: fetchError } = await supabase
          .from('schools')
          .select('*')
          .eq('id', schoolId)
          .maybeSingle()

        if (fetchError) {
          console.error('Error fetching created school:', fetchError)
          throw fetchError
        }

        if (!fetchedSchool) {
          // If we can't fetch it, return the data we tried to create
          return { id: schoolId, ...schoolData }
        }

        return fetchedSchool
      }
      
      throw error
    }
    
    return data
  } catch (error) {
    console.error('Error creating school:', error)
    throw error
  }
}

export async function getUserSchool() {
  try {
    const profile = await getCachedProfile()
    return profile?.schools || null
  } catch (error) {
    console.error('Error getting user school:', error)
    return null
  }
}

export async function updateSchool(schoolId, updates) {
  try {
    const { data, error } = await supabase
      .from('schools')
      .update(updates)
      .eq('id', schoolId)
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error updating school:', error)
    throw error
  }
}

export async function createUserProfile(userId, schoolId, profileData = {}) {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .insert([{
        user_id: userId,
        school_id: schoolId,
        role: profileData.role || 'admin',
        full_name: profileData.full_name || null,
        phone: profileData.phone || null,
      }])
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error creating user profile:', error)
    throw error
  }
}

/**
 * Get all users in a school
 */
export async function getSchoolUsers(schoolId) {
  try {
    // Use the database function to get users with email addresses
    const { data, error } = await supabase.rpc('get_school_users', {
      target_school_id: schoolId
    })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching school users:', error)
    throw error
  }
}

/**
 * Add an existing user to a school by email
 */
export async function addUserToSchool(email, schoolId, role = 'admin') {
  try {
    const { data, error } = await supabase.rpc('add_user_to_school', {
      target_user_email: email,
      target_school_id: schoolId,
      user_role: role
    })

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error adding user to school:', error)
    throw error
  }
}

/**
 * Update a user's role in a school
 */
export async function updateUserRole(userId, schoolId, newRole) {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ role: newRole })
      .eq('user_id', userId)
      .eq('school_id', schoolId)
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error updating user role:', error)
    throw error
  }
}

/**
 * Remove a user from a school
 */
export async function removeUserFromSchool(userId, schoolId) {
  try {
    const { error } = await supabase
      .from('user_profiles')
      .delete()
      .eq('user_id', userId)
      .eq('school_id', schoolId)

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error('Error removing user from school:', error)
    throw error
  }
}

