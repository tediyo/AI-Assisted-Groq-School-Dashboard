import { useState, useEffect, useRef } from 'react'
import { listCourses } from '../../services/courses'

export default function CourseSelector({ value = [], onChange, placeholder = "Search and select courses...", excludeId = null }) {
  const [courses, setCourses] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    loadCourses()
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const loadCourses = async () => {
    setLoading(true)
    try {
      // listCourses now returns paginated result, extract data array
      // For CourseSelector, we want all courses, so fetch with a high limit
      const result = await listCourses({ limit: 1000 })
      const allCourses = result.data || result || [] // Handle both paginated and non-paginated responses
      setCourses(Array.isArray(allCourses) ? allCourses : [])
    } catch (error) {
      console.error('Error loading courses:', error)
      setCourses([]) // Set empty array on error
    } finally {
      setLoading(false)
    }
  }

  const filteredCourses = courses.filter(course => {
    // Exclude current course if editing
    if (excludeId && course.id === excludeId) return false
    
    const matchesSearch = !searchTerm || 
      course.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.course_code?.toLowerCase().includes(searchTerm.toLowerCase())
    // Exclude already selected courses
    const notSelected = !value.some(selected => 
      (typeof selected === 'string' ? selected === course.id : selected.id === course.id)
    )
    return matchesSearch && notSelected
  })

  const selectedCourses = courses.filter(course => 
    value.some(selected => 
      (typeof selected === 'string' ? selected === course.id : selected.id === course.id)
    )
  )

  const handleToggle = (course) => {
    const courseId = course.id
    const isSelected = value.some(selected => 
      (typeof selected === 'string' ? selected === courseId : selected.id === courseId)
    )
    
    if (isSelected) {
      onChange(value.filter(selected => 
        (typeof selected === 'string' ? selected !== courseId : selected.id !== courseId)
      ))
    } else {
      onChange([...value, courseId])
    }
  }

  const handleRemove = (courseId) => {
    onChange(value.filter(selected => 
      (typeof selected === 'string' ? selected !== courseId : selected.id !== courseId)
    ))
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
        <div className="flex flex-wrap gap-2">
          {selectedCourses.map(course => (
            <span
              key={course.id}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs"
            >
              {course.title || course.course_code || course.id}
              <button
                type="button"
                onClick={() => handleRemove(course.id)}
                className="text-slate-500 hover:text-slate-700"
              >
                ×
              </button>
            </span>
          ))}
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setIsOpen(true)
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={selectedCourses.length === 0 ? placeholder : ''}
            className="flex-1 border-0 bg-transparent p-0 outline-none focus:ring-0"
          />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {loading ? (
            <div className="px-4 py-2 text-sm text-slate-500">Loading courses...</div>
          ) : filteredCourses.length === 0 ? (
            <div className="px-4 py-2 text-sm text-slate-500">
              {searchTerm ? 'No courses found' : 'No courses available'}
            </div>
          ) : (
            filteredCourses.map(course => (
              <button
                key={course.id}
                type="button"
                onClick={() => handleToggle(course)}
                className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
              >
                <div className="font-medium text-slate-900">{course.title}</div>
                {course.course_code && (
                  <div className="text-xs text-slate-500">{course.course_code}</div>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

