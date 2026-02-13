'use client'

import { useState, useEffect } from 'react'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { getApplicationCycles, createApplicationCycle, updateApplicationCycle, deleteApplicationCycle } from '@/services/applicationCycles'

export default function ApplicationCyclesManager({ courseId, onCyclesChange }) {
  const [cycles, setCycles] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingCycle, setEditingCycle] = useState(null)
  const [showForm, setShowForm] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [cycleCode, setCycleCode] = useState('')
  const [description, setDescription] = useState('')
  const [applicationStartDate, setApplicationStartDate] = useState('')
  const [applicationDeadline, setApplicationDeadline] = useState('')
  const [decisionDate, setDecisionDate] = useState('')
  const [enrollmentDeadline, setEnrollmentDeadline] = useState('')
  const [totalSeats, setTotalSeats] = useState('0')
  const [reservedSeats, setReservedSeats] = useState('0')
  const [status, setStatus] = useState('upcoming')

  useEffect(() => {
    if (courseId) {
      loadCycles()
    }
  }, [courseId])

  const loadCycles = async () => {
    setLoading(true)
    try {
      const data = await getApplicationCycles(courseId)
      setCycles(data)
      if (onCyclesChange) {
        onCyclesChange(data)
      }
    } catch (error) {
      console.error('Error loading cycles:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (cycle) => {
    setEditingCycle(cycle)
    setName(cycle.name || '')
    setCycleCode(cycle.cycle_code || '')
    setDescription(cycle.description || '')
    setApplicationStartDate(cycle.application_start_date || '')
    setApplicationDeadline(cycle.application_deadline || '')
    setDecisionDate(cycle.decision_date || '')
    setEnrollmentDeadline(cycle.enrollment_deadline || '')
    setTotalSeats(String(cycle.total_seats || 0))
    setReservedSeats(String(cycle.reserved_seats || 0))
    setStatus(cycle.status || 'upcoming')
    setShowForm(true)
  }

  const handleNew = () => {
    setEditingCycle(null)
    setName('')
    setCycleCode('')
    setDescription('')
    setApplicationStartDate('')
    setApplicationDeadline('')
    setDecisionDate('')
    setEnrollmentDeadline('')
    setTotalSeats('0')
    setReservedSeats('0')
    setStatus('upcoming')
    setShowForm(true)
  }

  const handleSave = async () => {
    try {
      const cycleData = {
        name: name.trim(),
        cycle_code: cycleCode.trim() || null,
        description: description.trim() || null,
        application_start_date: applicationStartDate || null,
        application_deadline: applicationDeadline,
        decision_date: decisionDate || null,
        enrollment_deadline: enrollmentDeadline || null,
        total_seats: Number(totalSeats) || 0,
        reserved_seats: Number(reservedSeats) || 0,
        status,
      }

      if (editingCycle) {
        await updateApplicationCycle(editingCycle.id, cycleData)
      } else {
        await createApplicationCycle(courseId, cycleData)
      }

      setShowForm(false)
      setEditingCycle(null)
      await loadCycles()
    } catch (error) {
      console.error('Error saving cycle:', error)
      alert(error.message || 'Failed to save cycle')
    }
  }

  const handleDelete = async (cycleId) => {
    if (!confirm('Are you sure you want to delete this application cycle?')) {
      return
    }

    try {
      await deleteApplicationCycle(cycleId)
      await loadCycles()
    } catch (error) {
      console.error('Error deleting cycle:', error)
      alert(error.message || 'Failed to delete cycle')
    }
  }

  const getStatusColor = (status) => {
    const colors = {
      upcoming: 'bg-blue-100 text-blue-800',
      open: 'bg-emerald-100 text-emerald-800',
      closed: 'bg-slate-100 text-slate-800',
      completed: 'bg-indigo-100 text-indigo-800',
      cancelled: 'bg-red-100 text-red-800',
    }
    return colors[status] || colors.upcoming
  }

  if (loading) {
    return <div className="text-sm text-slate-600">Loading cycles...</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-900">Application Cycles</h4>
        <button
          onClick={handleNew}
          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
        >
          + Add Cycle
        </button>
      </div>

      {cycles.length === 0 ? (
        <div className="text-sm text-slate-500 italic">No application cycles defined. Add one to get started.</div>
      ) : (
        <div className="space-y-2">
          {cycles.map((cycle) => {
            const deadline = cycle.application_deadline ? new Date(cycle.application_deadline) : null
            const isPassed = deadline && deadline < new Date()
            const daysLeft = deadline ? Math.ceil((deadline - new Date()) / (1000 * 60 * 60 * 24)) : null

            return (
              <div
                key={cycle.id}
                className="p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-slate-900">{cycle.name}</span>
                      {cycle.cycle_code && (
                        <span className="text-xs text-slate-500">({cycle.cycle_code})</span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(cycle.status)}`}>
                        {cycle.status}
                      </span>
                    </div>
                    {cycle.description && (
                      <div className="text-xs text-slate-600 mb-2">{cycle.description}</div>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-slate-600">
                      <div>
                        <span className="font-medium">Deadline:</span>{' '}
                        {deadline ? (
                          <span className={isPassed ? 'text-red-600' : daysLeft <= 7 ? 'text-amber-600' : ''}>
                            {deadline.toLocaleDateString()}
                            {!isPassed && daysLeft !== null && ` (${daysLeft}d left)`}
                          </span>
                        ) : (
                          'Not set'
                        )}
                      </div>
                      <div>
                        <span className="font-medium">Seats:</span> {cycle.total_seats || 0}
                      </div>
                      <div>
                        <span className="font-medium">Reserved:</span> {cycle.reserved_seats || 0}
                      </div>
                      <div>
                        <span className="font-medium">Available:</span>{' '}
                        {Math.max(0, (cycle.total_seats || 0) - (cycle.reserved_seats || 0))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => handleEdit(cycle)}
                      className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 text-xs hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(cycle.id)}
                      className="px-2 py-1 rounded border border-red-300 bg-white text-red-600 text-xs hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-slate-200/50">
            {/* Header */}
            <div className="flex-shrink-0 bg-slate-900 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">📅</span>
                <h3 className="text-lg font-semibold text-white">
                  {editingCycle ? 'Edit Application Cycle' : 'New Application Cycle'}
                </h3>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="text-white/80 hover:text-white rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-sm font-medium transition-colors"
              >
                ✕ Close
              </button>
            </div>

            {/* Form Content */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-6 space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">ℹ️</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Basic Information</h4>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Cycle Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Fall 2024"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Cycle Code</label>
                      <Input
                        value={cycleCode}
                        onChange={(e) => setCycleCode(e.target.value)}
                        placeholder="e.g., FALL2024"
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                    <Textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Brief description of this application cycle..."
                      className="w-full"
                    />
                  </div>
                </div>

                {/* Important Dates */}
                <div className="border-t border-slate-200 pt-6 space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">📅</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Important Dates</h4>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Application Start Date</label>
                      <Input
                        type="date"
                        value={applicationStartDate}
                        onChange={(e) => setApplicationStartDate(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Application Deadline <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="date"
                        value={applicationDeadline}
                        onChange={(e) => setApplicationDeadline(e.target.value)}
                        className="w-full"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Decision Date</label>
                      <Input
                        type="date"
                        value={decisionDate}
                        onChange={(e) => setDecisionDate(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Enrollment Deadline</label>
                      <Input
                        type="date"
                        value={enrollmentDeadline}
                        onChange={(e) => setEnrollmentDeadline(e.target.value)}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Capacity & Status */}
                <div className="border-t border-slate-200 pt-6 space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">📊</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Capacity & Status</h4>
                  </div>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Total Seats</label>
                      <Input
                        type="number"
                        min="0"
                        value={totalSeats}
                        onChange={(e) => setTotalSeats(e.target.value)}
                        className="w-full"
                        placeholder="0"
                      />
                      <p className="text-xs text-slate-500 mt-1">Total capacity for this cycle</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Reserved Seats</label>
                      <Input
                        type="number"
                        min="0"
                        value={reservedSeats}
                        onChange={(e) => setReservedSeats(e.target.value)}
                        className="w-full"
                        placeholder="0"
                      />
                      <p className="text-xs text-slate-500 mt-1">Seats reserved for scholarships/quotas</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                      <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full">
                        <option value="upcoming">Upcoming</option>
                        <option value="open">Open</option>
                        <option value="closed">Closed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex-shrink-0 border-t border-slate-200 bg-slate-50 px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setShowForm(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 hover:border-slate-400 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!name || !applicationDeadline}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingCycle ? 'Update Cycle' : 'Create Cycle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

