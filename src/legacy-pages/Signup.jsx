import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { createSchool as createSchoolService, createUserProfile } from '../services/schools'
import { supabase } from '../lib/supabase'
import Input from '../components/ui/Input'

export default function SignupPage() {
  const [step, setStep] = useState(1) // 1 = personal info, 2 = school info
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [schoolEmail, setSchoolEmail] = useState('')
  const [schoolPhone, setSchoolPhone] = useState('')
  const [schoolAddress, setSchoolAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const signup = useAuthStore((s) => s.signup)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const authLoading = useAuthStore((s) => s.loading)
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, authLoading, navigate])

  const handleNext = async (e) => {
    e?.preventDefault()
    setError('')
    setLoading(true)

    // Validate step 1
    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all fields')
      setLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    // Create account first (without school)
    const result = await signup({ 
      email, 
      password, 
      name,
      // Don't create school yet
      school: null
    })

    setLoading(false)

    if (result.success) {
      if (result.needsConfirmation) {
        // If email confirmation needed, show confirmation message
        setNeedsConfirmation(true)
      } else {
        // Account created successfully, proceed to school setup
        setStep(2)
      }
    } else {
      setError(result.error || 'Failed to create account')
    }
  }

  const handleBack = () => {
    setStep(1)
    setError('')
  }

  const createSchool = async (schoolData) => {
    try {
      // Generate slug from school name
      const slug = schoolData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')

      // Create school
      const school = await createSchoolService({
        name: schoolData.name,
        slug: slug,
        email: schoolData.email || null,
        phone: schoolData.phone || null,
        address: schoolData.address || null,
        status: 'active',
      })

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Create or update user profile with school_id using function to bypass RLS
      const { error: profileError } = await supabase.rpc(
        'create_or_update_user_profile',
        {
          p_user_id: user.id,
          p_school_id: school.id,
          p_role: 'owner', // First user is owner
          p_full_name: name || null
        }
      )

      if (profileError) {
        throw new Error(`Failed to link school to profile: ${profileError.message}`)
      }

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

    // Validate step 2
    if (!schoolName) {
      setError('School name is required')
      setLoading(false)
      return
    }

    // Create school separately (user is already logged in)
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
      setError(result.error || 'Failed to create school. You can create it later from the dashboard.')
    }
  }

  if (needsConfirmation) {
    return (
      <div className="min-h-screen grid place-items-center p-4">
        <div className="w-full max-w-sm bg-white rounded-lg border p-6 space-y-4">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold">Check your email</h2>
            <p className="text-sm text-slate-600">
              We've sent a confirmation link to <strong>{email}</strong>. Please check your email and click the link to verify your account.
            </p>
          </div>
          <Link
            to="/login"
            className="block w-full text-center rounded bg-slate-900 text-white py-2 hover:opacity-90"
          >
            Back to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen grid place-items-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-lg border shadow-lg p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-slate-900">Create Account</h2>
          <p className="text-sm text-slate-600">
            {step === 1 ? 'Step 1 of 2: Personal Information' : 'Step 2 of 2: School Information'}
          </p>
          <div className="flex gap-2 mt-2">
            <div className={`h-1 flex-1 rounded ${step >= 1 ? 'bg-slate-900' : 'bg-slate-200'}`} />
            <div className={`h-1 flex-1 rounded ${step >= 2 ? 'bg-slate-900' : 'bg-slate-200'}`} />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
            {error}
          </div>
        )}

        {step === 1 ? (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="name">
                Full Name
              </label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="email">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="password">
                Password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                minLength={6}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="confirmPassword">
                Confirm Password
              </label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                required
                minLength={6}
              />
            </div>

            <button
              type="button"
              onClick={handleNext}
              disabled={loading}
              className="w-full rounded-md bg-slate-900 text-white py-2.5 font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account…' : 'Create Account & Continue'}
            </button>
          </>
        ) : (
          <>
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded text-sm">
              <p className="font-medium mb-1">Account created successfully!</p>
              <p className="text-xs">Now let's set up your school. You can skip this and do it later from the dashboard.</p>
            </div>
            
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="schoolName">
                School Name <span className="text-red-500">*</span>
              </label>
              <Input
                id="schoolName"
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Example School"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="schoolEmail">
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
              <label className="block text-sm font-medium text-slate-700" htmlFor="schoolPhone">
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
              <label className="block text-sm font-medium text-slate-700" htmlFor="schoolAddress">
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

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex-1 rounded-md border border-slate-300 text-slate-700 py-2.5 font-medium hover:bg-slate-50"
              >
                Skip for Now
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-md bg-slate-900 text-white py-2.5 font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating school…' : 'Create School & Finish'}
              </button>
            </div>
          </>
        )}

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="text-slate-900 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}

