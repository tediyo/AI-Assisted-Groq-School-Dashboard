'use client'

import { useState, useEffect } from 'react'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import Select from '@/components/ui/Select'

export default function InterviewScheduler({ application, onSchedule, onCancel }) {
  const [interviewDate, setInterviewDate] = useState('')
  const [interviewTime, setInterviewTime] = useState('')
  const [interviewType, setInterviewType] = useState('online')
  const [interviewLocation, setInterviewLocation] = useState('')
  const [interviewNotes, setInterviewNotes] = useState('')
  const [scheduling, setScheduling] = useState(false)

  // Reset state when application changes
  useEffect(() => {
    if (application) {
      if (application.interview_date) {
        const date = new Date(application.interview_date)
        setInterviewDate(date.toISOString().split('T')[0])
        setInterviewTime(date.toTimeString().slice(0, 5))
      } else {
        setInterviewDate('')
        setInterviewTime('')
      }
      setInterviewType(application.interview_type || 'online')
      setInterviewLocation(application.interview_location || '')
      setInterviewNotes(application.interview_notes || '')
    }
  }, [application?.id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!interviewDate || !interviewTime) {
      alert('Please provide both date and time')
      return
    }

    setScheduling(true)
    try {
      const interviewDateTime = new Date(`${interviewDate}T${interviewTime}`).toISOString()
      
      await onSchedule({
        interview_date: interviewDateTime,
        interview_type: interviewType,
        interview_location: interviewLocation || null,
        interview_notes: interviewNotes || null,
      })
    } catch (error) {
      console.error('Error scheduling interview:', error)
      alert('Failed to schedule interview: ' + error.message)
    } finally {
      setScheduling(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Interview Date <span className="text-red-500">*</span>
          </label>
          <Input
            type="date"
            value={interviewDate}
            onChange={(e) => setInterviewDate(e.target.value)}
            required
            min={new Date().toISOString().split('T')[0]}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Interview Time <span className="text-red-500">*</span>
          </label>
          <Input
            type="time"
            value={interviewTime}
            onChange={(e) => setInterviewTime(e.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Interview Type
        </label>
        <Select value={interviewType} onChange={(e) => setInterviewType(e.target.value)}>
          <option value="online">Online</option>
          <option value="in_person">In Person</option>
          <option value="phone">Phone</option>
        </Select>
      </div>

      {interviewType === 'in_person' && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Location
          </label>
          <Input
            value={interviewLocation}
            onChange={(e) => setInterviewLocation(e.target.value)}
            placeholder="Interview location address"
          />
        </div>
      )}

      {interviewType === 'online' && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Meeting Link
          </label>
          <Input
            value={interviewLocation}
            onChange={(e) => setInterviewLocation(e.target.value)}
            placeholder="Zoom, Google Meet, or other video link"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Notes (optional)
        </label>
        <Textarea
          rows={3}
          value={interviewNotes}
          onChange={(e) => setInterviewNotes(e.target.value)}
          placeholder="Additional notes for the interviewer..."
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={scheduling || !interviewDate || !interviewTime}
          className="flex-1 rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {scheduling ? 'Scheduling...' : 'Schedule Interview'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={scheduling}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

