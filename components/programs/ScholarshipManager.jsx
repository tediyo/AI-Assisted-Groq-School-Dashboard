'use client'

import { useState, useEffect } from 'react'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import Switch from '@/components/ui/Switch'
import { getScholarships, createScholarship, updateScholarship, deleteScholarship } from '@/services/scholarships'

export default function ScholarshipManager({ courseId, onScholarshipsChange }) {
  const [scholarships, setScholarships] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingScholarship, setEditingScholarship] = useState(null)
  const [showForm, setShowForm] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [scholarshipCode, setScholarshipCode] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('merit')
  const [amount, setAmount] = useState('0')
  const [currency, setCurrency] = useState('SEK')
  const [percentage, setPercentage] = useState('')
  const [coversFullTuition, setCoversFullTuition] = useState(false)
  const [renewable, setRenewable] = useState(false)
  const [renewalConditions, setRenewalConditions] = useState('')
  const [totalAvailable, setTotalAvailable] = useState('0')
  const [reservedSeats, setReservedSeats] = useState('0')
  const [minGpa, setMinGpa] = useState('')
  const [applicationStartDate, setApplicationStartDate] = useState('')
  const [applicationDeadline, setApplicationDeadline] = useState('')
  const [awardDate, setAwardDate] = useState('')
  const [status, setStatus] = useState('active')

  useEffect(() => {
    if (courseId) {
      loadScholarships()
    }
  }, [courseId])

  const loadScholarships = async () => {
    setLoading(true)
    try {
      const data = await getScholarships(courseId)
      setScholarships(data)
      if (onScholarshipsChange) {
        onScholarshipsChange(data)
      }
    } catch (error) {
      console.error('Error loading scholarships:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (scholarship) => {
    setEditingScholarship(scholarship)
    setName(scholarship.name || '')
    setScholarshipCode(scholarship.scholarship_code || '')
    setDescription(scholarship.description || '')
    setType(scholarship.type || 'merit')
    setAmount(String(scholarship.amount || 0))
    setCurrency(scholarship.currency || 'SEK')
    setPercentage(scholarship.percentage ? String(scholarship.percentage) : '')
    setCoversFullTuition(scholarship.covers_full_tuition || false)
    setRenewable(scholarship.renewable || false)
    setRenewalConditions(scholarship.renewal_conditions || '')
    setTotalAvailable(String(scholarship.total_available || 0))
    setReservedSeats(String(scholarship.reserved_seats || 0))
    setMinGpa(scholarship.min_gpa ? String(scholarship.min_gpa) : '')
    setApplicationStartDate(scholarship.application_start_date || '')
    setApplicationDeadline(scholarship.application_deadline || '')
    setAwardDate(scholarship.award_date || '')
    setStatus(scholarship.status || 'active')
    setShowForm(true)
  }

  const handleNew = () => {
    setEditingScholarship(null)
    setName('')
    setScholarshipCode('')
    setDescription('')
    setType('merit')
    setAmount('0')
    setCurrency('SEK')
    setPercentage('')
    setCoversFullTuition(false)
    setRenewable(false)
    setRenewalConditions('')
    setTotalAvailable('0')
    setReservedSeats('0')
    setMinGpa('')
    setApplicationStartDate('')
    setApplicationDeadline('')
    setAwardDate('')
    setStatus('active')
    setShowForm(true)
  }

  const handleSave = async () => {
    try {
      const scholarshipData = {
        name: name.trim(),
        scholarship_code: scholarshipCode.trim() || null,
        description: description.trim() || null,
        type,
        amount: Number(amount) || 0,
        currency,
        percentage: percentage ? Number(percentage) : null,
        covers_full_tuition: coversFullTuition,
        renewable,
        renewal_conditions: renewalConditions.trim() || null,
        total_available: Number(totalAvailable) || 0,
        reserved_seats: Number(reservedSeats) || 0,
        min_gpa: minGpa ? Number(minGpa) : null,
        application_start_date: applicationStartDate || null,
        application_deadline: applicationDeadline,
        award_date: awardDate || null,
        status,
      }

      if (editingScholarship) {
        await updateScholarship(editingScholarship.id, scholarshipData)
      } else {
        await createScholarship(courseId, scholarshipData)
      }

      setShowForm(false)
      setEditingScholarship(null)
      await loadScholarships()
    } catch (error) {
      console.error('Error saving scholarship:', error)
      alert(error.message || 'Failed to save scholarship')
    }
  }

  const handleDelete = async (scholarshipId) => {
    if (!confirm('Are you sure you want to delete this scholarship?')) {
      return
    }

    try {
      await deleteScholarship(scholarshipId)
      await loadScholarships()
    } catch (error) {
      console.error('Error deleting scholarship:', error)
      alert(error.message || 'Failed to delete scholarship')
    }
  }

  const getTypeLabel = (type) => {
    const labels = {
      merit: 'Merit-Based',
      need_based: 'Need-Based',
      athletic: 'Athletic',
      diversity: 'Diversity',
      academic: 'Academic',
      community_service: 'Community Service',
      other: 'Other',
    }
    return labels[type] || type
  }

  const getStatusColor = (status) => {
    const colors = {
      active: 'bg-emerald-100 text-emerald-800',
      closed: 'bg-slate-100 text-slate-800',
      suspended: 'bg-amber-100 text-amber-800',
      completed: 'bg-indigo-100 text-indigo-800',
    }
    return colors[status] || colors.active
  }

  if (loading) {
    return <div className="text-sm text-slate-600">Loading scholarships...</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-900">Scholarships</h4>
        <button
          onClick={handleNew}
          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
        >
          + Add Scholarship
        </button>
      </div>

      {scholarships.length === 0 ? (
        <div className="text-sm text-slate-500 italic">No scholarships defined. Add one to get started.</div>
      ) : (
        <div className="space-y-2">
          {scholarships.map((scholarship) => {
            const available = Math.max(0, (scholarship.total_available || 0) - (scholarship.awarded_count || 0))
            const utilization = scholarship.total_available > 0
              ? ((scholarship.awarded_count || 0) / scholarship.total_available) * 100
              : 0

            return (
              <div
                key={scholarship.id}
                className="p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-slate-900">{scholarship.name}</span>
                      {scholarship.scholarship_code && (
                        <span className="text-xs text-slate-500">({scholarship.scholarship_code})</span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(scholarship.status)}`}>
                        {scholarship.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {getTypeLabel(scholarship.type)}
                      </span>
                    </div>
                    {scholarship.description && (
                      <div className="text-xs text-slate-600 mb-2">{scholarship.description}</div>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-slate-600">
                      <div>
                        <span className="font-medium">Amount:</span>{' '}
                        {scholarship.covers_full_tuition ? (
                          <span className="text-emerald-600">Full Tuition</span>
                        ) : scholarship.percentage ? (
                          `${scholarship.percentage}%`
                        ) : (
                          `${scholarship.currency} ${Number(scholarship.amount).toLocaleString()}`
                        )}
                      </div>
                      <div>
                        <span className="font-medium">Available:</span> {available} / {scholarship.total_available || 0}
                      </div>
                      <div>
                        <span className="font-medium">Awarded:</span> {scholarship.awarded_count || 0}
                      </div>
                      <div>
                        <span className="font-medium">Reserved Seats:</span> {scholarship.reserved_seats || 0}
                      </div>
                    </div>
                    {scholarship.min_gpa && (
                      <div className="text-xs text-slate-600 mt-1">
                        <span className="font-medium">Min GPA:</span> {scholarship.min_gpa}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => handleEdit(scholarship)}
                      className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 text-xs hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(scholarship.id)}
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
          <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden flex flex-col border border-slate-200/50">
            {/* Header */}
            <div className="flex-shrink-0 bg-slate-900 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">💰</span>
                <h3 className="text-lg font-semibold text-white">
                  {editingScholarship ? 'Edit Scholarship' : 'New Scholarship'}
                </h3>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="text-white/80 hover:text-white rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-sm font-medium transition-colors"
              >
                ✕ Close
              </button>
            </div>

            {/* Form Content - Smooth scrolling */}
            <div className="flex-1 overflow-y-auto scroll-smooth" style={{ scrollBehavior: 'smooth' }}>
              <div className="p-5 space-y-4">
                {/* Financial Details - Always Visible at Top */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">💵</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Financial Details</h4>
                  </div>
                  <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4 space-y-3 border border-slate-200/50">
                    <div className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-slate-200">
                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-0.5">Covers Full Tuition</label>
                        <p className="text-xs text-slate-500">Enable if scholarship covers 100% of tuition</p>
                      </div>
                      <Switch
                        checked={coversFullTuition}
                        onChange={setCoversFullTuition}
                      />
                    </div>
                    {!coversFullTuition && (
                      <div className="grid md:grid-cols-3 gap-3 pt-1">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Amount <span className="text-slate-400 font-normal">(optional)</span>
                          </label>
                          <Input
                            type="number"
                            min="0"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="w-full text-sm py-2"
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
                          <Input
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value)}
                            className="w-full text-sm py-2"
                            placeholder="SEK"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Percentage <span className="text-slate-400 font-normal">(optional)</span>
                          </label>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            value={percentage}
                            onChange={(e) => setPercentage(e.target.value)}
                            className="w-full text-sm py-2"
                            placeholder="e.g., 50"
                          />
                        </div>
                      </div>
                    )}
                    {coversFullTuition && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                          <span>✓</span>
                          <span>This scholarship covers 100% of tuition fees</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Basic Information - Compact */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">ℹ️</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Basic Information</h4>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Scholarship Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Merit Scholarship"
                        className="w-full text-sm py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Scholarship Code</label>
                      <Input
                        value={scholarshipCode}
                        onChange={(e) => setScholarshipCode(e.target.value)}
                        placeholder="e.g., MERIT2024"
                        className="w-full text-sm py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Type <span className="text-red-500">*</span>
                      </label>
                      <Select value={type} onChange={(e) => setType(e.target.value)} className="w-full text-sm py-2">
                        <option value="merit">Merit-Based</option>
                        <option value="need_based">Need-Based</option>
                        <option value="athletic">Athletic</option>
                        <option value="diversity">Diversity</option>
                        <option value="academic">Academic</option>
                        <option value="community_service">Community Service</option>
                        <option value="other">Other</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                      <Textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Description of the scholarship..."
                        className="w-full text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                      <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full text-sm py-2">
                        <option value="active">Active</option>
                        <option value="closed">Closed</option>
                        <option value="suspended">Suspended</option>
                        <option value="completed">Completed</option>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Capacity & Eligibility - Compact */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">📊</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Capacity & Eligibility</h4>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                      <label className="block text-xs font-medium text-slate-700 mb-1">Total Available</label>
                      <Input
                        type="number"
                        min="0"
                        value={totalAvailable}
                        onChange={(e) => setTotalAvailable(e.target.value)}
                        className="w-full bg-white text-sm py-2"
                        placeholder="0"
                      />
                      <p className="text-xs text-slate-500 mt-1">Number of scholarships available</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                      <label className="block text-xs font-medium text-slate-700 mb-1">Reserved Seats</label>
                      <Input
                        type="number"
                        min="0"
                        value={reservedSeats}
                        onChange={(e) => setReservedSeats(e.target.value)}
                        className="w-full bg-white text-sm py-2"
                        placeholder="0"
                      />
                      <p className="text-xs text-slate-500 mt-1">Seats reserved for scholarship recipients</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Min GPA <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <Input
                        type="number"
                        min="0"
                        max="4"
                        step="0.1"
                        value={minGpa}
                        onChange={(e) => setMinGpa(e.target.value)}
                        className="w-full bg-white text-sm py-2"
                        placeholder="e.g., 3.5"
                      />
                      <p className="text-xs text-slate-500 mt-1">Minimum GPA requirement</p>
                    </div>
                  </div>
                </div>

                {/* Renewal - Compact */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">🔄</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Renewal Options</h4>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-slate-200">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-0.5">Renewable Scholarship</label>
                      <p className="text-xs text-slate-500">Allow this scholarship to be renewed annually</p>
                    </div>
                    <Switch
                      label="Renewable"
                      checked={renewable}
                      onChange={setRenewable}
                    />
                  </div>
                  {renewable && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <label className="block text-xs font-medium text-slate-700 mb-1">Renewal Conditions</label>
                      <Textarea
                        rows={2}
                        value={renewalConditions}
                        onChange={(e) => setRenewalConditions(e.target.value)}
                        placeholder="Conditions for scholarship renewal (e.g., maintain 3.5 GPA, full-time enrollment)..."
                        className="w-full bg-white text-sm"
                      />
                      <p className="text-xs text-blue-700 mt-1">Specify the conditions students must meet to renew this scholarship</p>
                    </div>
                  )}
                </div>

                {/* Important Dates - Compact */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">📅</span>
                    <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Important Dates</h4>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Application Start <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <Input
                        type="date"
                        value={applicationStartDate}
                        onChange={(e) => setApplicationStartDate(e.target.value)}
                        className="w-full text-sm py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Application Deadline <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="date"
                        value={applicationDeadline}
                        onChange={(e) => setApplicationDeadline(e.target.value)}
                        className="w-full text-sm py-2"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Award Date <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <Input
                        type="date"
                        value={awardDate}
                        onChange={(e) => setAwardDate(e.target.value)}
                        className="w-full text-sm py-2"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer - Always Visible */}
            <div className="flex-shrink-0 border-t-2 border-slate-200 bg-white px-6 py-3 flex justify-end gap-3 shadow-lg">
              <button
                onClick={() => setShowForm(false)}
                className="px-5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 hover:border-slate-400 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!name || !applicationDeadline}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingScholarship ? 'Update Scholarship' : 'Create Scholarship'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

