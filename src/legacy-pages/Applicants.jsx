import AppLayout from '../components/layout/AppLayout'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Loader from '../components/ui/Loader'
import { useApplicationsStore } from '../store/applications'
import { useProgramsStore } from '../store/programs'
import { useMemo, useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import ApplicationDetail from '../components/applications/ApplicationDetail'

const statusLabels = {
  pending: 'Pending',
  under_review: 'Under Review',
  interview_scheduled: 'Interview Scheduled',
  interview_completed: 'Interview Completed',
  accepted: 'Approved',
  rejected: 'Rejected',
  waitlisted: 'Waitlisted',
  withdrawn: 'Withdrawn',
  enrolled: 'Enrolled',
}

const statusColors = {
  pending: 'bg-gray-100 text-gray-800',
  under_review: 'bg-blue-100 text-blue-800',
  interview_scheduled: 'bg-indigo-100 text-indigo-800',
  interview_completed: 'bg-purple-100 text-purple-800',
  accepted: 'bg-blue-600 text-white',
  rejected: 'bg-red-600 text-white',
  waitlisted: 'bg-purple-100 text-purple-800',
  withdrawn: 'bg-gray-100 text-gray-800',
  enrolled: 'bg-emerald-100 text-emerald-800',
}

export default function ApplicantsPage() {
  const applications = useApplicationsStore((s) => s.applications)
  const stats = useApplicationsStore((s) => s.stats)
  const loading = useApplicationsStore((s) => s.loading)
  const error = useApplicationsStore((s) => s.error)
  const fetchApplications = useApplicationsStore((s) => s.fetchApplications)
  const fetchStats = useApplicationsStore((s) => s.fetchStats)
  const programs = useProgramsStore((s) => s.programs)
  const fetchPrograms = useProgramsStore((s) => s.fetchPrograms)

  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(searchParams.get('status') || 'all')
  const [courseId, setCourseId] = useState(searchParams.get('courseId') || 'all')
  const [marketingSource, setMarketingSource] = useState(searchParams.get('marketing_source') || '')
  const [selectedApplication, setSelectedApplication] = useState(null)

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams()
    if (status !== 'all') params.set('status', status)
    if (courseId !== 'all') params.set('courseId', courseId)
    if (marketingSource) params.set('marketing_source', marketingSource)
    setSearchParams(params, { replace: true })
  }, [status, courseId, marketingSource, setSearchParams])

  // Read initial filters from URL
  useEffect(() => {
    const urlStatus = searchParams.get('status')
    const urlCourseId = searchParams.get('courseId')
    const urlMarketingSource = searchParams.get('marketing_source')
    if (urlStatus) setStatus(urlStatus)
    if (urlCourseId) setCourseId(urlCourseId)
    if (urlMarketingSource) setMarketingSource(urlMarketingSource)
  }, [])

  useEffect(() => {
    // Only fetch if we don't have data or it's stale
    console.log('📋 ApplicantsPage: Mounting, fetching applications...')
    fetchApplications()
    fetchStats()
    fetchPrograms()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Empty deps - only fetch on mount, stores handle caching

  // Debug: Log applications when they change
  useEffect(() => {
    console.log('📋 ApplicantsPage: Applications updated:', {
      count: applications.length,
      loading,
      error,
      sample: applications[0] || null
    })
  }, [applications, loading, error])

  // Apply client-side filters
  const filtered = useMemo(() => {
    let filtered = applications

    // Filter by status
    if (status !== 'all') {
      filtered = filtered.filter(app => app.status === status)
    }

    // Filter by course
    if (courseId !== 'all') {
      filtered = filtered.filter(app => app.course_id === courseId)
    }

    // Filter by marketing source
    if (marketingSource) {
      filtered = filtered.filter(app => {
        const source = app.additional_info?.marketing_source || app.marketing_source || ''
        return source.toLowerCase() === marketingSource.toLowerCase()
      })
    }

    // Apply search filter
    if (query) {
      const q = query.toLowerCase()
      filtered = filtered.filter(app => 
        app.student_name?.toLowerCase().includes(q) ||
        app.student_email?.toLowerCase().includes(q) ||
        app.courses?.title?.toLowerCase().includes(q)
      )
    }

    return filtered
  }, [applications, query, status, courseId, marketingSource])

  return (
    <AppLayout>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Applications</h1>
        <p className="text-gray-600">Manage and review student applications</p>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <Input
              className="pl-10"
              placeholder="Search applications..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="w-full md:w-48">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="accepted">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="enrolled">Enrolled</option>
            </Select>
          </div>
          <button className="w-full md:w-12 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50">
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Applications Table */}
      {/* Error messages removed - errors are logged to console only */}

      {loading && applications.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 py-16">
          <Loader size="lg" text="Loading applications..." />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="text-gray-600 mb-2">
            {query || status !== 'all' || courseId !== 'all' 
              ? 'No applications match your filters.'
              : 'No applications yet.'}
          </div>
          <div className="text-sm text-gray-500">
            {query || status !== 'all' || courseId !== 'all' 
              ? 'Try adjusting your search or filters.'
              : 'Applications will appear here when students apply to your programs.'}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Applicant</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Course</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{app.student_name || 'Unknown'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600">{app.student_email || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600">{app.courses?.title || 'Unknown Program'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600">
                        {app.submitted_at 
                          ? new Date(app.submitted_at).toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })
                          : new Date(app.created_at).toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[app.status] || statusColors.pending}`}>
                        {statusLabels[app.status] || app.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => setSelectedApplication(app.id)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Application Detail Modal */}
      {selectedApplication && (
        <ApplicationDetail
          applicationId={selectedApplication}
          onClose={() => setSelectedApplication(null)}
        />
      )}
    </AppLayout>
  )
}
