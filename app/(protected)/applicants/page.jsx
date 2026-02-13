'use client'

import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { useApplications } from '@/context/ApplicationsContext'
import { usePrograms } from '@/context/ProgramsContext'
import { useMemo, useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import ApplicationDetail from '@/components/applications/ApplicationDetail'

// Simple inline spinner component
const Spinner = ({ size = 'md', text }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  }
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sizeClasses[size]} border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin`}></div>
      {text && <div className="text-sm text-gray-600">{text}</div>}
    </div>
  )
}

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
  const { applications, stats, loading, error, fetchApplications, fetchStats } = useApplications()
  const { programs, fetchPrograms } = usePrograms()

  const searchParams = useSearchParams()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(searchParams?.get('status') || 'all')
  const [courseId, setCourseId] = useState(searchParams?.get('courseId') || 'all')
  const [marketingSource, setMarketingSource] = useState(searchParams?.get('marketing_source') || '')
  const [selectedApplication, setSelectedApplication] = useState(null)

  useEffect(() => {
    if (!searchParams) return
    const urlStatus = searchParams.get('status')
    const urlCourseId = searchParams.get('courseId')
    const urlMarketingSource = searchParams.get('marketing_source')
    if (urlStatus) setStatus(urlStatus)
    if (urlCourseId) setCourseId(urlCourseId)
    if (urlMarketingSource) setMarketingSource(urlMarketingSource)
  }, [searchParams])

  useEffect(() => {
    fetchApplications()
    fetchStats()
    fetchPrograms()
  }, [fetchApplications, fetchStats, fetchPrograms])

  const filtered = useMemo(() => {
    let filtered = applications

    if (status !== 'all') {
      filtered = filtered.filter(app => app.status === status)
    }

    if (courseId !== 'all') {
      filtered = filtered.filter(app => app.course_id === courseId)
    }

    if (marketingSource) {
      filtered = filtered.filter(app => {
        const source = app.additional_info?.marketing_source || app.marketing_source || ''
        return source.toLowerCase() === marketingSource.toLowerCase()
      })
    }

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
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Applications</h1>
        <p className="text-gray-600">Manage and review student applications</p>
      </div>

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

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
          Error: {error}
        </div>
      )}

      {loading && applications.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 py-16">
          <Spinner size="lg" text="Loading applications..." />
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

      {selectedApplication && (
        <ApplicationDetail
          applicationId={selectedApplication}
          onClose={() => setSelectedApplication(null)}
        />
      )}
    </>
  )
}

