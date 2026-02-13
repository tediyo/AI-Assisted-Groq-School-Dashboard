'use client'

import { useState, useEffect } from 'react'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import Switch from '@/components/ui/Switch'

export default function EnrollmentProcess({ application, onComplete, onCancel }) {
  const [enrollmentData, setEnrollmentData] = useState({
    studentId: application?.enrollment_student_id || '',
    enrollmentDate: application?.enrollment_date || new Date().toISOString().split('T')[0],
    startDate: application?.enrollment_start_date || '',
    orientationDate: application?.orientation_date || '',
    notes: application?.enrollment_notes || '',
    documentsReceived: application?.enrollment_documents_received || false,
    feesPaid: application?.enrollment_fees_paid || false,
  })
  const [processing, setProcessing] = useState(false)

  // Reset state when application changes
  useEffect(() => {
    if (application) {
      setEnrollmentData({
        studentId: application.enrollment_student_id || '',
        enrollmentDate: application.enrollment_date 
          ? new Date(application.enrollment_date).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        startDate: application.enrollment_start_date 
          ? new Date(application.enrollment_start_date).toISOString().split('T')[0]
          : '',
        orientationDate: application.orientation_date 
          ? new Date(application.orientation_date).toISOString().split('T')[0]
          : '',
        notes: application.enrollment_notes || '',
        documentsReceived: application.enrollment_documents_received || false,
        feesPaid: application.enrollment_fees_paid || false,
      })
    }
  }, [application?.id])

  const handleSubmit = async () => {
    if (!enrollmentData.enrollmentDate) {
      alert('Please provide an enrollment date')
      return
    }

    setProcessing(true)
    try {
      await onComplete({
        status: 'enrolled',
        enrolled_at: new Date().toISOString(),
        enrollment_student_id: enrollmentData.studentId || null,
        enrollment_date: enrollmentData.enrollmentDate,
        enrollment_start_date: enrollmentData.startDate || null,
        orientation_date: enrollmentData.orientationDate || null,
        enrollment_notes: enrollmentData.notes || null,
        enrollment_documents_received: enrollmentData.documentsReceived,
        enrollment_fees_paid: enrollmentData.feesPaid,
      })
    } catch (error) {
      console.error('Error completing enrollment:', error)
      alert('Failed to complete enrollment: ' + error.message)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Enrollment Process</h3>
        {application?.status === 'enrolled' && (
          <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded">
            Enrolled ✓
          </span>
        )}
      </div>

      {application?.status === 'enrolled' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="text-sm font-medium text-green-800">Enrollment completed on:</div>
          <div className="text-sm text-green-700">
            {application.enrolled_at ? new Date(application.enrolled_at).toLocaleString() : 'N/A'}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Student ID (optional)
          </label>
          <Input
            value={enrollmentData.studentId}
            onChange={(e) => setEnrollmentData({ ...enrollmentData, studentId: e.target.value })}
            placeholder="Assigned student ID"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Enrollment Date <span className="text-red-500">*</span>
          </label>
          <Input
            type="date"
            value={enrollmentData.enrollmentDate}
            onChange={(e) => setEnrollmentData({ ...enrollmentData, enrollmentDate: e.target.value })}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Program Start Date
          </label>
          <Input
            type="date"
            value={enrollmentData.startDate}
            onChange={(e) => setEnrollmentData({ ...enrollmentData, startDate: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Orientation Date
          </label>
          <Input
            type="date"
            value={enrollmentData.orientationDate}
            onChange={(e) => setEnrollmentData({ ...enrollmentData, orientationDate: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="border border-slate-200 rounded-lg p-3">
          <Switch
            label="Required Documents Received"
            checked={enrollmentData.documentsReceived}
            onChange={(checked) => setEnrollmentData({ ...enrollmentData, documentsReceived: checked })}
          />
        </div>
        <div className="border border-slate-200 rounded-lg p-3">
          <Switch
            label="Fees Paid"
            checked={enrollmentData.feesPaid}
            onChange={(checked) => setEnrollmentData({ ...enrollmentData, feesPaid: checked })}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Enrollment Notes
        </label>
        <Textarea
          rows={4}
          value={enrollmentData.notes}
          onChange={(e) => setEnrollmentData({ ...enrollmentData, notes: e.target.value })}
          placeholder="Additional notes about the enrollment process..."
        />
      </div>

      {application?.status !== 'enrolled' && (
        <div className="flex gap-3 pt-2">
          <button
            onClick={handleSubmit}
            disabled={processing || !enrollmentData.enrollmentDate}
            className="flex-1 rounded-md bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {processing ? 'Processing...' : 'Complete Enrollment'}
          </button>
          <button
            onClick={onCancel}
            disabled={processing}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}

