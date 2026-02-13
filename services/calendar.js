/**
 * Calendar Integration Service
 * Handles calendar integration for interviews and events
 * 
 * This service provides functions to:
 * - Generate calendar links (Google Calendar, Outlook, iCal)
 * - Export events to calendar format
 * - Check for scheduling conflicts (future enhancement)
 */

/**
 * Generate Google Calendar link
 */
export function generateGoogleCalendarLink(event) {
  const { title, description, startDate, endDate, location } = event
  
  const formatDate = (date) => {
    return new Date(date).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title || 'Interview',
    dates: `${formatDate(startDate)}/${formatDate(endDate || startDate)}`,
    details: description || '',
    location: location || '',
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/**
 * Generate Outlook Calendar link
 */
export function generateOutlookCalendarLink(event) {
  const { title, description, startDate, endDate, location } = event
  
  const params = new URLSearchParams({
    subject: title || 'Interview',
    startdt: new Date(startDate).toISOString(),
    enddt: new Date(endDate || startDate).toISOString(),
    body: description || '',
    location: location || '',
  })

  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`
}

/**
 * Generate iCal file content
 */
export function generateICalFile(event) {
  const { title, description, startDate, endDate, location, uid } = event
  
  const formatDate = (date) => {
    return new Date(date).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  }

  const ical = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Taleema School Dashboard//EN',
    'BEGIN:VEVENT',
    `UID:${uid || `interview-${Date.now()}`}`,
    `DTSTART:${formatDate(startDate)}`,
    `DTEND:${formatDate(endDate || startDate)}`,
    `SUMMARY:${title || 'Interview'}`,
    `DESCRIPTION:${(description || '').replace(/\n/g, '\\n')}`,
    `LOCATION:${location || ''}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  return ical
}

/**
 * Download iCal file
 */
export function downloadICalFile(event, filename = 'interview.ics') {
  const icalContent = generateICalFile(event)
  const blob = new Blob([icalContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Generate calendar event from interview data
 */
export function createCalendarEventFromInterview(application, interviewData) {
  const interviewDate = new Date(interviewData.interview_date || application.interview_date)
  const endDate = new Date(interviewDate)
  endDate.setHours(endDate.getHours() + 1) // Default 1 hour duration

  return {
    title: `Interview - ${application.courses?.title || 'Program'}`,
    description: `Interview with ${application.student_name || 'Applicant'}\n\n${interviewData.interview_notes || application.interview_notes || ''}`,
    startDate: interviewDate,
    endDate: endDate,
    location: interviewData.interview_location || application.interview_location || '',
    uid: `interview-${application.id}-${interviewDate.getTime()}`,
  }
}

/**
 * Get calendar links for an interview
 */
export function getInterviewCalendarLinks(application, interviewData) {
  const event = createCalendarEventFromInterview(application, interviewData)
  
  return {
    google: generateGoogleCalendarLink(event),
    outlook: generateOutlookCalendarLink(event),
    download: () => downloadICalFile(event, `interview-${application.id}.ics`),
  }
}

