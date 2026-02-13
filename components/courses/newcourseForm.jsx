'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import Select from '@/components/ui/Select'
import Switch from '@/components/ui/Switch'

export default function NewCourseForm() {
  const router = useRouter()
  const { schoolId } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  // Basic info
  const [title, setTitle] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [shortDesc, setShortDesc] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [subcategory, setSubcategory] = useState('')
  const [tags, setTags] = useState('')
  const [level, setLevel] = useState('mixed')
  const [difficultyScore, setDifficultyScore] = useState('5')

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
  const [distanceLearning, setDistanceLearning] = useState(false)
  const [durationFullTime, setDurationFullTime] = useState(false)

  // Provider & location
  const [providerName, setProviderName] = useState('')
  const [providerType, setProviderType] = useState('university')
  const [providerWebsite, setProviderWebsite] = useState('')
  const [municipality, setMunicipality] = useState('')
  const [county, setCounty] = useState('')
  const [region, setRegion] = useState('')
  const [address, setAddress] = useState('')
  const [providerAccreditation, setProviderAccreditation] = useState('')

  // Cost & availability
  const [tuition, setTuition] = useState('0')
  const [currency, setCurrency] = useState('SEK')
  const [isFree, setIsFree] = useState(false)
  const [scholarship, setScholarship] = useState(false)
  const [studentAid, setStudentAid] = useState(false)
  const [status, setStatus] = useState('active')

  // Additional fields
  const [prerequisites, setPrerequisites] = useState('')
  const [careerPaths, setCareerPaths] = useState('')
  const [skills, setSkills] = useState('')
  const [requirementsText, setRequirementsText] = useState('')
  const [fullRequirementsLink, setFullRequirementsLink] = useState('')
  const [courseStructureDetails, setCourseStructureDetails] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactWebsite, setContactWebsite] = useState('')
  const [contactAddress, setContactAddress] = useState('')

  // New fields: Course Benefits, Learning Outcomes, Job Opportunities, Job Roles, Financing
  const [aboutCourseBenefits, setAboutCourseBenefits] = useState('')
  const [learningOutcomes, setLearningOutcomes] = useState('')
  const [jobOpportunitiesDescription, setJobOpportunitiesDescription] = useState('')
  const [jobOpportunitiesCallout, setJobOpportunitiesCallout] = useState('')
  const [jobRoles, setJobRoles] = useState('')
  const [financingFree, setFinancingFree] = useState(false)
  const [financingStudentAid, setFinancingStudentAid] = useState(false)
  const [financingTransitionalSupport, setFinancingTransitionalSupport] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Simple course data - no validations, just all fields
      const courseData = {
        school_id: schoolId,
        title: title || 'Untitled Course',
        course_code: courseCode || null,
        short_description: shortDesc || 'No description',
        description: description || null,
        category: category || 'General',
        subcategory: subcategory || null,
        tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        level: level || 'mixed',
        duration_weeks: Number(weeks) || 0,
        duration_hours: Number(hours) || 0,
        duration_full_time: durationFullTime || false,
        credits: Number(credits) || 0,
        prerequisites: prerequisites ? prerequisites.split(',').map((p) => p.trim()).filter(Boolean) : [],
        provider_name: providerName || 'Unknown Provider',
        provider_type: providerType || 'other',
        provider_website: providerWebsite || null,
        provider_accreditation: providerAccreditation ? providerAccreditation.split(',').map((a) => a.trim()).filter(Boolean) : [],
        municipality: municipality || null,
        county: county || null,
        region: region || null,
        address: address || null,
        online: online || false,
        hybrid: hybrid || false,
        flexible: flexible || false,
        pace_percentage: Number(pace) || 100,
        distance_learning: distanceLearning || false,
        time_of_day: timeOfDay || 'day',
        career_paths: careerPaths ? careerPaths.split(',').map((p) => p.trim()).filter(Boolean) : [],
        skills: skills ? skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
        tuition: isFree ? 0 : (parseFloat(tuition) || 0),
        currency: currency || 'SEK',
        free: isFree || false,
        scholarship: scholarship || false,
        student_aid_available: studentAid || false,
        start_date: startDate || null,
        end_date: endDate || null,
        application_deadline: deadline || null,
        difficulty_score: Number(difficultyScore) || 5,
        status: status || 'active',
        requirements_text: requirementsText || null,
        full_requirements_link: fullRequirementsLink || null,
        course_structure_details: courseStructureDetails || null,
        contact_email: contactEmail || null,
        contact_phone: contactPhone || null,
        contact_website: contactWebsite || null,
        contact_address: contactAddress || null,
        about_course_benefits: aboutCourseBenefits ? aboutCourseBenefits.split('\n').map(b => b.trim()).filter(Boolean) : [],
        learning_outcomes: learningOutcomes ? learningOutcomes.split('\n').map(o => o.trim()).filter(Boolean) : [],
        job_opportunities_description: jobOpportunitiesDescription || null,
        job_opportunities_callout: jobOpportunitiesCallout || null,
        job_roles: jobRoles ? jobRoles.split('\n').map(line => {
          if (!line) return null
          const parts = line.split('|')
          if (parts.length >= 2) {
            return { title: parts[0].trim(), description: parts.slice(1).join('|').trim() }
          } else if (parts.length === 1) {
            return { title: parts[0].trim(), description: '' }
          }
          return null
        }).filter(Boolean) : [],
        financing_free: financingFree || false,
        financing_student_aid: financingStudentAid || false,
        financing_transitional_support: financingTransitionalSupport || false,
      }

      // Use API route for faster server-side insert (bypasses RLS delays)
      const response = await fetch('/api/courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(courseData),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create course')
      }

      // Success - redirect back to courses list
      router.push('/courses2')
    } catch (err) {
      console.error('Error creating course:', err)
      setError(err.message || 'Failed to create course')
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">New Course</h1>
        <p className="text-slate-600">Create a new course (simple registration)</p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚠️</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-10 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <section className="space-y-5">
          <div className="pb-2">
            <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Basic Information</h3>
            <p className="text-sm text-gray-500">Enter the essential details about your course</p>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Title</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Course title" />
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
              <label className="block text-sm font-medium text-gray-700">Short description</label>
              <Textarea rows={3} value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} placeholder="A brief overview that will appear in listings..." />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Full description</label>
              <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Comprehensive description of the course content, objectives, and outcomes..." />
            </div>
          </div>
          <div className="grid md:grid-cols-4 gap-5 pt-6 border-t border-gray-100">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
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
              <Textarea rows={2} value={prerequisites} onChange={(e) => setPrerequisites(e.target.value)} placeholder="Separate with commas" />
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
                placeholder="Enter one benefit per line" 
              />
              <p className="text-xs text-gray-500 mt-1.5">Enter one benefit per line</p>
            </div>
            <div className="space-y-1.5 pt-6 border-t border-gray-100">
              <label className="block text-sm font-medium text-gray-700">Learning Outcomes</label>
              <Textarea 
                rows={5} 
                value={learningOutcomes} 
                onChange={(e) => setLearningOutcomes(e.target.value)} 
                placeholder="Enter one outcome per line" 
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
                placeholder="Describe the job opportunities available to graduates of this course..." 
              />
            </div>
            <div className="space-y-1.5 pt-6 border-t border-gray-100">
              <label className="block text-sm font-medium text-gray-700">Job Opportunities Callout</label>
              <Textarea 
                rows={3} 
                value={jobOpportunitiesCallout} 
                onChange={(e) => setJobOpportunitiesCallout(e.target.value)} 
                placeholder="Enter a highlighted callout or key message about job opportunities..." 
              />
            </div>
            <div className="space-y-1.5 pt-6 border-t border-gray-100">
              <label className="block text-sm font-medium text-gray-700">Job Roles</label>
              <Textarea 
                rows={6} 
                value={jobRoles} 
                onChange={(e) => setJobRoles(e.target.value)} 
                placeholder="Format: Title|Description (one role per line)" 
              />
              <p className="text-xs text-gray-500 mt-1.5">Format: Title|Description (one role per line)</p>
            </div>
          </div>
        </section>

        <section className="space-y-5">
          <div className="pb-2">
            <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Delivery & Schedule</h3>
            <p className="text-sm text-gray-500">Configure how and when the course is delivered</p>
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
            <p className="text-sm text-gray-500">Information about the course provider and location</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Provider name</label>
              <Input value={providerName} onChange={(e) => setProviderName(e.target.value)} placeholder="e.g., University Name" />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Provider type</label>
              <Select value={providerType} onChange={(e) => setProviderType(e.target.value)}>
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
              <label className="block text-sm font-medium text-gray-700">Municipality</label>
              <Input value={municipality} onChange={(e) => setMunicipality(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">County</label>
              <Input value={county} onChange={(e) => setCounty(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Region</label>
              <Input value={region} onChange={(e) => setRegion(e.target.value)} />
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
              <Input type="number" min="0" value={tuition} onChange={(e) => setTuition(e.target.value)} disabled={isFree} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Currency</label>
              <Input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="SEK" disabled={isFree} />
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
              <p className="text-sm text-gray-500">Select financing and support options available for this course</p>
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
            </div>
            <div className="space-y-1.5 pt-6 border-t border-gray-100">
              <label className="block text-sm font-medium text-gray-700">Requirements Link</label>
              <Input value={fullRequirementsLink} onChange={(e) => setFullRequirementsLink(e.target.value)} placeholder="https://example.com/requirements" />
            </div>
            <div className="space-y-1.5 pt-6 border-t border-gray-100">
              <label className="block text-sm font-medium text-gray-700">Course Structure</label>
              <Textarea rows={4} value={courseStructureDetails} onChange={(e) => setCourseStructureDetails(e.target.value)} placeholder="Describe the course structure, modules, curriculum, and learning path..." />
            </div>
          </div>
        </section>

        <section className="space-y-5">
          <div className="pb-2">
            <h3 className="text-xl font-semibold text-gray-900 mb-1.5">Contact Information</h3>
            <p className="text-sm text-gray-500">Contact details for course inquiries</p>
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
            onClick={() => router.push('/courses2')} 
            disabled={loading}
            className="px-6 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            disabled={loading}
            className="px-6 py-2.5 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create Course'}
          </button>
        </div>
      </form>
    </div>
  )
}
