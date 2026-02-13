import { cleanXMLTags } from '@/utils/strings'

export function mapLevel(level) {
  const v = String(level || '').toLowerCase()
  if (v.includes('begin')) return 'beginner'
  if (v.includes('inter')) return 'intermediate'
  if (v.includes('adv')) return 'advanced'
  return 'mixed'
}

export function mapProviderType(name) {
  const n = String(name || '').toLowerCase()
  if (n.includes('university')) return 'university'
  if (n.includes('polytechnic') || n.includes('institute')) return 'polytechnic'
  if (n.includes('college') || n.includes('training')) return 'training_center'
  return 'other'
}

export function mapSwedishProgramToCourse(swedishProgram, helpers) {
  const {
    cleanTitle,
    cleanShortDesc,
    cleanDescription,
    categoryKey,
    subcategory = '',
    tags = [],
    skills = [],
    duration = { weeks: 0, hours: 0 },
    cleanProvider,
    cleanMunicipality = null,
    cleanCounty = null,
    cleanRegion = null,
    categoryLabel = '',
  } = helpers || {}

  const course = {
    title: cleanTitle,
    short_description: cleanShortDesc,
    description: cleanDescription || cleanShortDesc,
    category: categoryKey,
    subcategory: subcategory.substring(0, 100) || null,
    tags: tags.length > 0 ? tags : [categoryLabel],
    level: mapLevel(swedishProgram?.education?.level),
    duration_weeks: duration.weeks,
    duration_hours: duration.hours,
    duration_full_time: (duration.hours || 0) >= 400,
    credits: swedishProgram?.education?.credits || 0,
    prerequisites: [],
    provider_name: cleanProvider,
    provider_type: mapProviderType(cleanProvider),
    provider_website: swedishProgram?.url || null,
    provider_accreditation: [],
    municipality: cleanMunicipality,
    county: cleanCounty,
    region: cleanRegion,
    address: swedishProgram?.location?.address ? cleanXMLTags(swedishProgram.location.address) : null,
    coordinates_lat: null,
    coordinates_lng: null,
    online: false,
    hybrid: false,
    career_paths: [],
    skills: skills.length > 0 ? skills : [categoryLabel],
    tuition: 0,
    currency: 'SEK',
    free: true,
    scholarship: false,
    start_date: swedishProgram?.schedule?.semesterStartFrom || null,
    end_date: swedishProgram?.schedule?.semesterEndTo || null,
    application_deadline: swedishProgram?.schedule?.applicationDeadline || null,
    flexible: false,
    difficulty_score: 5,
    relevance_scores: {},
    career_goal_relevance: {},
    keywords: tags,
    status: 'active',
    requirements_text: swedishProgram?.requirements?.text ? cleanXMLTags(swedishProgram.requirements.text) : null,
    full_requirements_link: swedishProgram?.requirements?.fullRequirementsLink || null,
    course_structure_details: null,
    contact_email: null,
    contact_phone: null,
    contact_website: swedishProgram?.url || null,
    contact_address: null,
    pace_percentage: swedishProgram?.education?.paceOfStudy || 100,
    distance_learning: swedishProgram?.education?.distance || false,
    time_of_day: 'day',
    student_aid_available: true,
  }
  return course
}







