import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { createSchool as createSchoolService } from '../services/schools'
import { supabase } from '../lib/supabase'
import Input from '../components/ui/Input'

export default function SchoolSetupPage() {
  const [schoolName, setSchoolName] = useState('')
  const [schoolEmail, setSchoolEmail] = useState('')
  const [schoolPhone, setSchoolPhone] = useState('')
  const [schoolAddress, setSchoolAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const createSchool = async (schoolData) => {
    try {
      // Verify user is authenticated first
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) {
        throw new Error('User not authenticated. Please log in again.')
      }
      console.log('User authenticated:', user.id)

      // Generate slug from school name with unique suffix to avoid duplicates
      const baseSlug = schoolData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
      
      // Check if slug exists, if so add a unique suffix
      let slug = baseSlug
      let attempts = 0
      const maxAttempts = 10
      
      while (attempts < maxAttempts) {
        const { data: existing } = await supabase
          .from('schools')
          .select('id')
          .eq('slug', slug)
          .maybeSingle()
        
        if (!existing) {
          break // Slug is available
        }
        
        // Slug exists, add a suffix
        attempts++
        slug = `${baseSlug}-${Date.now().toString().slice(-6)}`
      }

      // Create school
      console.log('Attempting to create school with data:', { ...schoolData, slug })
      const school = await createSchoolService({
        name: schoolData.name,
        slug: slug,
        email: schoolData.email || null,
        phone: schoolData.phone || null,
        address: schoolData.address || null,
        status: 'active',
      })
      console.log('School created successfully:', school)
      console.log('School ID:', school.id)

      // Create or update user profile with school_id using function to bypass RLS
      const { data: profileId, error: profileError } = await supabase.rpc(
        'create_or_update_user_profile',
        {
          p_user_id: user.id,
          p_school_id: school.id,
          p_role: 'owner', // First user is owner
          p_full_name: null
        }
      )

      if (profileError) {
        console.error('Profile error:', profileError)
        throw new Error(`Failed to link school to profile: ${profileError.message}`)
      }
      console.log('Profile updated successfully, profile ID:', profileId)

      // Reload user profile to get updated school info
      await useAuthStore.getState().loadUserProfile(user.id)

      return { success: true, school }
    } catch (error) {
      console.error('Error creating school:', error)
      return { success: false, error: error.message }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Validate
    if (!schoolName) {
      setError('School name is required')
      setLoading(false)
      return
    }

    // Create school
    const result = await createSchool({
      name: schoolName,
      email: schoolEmail || null,
      phone: schoolPhone || null,
      address: schoolAddress || null,
    })

    setLoading(false)

    if (result.success) {
      // School created successfully, redirect to dashboard
      navigate('/')
    } else {
      setError(result.error || 'Failed to create school')
    }
  }

  return (
    <div className="min-h-screen grid place-items-center p-4 bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-xl border border-gray-200 shadow-xl p-8 space-y-6">
        <div className="space-y-2 text-center">
          <h2 className="text-3xl font-bold text-slate-900">Set Up Your School</h2>
          <p className="text-sm text-slate-600">
            Complete your account setup by creating your school
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-md text-sm shadow-sm">
            <div className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700" htmlFor="schoolName">
              School Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="schoolName"
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="Example School"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700" htmlFor="schoolEmail">
              School Email
            </label>
            <Input
              id="schoolEmail"
              type="email"
              value={schoolEmail}
              onChange={(e) => setSchoolEmail(e.target.value)}
              placeholder="info@school.com"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700" htmlFor="schoolPhone">
              School Phone
            </label>
            <Input
              id="schoolPhone"
              type="tel"
              value={schoolPhone}
              onChange={(e) => setSchoolPhone(e.target.value)}
              placeholder="+1234567890"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700" htmlFor="schoolAddress">
              School Address
            </label>
            <Input
              id="schoolAddress"
              type="text"
              value={schoolAddress}
              onChange={(e) => setSchoolAddress(e.target.value)}
              placeholder="123 Main St, City, Country"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 font-semibold hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader size="sm" spinnerClassName="text-white" />
              <span>Creating school…</span>
            </span>
          ) : (
            'Create School & Continue'
          )}
        </button>
      </form>
    </div>
  )
}

