// Helper to check if database tables exist
import { supabase } from '../lib/supabase'

export async function checkTablesExist() {
  const results = {
    schools: false,
    user_profiles: false,
    errors: []
  }

  try {
    // Check schools table
    const { error: schoolsError } = await supabase
      .from('schools')
      .select('id')
      .limit(1)

    if (schoolsError) {
      results.errors.push(`Schools table error: ${schoolsError.message}`)
    } else {
      results.schools = true
    }
  } catch (error) {
    results.errors.push(`Schools table check failed: ${error.message}`)
  }

  try {
    // Check user_profiles table
    const { error: profilesError } = await supabase
      .from('user_profiles')
      .select('id')
      .limit(1)

    if (profilesError) {
      results.errors.push(`User profiles table error: ${profilesError.message}`)
    } else {
      results.user_profiles = true
    }
  } catch (error) {
    results.errors.push(`User profiles table check failed: ${error.message}`)
  }

  return results
}

