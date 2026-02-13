'use client'

import { useState, useEffect } from 'react'
import Switch from '@/components/ui/Switch'
import Textarea from '@/components/ui/Textarea'

export default function ScreeningCheck({ application, onComplete, onFlag }) {
  const [checks, setChecks] = useState({
    documents_complete: application?.screening_checks?.documents_complete || false,
    information_complete: application?.screening_checks?.information_complete || false,
    eligibility_verified: application?.screening_checks?.eligibility_verified || false,
    no_duplicates: application?.screening_checks?.no_duplicates || false,
  })
  const [screeningNotes, setScreeningNotes] = useState(application?.screening_notes || '')
  const [flagged, setFlagged] = useState(application?.flagged || false)
  const [flagReason, setFlagReason] = useState(application?.flag_reason || '')
  const [processing, setProcessing] = useState(false)

  // Reset state when application changes
  useEffect(() => {
    if (application) {
      setChecks({
        documents_complete: application.screening_checks?.documents_complete || false,
        information_complete: application.screening_checks?.information_complete || false,
        eligibility_verified: application.screening_checks?.eligibility_verified || false,
        no_duplicates: application.screening_checks?.no_duplicates || false,
      })
      setScreeningNotes(application.screening_notes || '')
      setFlagged(application.flagged || false)
      setFlagReason(application.flag_reason || '')
    }
  }, [application?.id])

  const allChecksPassed = Object.values(checks).every(check => check === true)

  const handleCheckToggle = (check) => {
    setChecks(prev => ({ ...prev, [check]: !prev[check] }))
  }

  const handleComplete = async () => {
    if (!allChecksPassed && !flagged) {
      alert('Please complete all checks or flag the application before proceeding')
      return
    }

    setProcessing(true)
    try {
      await onComplete({
        screening_completed: true,
        screening_completed_at: new Date().toISOString(),
        screening_checks: checks,
        screening_notes: screeningNotes || null,
        flagged: flagged,
        flag_reason: flagged ? flagReason : null,
      })
    } catch (error) {
      console.error('Error completing screening:', error)
      alert('Failed to complete screening: ' + error.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleFlag = async () => {
    if (!flagReason.trim()) {
      alert('Please provide a reason for flagging')
      return
    }

    setProcessing(true)
    try {
      await onFlag({
        flagged: true,
        flag_reason: flagReason,
        screening_checks: checks,
        screening_notes: screeningNotes || null,
      })
    } catch (error) {
      console.error('Error flagging application:', error)
      alert('Failed to flag application: ' + error.message)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Initial Screening</h3>
        {application?.screening_completed && (
          <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded">
            Screening Complete ✓
          </span>
        )}
      </div>

      {application?.flagged && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="text-sm font-medium text-red-800">⚠️ Application Flagged</div>
          <div className="text-sm text-red-700 mt-1">{application.flag_reason}</div>
        </div>
      )}

      <div className="space-y-3">
        <div className="border border-slate-200 rounded-lg p-3">
          <Switch
            label="Documents Complete"
            checked={checks.documents_complete}
            onChange={() => handleCheckToggle('documents_complete')}
          />
        </div>
        <div className="border border-slate-200 rounded-lg p-3">
          <Switch
            label="Information Complete"
            checked={checks.information_complete}
            onChange={() => handleCheckToggle('information_complete')}
          />
        </div>
        <div className="border border-slate-200 rounded-lg p-3">
          <Switch
            label="Eligibility Verified"
            checked={checks.eligibility_verified}
            onChange={() => handleCheckToggle('eligibility_verified')}
          />
        </div>
        <div className="border border-slate-200 rounded-lg p-3">
          <Switch
            label="No Duplicate Applications"
            checked={checks.no_duplicates}
            onChange={() => handleCheckToggle('no_duplicates')}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Screening Notes
        </label>
        <Textarea
          rows={3}
          value={screeningNotes}
          onChange={(e) => setScreeningNotes(e.target.value)}
          placeholder="Add notes about screening findings..."
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Flag Application (if issues found)
        </label>
        <div className="flex items-center gap-3 mb-2">
          <Switch
            label="Flag for follow-up"
            checked={flagged}
            onChange={setFlagged}
          />
        </div>
        {flagged && (
          <Textarea
            rows={2}
            value={flagReason}
            onChange={(e) => setFlagReason(e.target.value)}
            placeholder="Reason for flagging (e.g., missing documents, duplicate application)..."
            className="text-sm"
          />
        )}
      </div>

      <div className="flex gap-3 pt-2">
        {!application?.screening_completed && (
          <>
            <button
              onClick={handleComplete}
              disabled={processing || (!allChecksPassed && !flagged)}
              className="flex-1 rounded-md bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processing ? 'Processing...' : 'Complete Screening'}
            </button>
            {flagged && (
              <button
                onClick={handleFlag}
                disabled={processing || !flagReason.trim()}
                className="rounded-md bg-red-600 text-white px-4 py-2 text-sm font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processing ? 'Processing...' : 'Save Flag'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

