'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import GlassCard from '@/components/ui/GlassCard'
import Table from '@/components/ui/Table'
import { useAuth } from '@/context/AuthContext'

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

export default function Courses2Page() {
  const router = useRouter()
  const { schoolId } = useAuth()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (schoolId) {
      loadCourses()
    }
  }, [schoolId])

  const loadCourses = async () => {
    try {
      setLoading(true)
      setError('')
      
      // Use API route for faster server-side fetch (caching handled by API route headers)
      const response = await fetch(`/api/courses?school_id=${schoolId}`, {
        cache: 'default' // Use browser cache, API route handles server-side caching
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to load courses')
      }
      
      setCourses(result || [])
    } catch (err) {
      console.error('Error loading courses:', err)
      setError(err.message || 'Failed to load courses')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this course?')) return
    
    try {
      // Use API route for faster server-side delete
      const response = await fetch(`/api/courses/${id}?school_id=${schoolId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error || 'Failed to delete course')
      }
      
      setCourses(courses.filter(c => c.id !== id))
    } catch (err) {
      console.error('Error deleting course:', err)
      alert('Failed to delete course: ' + (err.message || 'Unknown error'))
    }
  }

  const columns = [
    { header: 'Title', accessor: 'title' },
    { header: 'Course Code', accessor: 'course_code' },
    { header: 'Category', accessor: 'category' },
    { header: 'Provider', accessor: 'provider_name' },
    { header: 'Tuition', accessor: 'tuition' },
    { header: 'Status', accessor: 'status' },
    { header: 'Actions', accessor: 'actions' },
  ]

  const rows = courses.map((course) => ({
    ...course,
    title: (
      <div className="font-semibold text-slate-900">
        {course.title || 'Untitled Course'}
      </div>
    ),
    course_code: (
      <span className="text-slate-600">{course.course_code || 'N/A'}</span>
    ),
    category: (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
        {course.category || 'N/A'}
      </span>
    ),
    provider_name: (
      <span className="text-slate-700">{course.provider_name || 'N/A'}</span>
    ),
    tuition: (
      <span className="font-medium text-slate-900">
        {course.free ? (
          <span className="text-emerald-600">Free</span>
        ) : (
          `${course.currency || 'SEK'} ${course.tuition || 0}`
        )}
      </span>
    ),
    status: (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
        course.status === 'active'
          ? 'bg-emerald-100 text-emerald-800'
          : course.status === 'archived'
          ? 'bg-slate-100 text-slate-600'
          : 'bg-amber-100 text-amber-800'
      }`}>
        {course.status || 'active'}
      </span>
    ),
    actions: (
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleDelete(course.id)}
          className="px-3 py-1.5 rounded-lg border border-red-300 bg-white text-red-600 text-xs font-medium hover:bg-red-50 hover:border-red-400 transition-colors"
        >
          Delete
        </button>
      </div>
    ),
  }))

  return (
    <div className="grid gap-8 pb-8">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚠️</span>
            <span><strong>Error:</strong> {error}</span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Courses 2</h1>
          <p className="text-slate-600">Manage your available courses</p>
        </div>
        <Link
          href="/courses2/new"
          className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 flex items-center gap-2 whitespace-nowrap"
        >
          <span className="text-lg">+</span>
          <span>New Course</span>
        </Link>
      </div>

      <GlassCard title="Available Courses" subtitle={`${courses.length} course${courses.length !== 1 ? 's' : ''} available`}>
        {loading ? (
          <div className="py-16">
            <Spinner size="lg" text="Loading courses..." />
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">📚</div>
            <div className="text-lg font-semibold text-slate-900 mb-2">
              No courses yet
            </div>
            <div className="text-sm text-slate-600 mb-6">
              Get started by creating your first course
            </div>
            <Link
              href="/courses2/new"
              className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              Create Your First Course
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table columns={columns} data={rows} />
          </div>
        )}
      </GlassCard>
    </div>
  )
}
