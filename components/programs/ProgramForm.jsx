'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import Switch from '@/components/ui/Switch'
import CourseSelector from '@/components/ui/CourseSelector'
import ApplicationCyclesManager from './ApplicationCyclesManager'
import ScholarshipManager from './ScholarshipManager'

export default function ProgramForm({ initial, onSubmit, onCancel }) {
  // Basic info
  const [title, setTitle] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [shortDesc, setShortDesc] = useState('')
  const [description, setDescription] = useState('')
  
  // Optimized handlers for description fields - use useCallback to prevent recreation
  // The Textarea component is now memoized, so it won't re-render unless props change
  const handleShortDescChange = useCallback((e) => {
    setShortDesc(e.target.value)
  }, [])
  
  const handleDescriptionChange = useCallback((e) => {
    setDescription(e.target.value)
  }, [])
  const [category, setCategory] = useState('')
  const [subcategory, setSubcategory] = useState('')
  const [tags, setTags] = useState('') // comma separated
  const [level, setLevel] = useState('mixed')

  // Delivery & schedule
  const [modality, setModality] = useState('On-campus')
  const [online, setOnline] = useState(false)
  const [hybrid, setHybrid] = useState(false)
  const [weeks, setWeeks] = useState('0')
  const [hours, setHours] = useState('0')
  const [credits, setCredits] = useState('0')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [deadline, setDeadline] = useState('')
  const [pace, setPace] = useState('100')
  const [timeOfDay, setTimeOfDay] = useState('day')
  const [flexible, setFlexible] = useState(false)

  // Provider & location
  const [providerName, setProviderName] = useState('')
  const [providerType, setProviderType] = useState('university')
  const [providerWebsite, setProviderWebsite] = useState('')
  const [municipality, setMunicipality] = useState('')
  const [county, setCounty] = useState('')
  const [region, setRegion] = useState('')
  const [address, setAddress] = useState('')

  // Cost & availability
  const [tuition, setTuition] = useState('0')
  const [currency, setCurrency] = useState('SEK')
  const [isFree, setIsFree] = useState(true)
  const [scholarship, setScholarship] = useState(false)
  const [studentAid, setStudentAid] = useState(true)
  const [open, setOpen] = useState(true)

  // Additional fields from schema
  const [prerequisites, setPrerequisites] = useState([]) // array of course IDs
  const [providerAccreditation, setProviderAccreditation] = useState('') // comma separated
  const [careerPaths, setCareerPaths] = useState('') // comma separated
  const [skills, setSkills] = useState('') // comma separated
  const [difficultyScore, setDifficultyScore] = useState('5')
  const [status, setStatus] = useState('active')
  const [requirementsText, setRequirementsText] = useState('')
  const [fullRequirementsLink, setFullRequirementsLink] = useState('')
  const [courseStructureDetails, setCourseStructureDetails] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactWebsite, setContactWebsite] = useState('')
  const [contactAddress, setContactAddress] = useState('')
  const [distanceLearning, setDistanceLearning] = useState(false)
  const [durationFullTime, setDurationFullTime] = useState(false)

  // New fields: Course Benefits, Learning Outcomes, Job Opportunities, Job Roles, Financing
  const [aboutCourseBenefits, setAboutCourseBenefits] = useState('') // Multi-line textarea, one per line
  const [learningOutcomes, setLearningOutcomes] = useState('') // Multi-line textarea, one per line
  const [jobOpportunitiesDescription, setJobOpportunitiesDescription] = useState('') // TEXT
  const [jobOpportunitiesCallout, setJobOpportunitiesCallout] = useState('') // TEXT
  const [jobRoles, setJobRoles] = useState('') // Multi-line textarea, format "Title|Description" per line
  const [financingFree, setFinancingFree] = useState(false) // BOOLEAN
  const [financingStudentAid, setFinancingStudentAid] = useState(false) // BOOLEAN
  const [financingTransitionalSupport, setFinancingTransitionalSupport] = useState(false) // BOOLEAN

  useEffect(() => {
    if (initial) {
      setTitle(initial.title || initial.name || '')
      setCourseCode(initial.course_code || '')
      setShortDesc(initial.short_description || '')
      setDescription(initial.description || '')
      setCategory(initial.category || '')
      setSubcategory(initial.subcategory || '')
      setTags(Array.isArray(initial.tags) ? initial.tags.join(', ') : (initial.tags || ''))
      setLevel(initial.level || 'mixed')
      setModality(initial.modality || 'On-campus')
      setOnline(Boolean(initial.online))
      setHybrid(Boolean(initial.hybrid))
      setWeeks(String(initial.duration_weeks ?? '0'))
      setHours(String(initial.duration_hours ?? '0'))
      setCredits(String(initial.credits ?? '0'))
      setStartDate(initial.start_date || '')
      setEndDate(initial.end_date || '')
      setDeadline(initial.application_deadline || '')
      setPace(String(initial.pace_percentage ?? '100'))
      setTimeOfDay(initial.time_of_day || 'day')
      setFlexible(Boolean(initial.flexible))
      setProviderName(initial.provider_name || '')
      setProviderType(initial.provider_type || 'university')
      setProviderWebsite(initial.provider_website || '')
      setMunicipality(initial.municipality || '')
      setCounty(initial.county || '')
      setRegion(initial.region || '')
      setAddress(initial.address || '')
      setTuition(String(initial.tuition ?? '0'))
      setCurrency(initial.currency || 'SEK')
      setIsFree(Boolean(initial.free))
      setScholarship(Boolean(initial.scholarship))
      setStudentAid(Boolean(initial.student_aid_available))
      setOpen(Boolean(initial.open))
      // Handle prerequisites - could be array of IDs or array of objects
      const prereqIds = Array.isArray(initial.prerequisites) 
        ? initial.prerequisites.map(p => typeof p === 'string' ? p : (p.id || p))
        : []
      setPrerequisites(prereqIds)
      setProviderAccreditation(Array.isArray(initial.provider_accreditation) ? initial.provider_accreditation.join(', ') : '')
      setCareerPaths(Array.isArray(initial.career_paths) ? initial.career_paths.join(', ') : '')
      setSkills(Array.isArray(initial.skills) ? initial.skills.join(', ') : '')
      setDifficultyScore(String(initial.difficulty_score ?? '5'))
      setStatus(initial.status || 'active')
      setRequirementsText(initial.requirements_text || '')
      setFullRequirementsLink(initial.full_requirements_link || '')
      setCourseStructureDetails(initial.course_structure_details || '')
      setContactEmail(initial.contact_email || '')
      setContactPhone(initial.contact_phone || '')
      setContactWebsite(initial.contact_website || '')
      setContactAddress(initial.contact_address || '')
      setDistanceLearning(Boolean(initial.distance_learning))
      setDurationFullTime(Boolean(initial.duration_full_time))
      // New fields initialization
      setAboutCourseBenefits(Array.isArray(initial.about_course_benefits) ? initial.about_course_benefits.join('\n') : '')
      setLearningOutcomes(Array.isArray(initial.learning_outcomes) ? initial.learning_outcomes.join('\n') : '')
      setJobOpportunitiesDescription(initial.job_opportunities_description || '')
      setJobOpportunitiesCallout(initial.job_opportunities_callout || '')
      // Parse job_roles array of objects to "Title|Description" format
      if (Array.isArray(initial.job_roles) && initial.job_roles.length > 0) {
        const jobRolesText = initial.job_roles.map(role => {
          if (typeof role === 'object' && role.title && role.description) {
            return `${role.title}|${role.description}`
          }
          return ''
        }).filter(Boolean).join('\n')
        setJobRoles(jobRolesText)
      } else {
        setJobRoles('')
      }
      setFinancingFree(Boolean(initial.financing_free))
      setFinancingStudentAid(Boolean(initial.financing_student_aid))
      setFinancingTransitionalSupport(Boolean(initial.financing_transitional_support))
    }
  }, [initial])

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const timeoutRef = useRef(null)
  const isSubmittingRef = useRef(false)

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Prevent multiple simultaneous submissions
    if (isSubmittingRef.current || submitting) {
      console.warn('Submission already in progress, ignoring duplicate submit')
      return
    }
    
    console.log('Form submitted', { title, shortDesc, category })
    setSubmitError('')
    setSubmitting(true)
    isSubmittingRef.current = true

    // Comprehensive validation for all required fields
    const validationErrors = []

    if (!title || title.length === 0) {
      validationErrors.push('Title is required')
    }

    if (!shortDesc || shortDesc.length === 0) {
      validationErrors.push('Short description is required')
    }

    // Description is required, but we can use shortDesc if description is empty
    if ((!description || description.length === 0) && (!shortDesc || shortDesc.length === 0)) {
      validationErrors.push('Description is required (or fill in short description)')
    }

    if (!category) {
      validationErrors.push('Category is required')
    }

    if (!providerName || providerName.length === 0) {
      validationErrors.push('Provider name is required')
    }

    if (!providerType) {
      validationErrors.push('Provider type is required')
    }

    // Check if municipality is required (based on database error)
    // You can remove this if municipality is optional in your database
    if (!municipality) {
      validationErrors.push('Municipality is required')
    }

    if (!county) {
      validationErrors.push('County is required')
    }

    if (!region) {
      validationErrors.push('Region is required')
    }

    if (validationErrors.length > 0) {
      console.log('Validation failed:', validationErrors)
      const errorMessage = validationErrors.length === 1 
        ? validationErrors[0]
        : `Please fix the following errors:\n• ${validationErrors.join('\n• ')}`
      setSubmitError(errorMessage)
      setSubmitting(false)
      isSubmittingRef.current = false
      // Scroll to top to show error
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      }, 100)
      return
    }

    console.log('Validation passed, creating payload...')

    const payload = {
      // Course-like payload
      title,
      course_code: courseCode || null,
      short_description: shortDesc,
      description: description || null,
      category,
      subcategory: subcategory || null,
      tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      level,
      duration_weeks: Number(weeks) || 0,
      duration_hours: Number(hours) || 0,
      duration_full_time: durationFullTime || (Number(hours) || 0) >= 400,
      credits: Number(credits) || 0,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : [],
      provider_name: providerName,
      provider_type: providerType,
      provider_website: providerWebsite || null,
      provider_accreditation: providerAccreditation ? providerAccreditation.split(',').map((a) => a.trim()).filter(Boolean) : [],
      municipality: municipality || null,
      county: county || null,
      region: region || null,
      address: address || null,
      coordinates_lat: null,
      coordinates_lng: null,
      online, hybrid,
      career_paths: careerPaths ? careerPaths.split(',').map((p) => p.trim()).filter(Boolean) : [],
      skills: skills ? skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
      tuition: Number(tuition) || 0,
      currency,
      free: isFree,
      scholarship,
      start_date: startDate || null,
      end_date: endDate || null,
      application_deadline: deadline || null,
      flexible,
      difficulty_score: Number(difficultyScore) || 5,
      status,
      requirements_text: requirementsText || null,
      full_requirements_link: fullRequirementsLink || null,
      course_structure_details: courseStructureDetails || null,
      contact_email: contactEmail || null,
      contact_phone: contactPhone || null,
      contact_website: contactWebsite || null,
      contact_address: contactAddress || null,
      pace_percentage: Number(pace) || 100,
      distance_learning: distanceLearning,
      time_of_day: timeOfDay,
      student_aid_available: studentAid,
      // New fields
      about_course_benefits: aboutCourseBenefits ? aboutCourseBenefits.split('\n').map(b => b.trim()).filter(Boolean) : [],
      learning_outcomes: learningOutcomes ? learningOutcomes.split('\n').map(o => o.trim()).filter(Boolean) : [],
      job_opportunities_description: jobOpportunitiesDescription || null,
      job_opportunities_callout: jobOpportunitiesCallout || null,
      job_roles: jobRoles ? jobRoles.split('\n').map(line => {
        if (!line) return null
        const parts = line.split('|')
        if (parts.length >= 2) {
          return { title: parts[0], description: parts.slice(1).join('|') }
        } else if (parts.length === 1) {
          return { title: parts[0], description: '' }
        }
        return null
      }).filter(Boolean) : [],
      financing_free: financingFree,
      financing_student_aid: financingStudentAid,
      financing_transitional_support: financingTransitionalSupport,
      // Compatibility for current list
      name: title,
      fee: Number(tuition) || 0,
      seats: Number(credits) || 0,
      open,
      modality,
    }
    
    if (onSubmit) {
      try {
        console.log('Calling onSubmit with payload:', payload)
        
        // Add a safety timeout (2.5 minutes - slightly longer than service timeout)
        // This is just a safety net - the service has its own timeout
        const timeoutPromise = new Promise((_, reject) => {
          timeoutRef.current = setTimeout(() => {
            timeoutRef.current = null
            reject(new Error('Request timeout. The operation took too long. Please check your connection and try again.'))
          }, 150000) // 2.5 minutes - longer than service timeout
        })
        
        try {
          await Promise.race([
            onSubmit(payload),
            timeoutPromise
          ])
          
          // Clear timeout on success
          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current)
            timeoutRef.current = null
          }
          
          console.log('onSubmit completed successfully')
          // If onSubmit doesn't throw, submission was successful
          // Note: Form will close via parent component, so state will reset
          setSubmitting(false)
          isSubmittingRef.current = false
        } catch (raceError) {
          // Clear timeout on error
          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current)
            timeoutRef.current = null
          }
          throw raceError
        }
      } catch (error) {
        console.error('Error submitting form:', error)
        const errorMessage = error.message || 'Failed to save program'
        setSubmitError(errorMessage)
        setSubmitting(false)
        isSubmittingRef.current = false
        // Scroll to top to show error
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      }
    } else {
      console.error('No onSubmit handler provided')
      setSubmitError('Form submission handler not configured')
      setSubmitting(false)
      isSubmittingRef.current = false
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {submitError && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-r-lg text-sm whitespace-pre-line">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <div className="font-semibold mb-1">Validation Errors</div>
              <div className="text-red-600">{submitError}</div>
            </div>
          </div>
        </div>
      )}
      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Basic Information</h3>
          <p className="text-sm text-gray-500">Enter the essential details about your program</p>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Title <span className="text-red-500">*</span>
            </label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Course Code</label>
            <Input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g., CS101, MBA-001" />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Tags</label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Separate tags with commas" />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Short description <span className="text-red-500">*</span>
            </label>
            <Textarea rows={3} value={shortDesc} onChange={handleShortDescChange} required placeholder="A brief overview that will appear in listings..." />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Full description</label>
            <Textarea rows={4} value={description} onChange={handleDescriptionChange} placeholder="Comprehensive description of the program content, objectives, and outcomes..." />
          </div>
        </div>
        <div className="grid md:grid-cols-4 gap-5 pt-6 border-t border-gray-100">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Category <span className="text-red-500">*</span>
            </label>
            <Select value={category} onChange={(e) => setCategory(e.target.value)} required>
              <option value="">Select category...</option>
              <option value="Technology">Technology</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Business">Business</option>
              <option value="Creative">Creative</option>
              <option value="Education">Education</option>
              <option value="Crafts">Crafts</option>
              <option value="Service">Service</option>
              <option value="Engineering">Engineering</option>
              <option value="Science">Science</option>
              <option value="Arts">Arts</option>
              <option value="Language">Language</option>
              <option value="Professional">Professional</option>
              <option value="Law">Law</option>
              <option value="Environment">Environment</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Subcategory</label>
            <Input value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="Optional" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Level</label>
            <Select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="mixed">Mixed</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Difficulty</label>
            <Input type="number" min="1" max="10" value={difficultyScore} onChange={(e) => setDifficultyScore(e.target.value)} />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-5 pt-6 border-t border-gray-100">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Prerequisites</label>
            <CourseSelector 
              value={prerequisites} 
              onChange={setPrerequisites}
              placeholder="Search and select prerequisite courses..."
              excludeId={initial?.id}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Skills</label>
            <Textarea rows={2} value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Separate with commas" />
          </div>
        </div>
        <div className="space-y-1.5 pt-6 border-t border-gray-100">
          <label className="block text-sm font-medium text-gray-700">Career Paths</label>
          <Textarea rows={2} value={careerPaths} onChange={(e) => setCareerPaths(e.target.value)} placeholder="Separate with commas" />
        </div>
      </section>

      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Course Benefits & Learning Outcomes</h3>
          <p className="text-sm text-gray-500">Describe the benefits and learning outcomes of this course</p>
        </div>
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">About Course Benefits</label>
            <Textarea 
              rows={5} 
              value={aboutCourseBenefits} 
              onChange={(e) => setAboutCourseBenefits(e.target.value)} 
              placeholder="Enter one benefit per line&#10;Benefit 1&#10;Benefit 2&#10;Benefit 3" 
            />
            <p className="text-xs text-gray-500 mt-1.5">Enter one benefit per line</p>
          </div>
          <div className="space-y-1.5 pt-6 border-t border-gray-100">
            <label className="block text-sm font-medium text-gray-700">Learning Outcomes</label>
            <Textarea 
              rows={5} 
              value={learningOutcomes} 
              onChange={(e) => setLearningOutcomes(e.target.value)} 
              placeholder="Enter one outcome per line&#10;Outcome 1&#10;Outcome 2&#10;Outcome 3" 
            />
            <p className="text-xs text-gray-500 mt-1.5">Enter one outcome per line</p>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Job Opportunities & Career Roles</h3>
          <p className="text-sm text-gray-500">Provide information about job opportunities and career paths</p>
        </div>
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Job Opportunities Description</label>
            <Textarea 
              rows={4} 
              value={jobOpportunitiesDescription} 
              onChange={(e) => setJobOpportunitiesDescription(e.target.value)} 
              placeholder="Describe the job opportunities available to graduates of this program..." 
            />
            <p className="text-xs text-gray-500 mt-1.5">Main description about job opportunities for graduates</p>
          </div>
          <div className="space-y-1.5 pt-6 border-t border-gray-100">
            <label className="block text-sm font-medium text-gray-700">Job Opportunities Callout</label>
            <Textarea 
              rows={3} 
              value={jobOpportunitiesCallout} 
              onChange={(e) => setJobOpportunitiesCallout(e.target.value)} 
              placeholder="Enter a highlighted callout or key message about job opportunities..." 
            />
            <p className="text-xs text-gray-500 mt-1.5">This text will be prominently displayed as a callout</p>
          </div>
          <div className="space-y-1.5 pt-6 border-t border-gray-100">
            <label className="block text-sm font-medium text-gray-700">Job Roles</label>
            <Textarea 
              rows={6} 
              value={jobRoles} 
              onChange={(e) => setJobRoles(e.target.value)} 
              placeholder="Software Developer|Develop and maintain software applications&#10;Data Analyst|Analyze data to help make business decisions&#10;Project Manager|Lead and coordinate project teams" 
            />
            <p className="text-xs text-gray-500 mt-1.5">Format: Title|Description (one role per line)</p>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Delivery & Schedule</h3>
          <p className="text-sm text-gray-500">Configure how and when the program is delivered</p>
        </div>
        <div className="grid md:grid-cols-4 gap-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Modality</label>
            <Select value={modality} onChange={(e) => setModality(e.target.value)}>
              <option>On-campus</option>
              <option>Online</option>
              <option>Hybrid</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Weeks</label>
            <Input type="number" min="0" value={weeks} onChange={(e) => setWeeks(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Hours</label>
            <Input type="number" min="0" value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Credits</label>
            <Input type="number" min="0" value={credits} onChange={(e) => setCredits(e.target.value)} />
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-5 pt-6 border-t border-gray-100">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Start date</label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">End date</label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Application deadline</label>
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-5 pt-6 border-t border-gray-100">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Pace</label>
            <Input type="number" min="0" max="100" value={pace} onChange={(e) => setPace(e.target.value)} placeholder="%" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Time of day</label>
            <Select value={timeOfDay} onChange={(e) => setTimeOfDay(e.target.value)}>
              <option value="day">Day</option>
              <option value="evening">Evening</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 mb-3">Options</label>
            <div className="flex flex-wrap gap-3">
              <Switch label="Online" checked={online} onChange={setOnline} />
              <Switch label="Hybrid" checked={hybrid} onChange={setHybrid} />
              <Switch label="Flexible" checked={flexible} onChange={setFlexible} />
              <Switch label="Distance learning" checked={distanceLearning} onChange={setDistanceLearning} />
              <Switch label="Full-time" checked={durationFullTime} onChange={setDurationFullTime} />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Provider & Location</h3>
          <p className="text-sm text-gray-500">Information about the program provider and location</p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Provider name <span className="text-red-500">*</span>
            </label>
            <Input value={providerName} onChange={(e) => setProviderName(e.target.value)} required placeholder="e.g., University Name" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Provider type <span className="text-red-500">*</span>
            </label>
            <Select value={providerType} onChange={(e) => setProviderType(e.target.value)} required>
              <option value="university">University</option>
              <option value="polytechnic">Polytechnic</option>
              <option value="training_center">Training center</option>
              <option value="private">Private</option>
              <option value="public">Public</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Website</label>
            <Input value={providerWebsite} onChange={(e) => setProviderWebsite(e.target.value)} placeholder="https://" />
          </div>
        </div>
        <div className="grid md:grid-cols-4 gap-5 pt-6 border-t border-gray-100">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Municipality <span className="text-red-500">*</span>
            </label>
            <Input value={municipality} onChange={(e) => setMunicipality(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              County <span className="text-red-500">*</span>
            </label>
            <Input value={county} onChange={(e) => setCounty(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Region <span className="text-red-500">*</span>
            </label>
            <Input value={region} onChange={(e) => setRegion(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Address</label>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address" />
          </div>
        </div>
        <div className="space-y-1.5 pt-6 border-t border-gray-100">
          <label className="block text-sm font-medium text-gray-700">Accreditation</label>
          <Textarea rows={2} value={providerAccreditation} onChange={(e) => setProviderAccreditation(e.target.value)} placeholder="Separate with commas" />
        </div>
      </section>

      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Cost & Availability</h3>
          <p className="text-sm text-gray-500">Set pricing and availability options</p>
        </div>
        <div className="grid md:grid-cols-4 gap-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Tuition</label>
            <Input type="number" min="0" value={tuition} onChange={(e) => setTuition(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Currency</label>
            <Input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="SEK" />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 mb-3">Options</label>
            <div className="flex flex-wrap gap-3">
              <Switch label="Free" checked={isFree} onChange={setIsFree} />
              <Switch label="Scholarship" checked={scholarship} onChange={setScholarship} />
              <Switch label="Student aid available" checked={studentAid} onChange={setStudentAid} />
            </div>
          </div>
        </div>
        <div className="space-y-4 pt-6 border-t border-gray-100">
          <div className="pb-1">
            <h4 className="text-lg font-semibold text-gray-900 mb-1">Financing and Support</h4>
            <p className="text-sm text-gray-500">Select financing and support options available for this program</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Switch label="Education is free of charge" checked={financingFree} onChange={setFinancingFree} />
            <Switch label="Qualifies for student aid (CSN)" checked={financingStudentAid} onChange={setFinancingStudentAid} />
            <Switch label="Qualifies for transitional study support (CSN)" checked={financingTransitionalSupport} onChange={setFinancingTransitionalSupport} />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-5 pt-6 border-t border-gray-100">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Status</label>
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="draft">Draft</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 mb-3">Availability</label>
            <Switch label="Open for applications" checked={open} onChange={setOpen} />
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Requirements & Structure</h3>
          <p className="text-sm text-gray-500">Define prerequisites and course structure</p>
        </div>
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Requirements</label>
            <Textarea rows={4} value={requirementsText} onChange={(e) => setRequirementsText(e.target.value)} placeholder="Enter detailed requirements for applicants..." />
            <p className="text-xs text-gray-500 mt-1.5">Describe the prerequisites and requirements needed to apply</p>
          </div>
          <div className="space-y-1.5 pt-6 border-t border-gray-100">
            <label className="block text-sm font-medium text-gray-700">Requirements Link</label>
            <Input value={fullRequirementsLink} onChange={(e) => setFullRequirementsLink(e.target.value)} placeholder="https://example.com/requirements" />
            <p className="text-xs text-gray-500 mt-1.5">Link to full requirements documentation</p>
          </div>
          <div className="space-y-1.5 pt-6 border-t border-gray-100">
            <label className="block text-sm font-medium text-gray-700">Course Structure</label>
            <Textarea rows={4} value={courseStructureDetails} onChange={(e) => setCourseStructureDetails(e.target.value)} placeholder="Describe the course structure, modules, curriculum, and learning path..." />
            <p className="text-xs text-gray-500 mt-1.5">Detailed breakdown of course modules and structure</p>
          </div>
        </div>
      </section>

      {initial?.id && (
        <section className="space-y-5">
          <div className="pb-2">
            <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Application Cycles & Scholarships</h3>
            <p className="text-sm text-gray-500">Manage application cycles and scholarship options</p>
          </div>
          <div className="space-y-4">
            <div className="p-5 border border-gray-200 rounded-lg bg-gray-50/50">
              <ApplicationCyclesManager courseId={initial.id} />
            </div>
            <div className="p-5 border border-gray-200 rounded-lg bg-gray-50/50">
              <ScholarshipManager courseId={initial.id} />
            </div>
          </div>
        </section>
      )}

      <section className="space-y-5">
        <div className="pb-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Contact Information</h3>
          <p className="text-sm text-gray-500">Contact details for program inquiries</p>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Contact email</label>
            <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="contact@example.com" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Contact phone</label>
            <Input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+46 123 456 789" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Contact website</label>
            <Input value={contactWebsite} onChange={(e) => setContactWebsite(e.target.value)} placeholder="https://" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Contact address</label>
            <Input value={contactAddress} onChange={(e) => setContactAddress(e.target.value)} placeholder="Street address" />
          </div>
        </div>
      </section>

      <div className="flex justify-end gap-3 pt-8 border-t border-gray-100">
        <button 
          type="button" 
          onClick={onCancel} 
          disabled={submitting}
          className="px-6 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button 
          type="submit" 
          disabled={submitting}
          className="px-6 py-2.5 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? 'Saving...' : 'Save Program'}
        </button>
      </div>
    </form>
  )
}


