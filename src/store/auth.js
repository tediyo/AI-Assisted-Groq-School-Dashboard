import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { clearUserCache } from '../utils/userCache'
import { clearChatStorage } from './chat'
import { clearProgramsStorage } from './programs'
import { clearApplicationsStorage } from './applications'
import { clearReportsStorage } from './reports'

export const useAuthStore = create((set, get) => ({
  user: null,
  session: null,
  role: null, // 'owner' | 'admin' | 'manager' | 'reviewer' | 'guest'
  schoolId: null,
  school: null,
  isAuthenticated: false,
  loading: true,

  initialize: async () => {
    try {
      // Check for existing session
      const { data: { session }, error } = await supabase.auth.getSession()
      
      if (error) throw error

      if (session) {
        await get().loadUserProfile(session.user.id)
      } else {
        set({ loading: false })
      }

      // Listen for auth changes
      supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session) {
          await get().loadUserProfile(session.user.id)
        } else {
          // Clear all stores on logout
          clearChatStorage()
          clearProgramsStorage()
          clearApplicationsStorage()
          clearReportsStorage()
          
          // Also clear all stores' in-memory state
          const { useChatStore } = await import('./chat')
          const { useProgramsStore } = await import('./programs')
          const { useApplicationsStore } = await import('./applications')
          const { useReportsStore } = await import('./reports')
          
          useChatStore.getState().clearChatData()
          useProgramsStore.getState().clearProgramsData()
          useApplicationsStore.getState().clearApplicationsData()
          useReportsStore.getState().clearReportsData()
          
          set({ 
            user: null, 
            session: null,
            isAuthenticated: false,
            role: null,
            schoolId: null,
            school: null,
            loading: false 
          })
        }
      })
    } catch (error) {
      console.error('Error initializing auth:', error)
      set({ loading: false })
    }
  },

  loadUserProfile: async (userId) => {
    try {
      // Get current school ID before loading new profile (to detect school changes)
      const currentState = get()
      const previousSchoolId = currentState.schoolId
      
      // Clear cache first to ensure fresh data on login
      clearUserCache()
      
      // Get user profile with school info
      // Use .maybeSingle() instead of .single() to handle case where profile doesn't exist
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select(`
          *,
          schools (*)
        `)
        .eq('user_id', userId)
        .maybeSingle()

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        set({ loading: false })
        return
      }

      if (profileError) {
        console.error('Error loading user profile:', profileError)
        // If error (not just missing profile), still set user as authenticated
        set({ 
          user: session.user, 
          session,
          isAuthenticated: true,
          role: 'owner',
          schoolId: null,
          school: null,
          loading: false 
        })
        return
      }

      // Profile exists
      if (profile) {
        const newSchoolId = profile.school_id
        
        // CRITICAL: Always clear all stores' storage and in-memory state on login/school change
        // This ensures we don't show cached data from a different school
        if (!previousSchoolId || previousSchoolId !== newSchoolId) {
          if (previousSchoolId && previousSchoolId !== newSchoolId) {
            console.log('🏫 Auth: School changed from', previousSchoolId, 'to', newSchoolId, '- clearing all stores')
          } else {
            console.log('🏫 Auth: New login with school', newSchoolId, '- clearing all stores')
          }
          
          // Clear all localStorage
          clearChatStorage()
          clearProgramsStorage()
          clearApplicationsStorage()
          clearReportsStorage()
          
          // Also clear all stores' in-memory state
          const { useChatStore } = await import('./chat')
          const { useProgramsStore } = await import('./programs')
          const { useApplicationsStore } = await import('./applications')
          const { useReportsStore } = await import('./reports')
          
          useChatStore.getState().clearChatData()
          useProgramsStore.getState().clearProgramsData()
          useApplicationsStore.getState().clearApplicationsData()
          useReportsStore.getState().clearReportsData()
        }
        
        set({ 
          user: session.user, 
          session,
          isAuthenticated: true,
          role: profile.role || 'owner',
          schoolId: newSchoolId,
          school: profile.schools || null,
          loading: false 
        })
      } else {
        // No profile exists yet - user needs to complete setup
        set({ 
          user: session.user, 
          session,
          isAuthenticated: true,
          role: 'owner',
          schoolId: null,
          school: null,
          loading: false 
        })
      }
    } catch (error) {
      console.error('Error loading user profile:', error)
      // Still try to set user as authenticated if we have a session
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        set({ 
          user: session.user, 
          session,
          isAuthenticated: true,
          role: 'owner',
          schoolId: null,
          school: null,
          loading: false 
        })
      } else {
        set({ loading: false })
      }
    }
  },

  signup: async ({ email, password, name, school }) => {
    try {
      set({ loading: true })
      
      // Step 1: Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: name || email.split('@')[0],
            role: 'owner', // First user is owner
          },
        },
      })

      if (authError) throw authError

      if (!authData.user) {
        return { success: false, error: 'Failed to create account' }
      }

      // Step 2: Create user profile (school is created separately in step 2 of signup)
      // If no school provided, create profile without school_id (user can add it later)
      let schoolId = null
      if (authData.session) {
        // Create user profile (without school if not provided)
        try {
          const profileData = {
            user_id: authData.user.id,
            role: 'owner', // First user is owner
            full_name: name || null,
          }

          // Only add school_id if school is provided
          if (school && school.name) {
            // Generate slug from school name
            const slug = school.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '')
            
            const { data: schoolData, error: schoolError } = await supabase
              .from('schools')
              .insert([{
                name: school.name,
                slug: slug,
                email: school.email || null,
                phone: school.phone || null,
                address: school.address || null,
                status: 'active',
              }])
              .select()
              .single()

            if (schoolError) {
              console.error('Error creating school:', schoolError)
              // Continue without school - user can create it later
            } else {
              schoolId = schoolData.id
              profileData.school_id = schoolId
            }
          }

          // Create user profile
          const { error: profileError } = await supabase
            .from('user_profiles')
            .insert([profileData])

          if (profileError) {
            console.error('Error creating user profile:', profileError)
            // Profile might already exist, continue anyway
          }
        } catch (setupError) {
          console.error('Error during profile setup:', setupError)
          // Continue - user can complete setup later
        }
      }

      // If session exists, load profile
      if (authData.session) {
        await get().loadUserProfile(authData.user.id)
      }

      return { 
        success: true, 
        user: authData.user, 
        needsConfirmation: !authData.session 
      }
    } catch (error) {
      console.error('Error signing up:', error)
      set({ loading: false })
      return { success: false, error: error.message }
    }
  },

  login: async ({ email, password }) => {
    try {
      set({ loading: true })
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      if (data.user && data.session) {
        await get().loadUserProfile(data.user.id)
        return { success: true }
      }

      return { success: false, error: 'Login failed' }
    } catch (error) {
      console.error('Error logging in:', error)
      set({ loading: false })
      return { success: false, error: error.message }
    }
  },

  logout: async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      // Clear user cache and all stores on logout
      clearUserCache()
      clearChatStorage()
      clearProgramsStorage()
      clearApplicationsStorage()
      clearReportsStorage()
      
      // Also clear all stores' in-memory state
      const { useChatStore } = await import('./chat')
      const { useProgramsStore } = await import('./programs')
      const { useApplicationsStore } = await import('./applications')
      const { useReportsStore } = await import('./reports')
      
      useChatStore.getState().clearChatData()
      useProgramsStore.getState().clearProgramsData()
      useApplicationsStore.getState().clearApplicationsData()
      useReportsStore.getState().clearReportsData()
      
      set({ 
        user: null, 
        session: null,
        isAuthenticated: false,
        role: null,
        schoolId: null,
        school: null,
        loading: false 
      })
    } catch (error) {
      console.error('Error logging out:', error)
    }
  },

  resetPassword: async (email) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      return { success: true }
    } catch (error) {
      console.error('Error resetting password:', error)
      return { success: false, error: error.message }
    }
  },
}));
