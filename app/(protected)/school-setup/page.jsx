'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { createSchool as createSchoolService } from '@/services/schools'
import { supabase } from '@/lib/supabase'
import Input from '@/components/ui/Input'

// Simple inline spinner component
const Spinner = ({ size = 'md', text, spinnerClassName = '' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  }
  const borderColor = spinnerClassName.includes('text-white')
    ? 'border-white/30 border-t-white'
    : 'border-gray-300 border-t-gray-900'
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sizeClasses[size]} border-2 ${borderColor} rounded-full animate-spin ${spinnerClassName}`}></div>
      {text && <div className="text-sm text-gray-600">{text}</div>}
    </div>
  )
}

export default function SchoolSetupPage() {
  const [schoolName, setSchoolName] = useState('')
  const [schoolEmail, setSchoolEmail] = useState('')
  const [schoolPhone, setSchoolPhone] = useState('')
  const [schoolAddress, setSchoolAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const { loadUserProfile } = useAuth()

  const createSchool = async (schoolData) => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) {
        throw new Error('User not authenticated. Please log in again.')
      }

      const baseSlug = schoolData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
      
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
          break
        }
        
        attempts++
        slug = `${baseSlug}-${Date.now().toString().slice(-6)}`
      }

      const school = await createSchoolService({
        name: schoolData.name,
        slug: slug,
        email: schoolData.email || null,
        phone: schoolData.phone || null,
        address: schoolData.address || null,
        status: 'active',
      })

      const { error: profileError } = await supabase.rpc(
        'create_or_update_user_profile',
        {
          p_user_id: user.id,
          p_school_id: school.id,
          p_role: 'owner',
          p_full_name: null
        }
      )

      if (profileError) {
        throw new Error(`Failed to link school to profile: ${profileError.message}`)
      }

      // Reload user profile to update auth state with new school
      await loadUserProfile(user.id)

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

    if (!schoolName) {
      setError('School name is required')
      setLoading(false)
      return
    }

    const result = await createSchool({
      name: schoolName,
      email: schoolEmail || null,
      phone: schoolPhone || null,
      address: schoolAddress || null,
    })

    setLoading(false)

    if (result.success) {
      router.push('/dashboard')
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
              <Spinner size="sm" spinnerClassName="text-white" />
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

