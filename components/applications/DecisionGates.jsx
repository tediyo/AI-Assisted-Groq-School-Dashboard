'use client'

import { useState, useEffect } from 'react'
import { DECISION_GATES, DECISION_GATE_LABELS } from '@/utils/workflow'
import Switch from '@/components/ui/Switch'
import Textarea from '@/components/ui/Textarea'

export default function DecisionGates({ application, onUpdate, onCancel }) {
  const [gates, setGates] = useState({
    academic: application?.decision_gates?.academic || false,
    financial: application?.decision_gates?.financial || false,
    documentation: application?.decision_gates?.documentation || false,
    other: application?.decision_gates?.other || false,
  })
  const [gateNotes, setGateNotes] = useState({
    academic: application?.decision_gates?.academic_notes || '',
    financial: application?.decision_gates?.financial_notes || '',
    documentation: application?.decision_gates?.documentation_notes || '',
    other: application?.decision_gates?.other_notes || '',
  })
  const [updating, setUpdating] = useState(false)

  // Reset state when application changes
  useEffect(() => {
    if (application) {
      setGates({
        academic: application.decision_gates?.academic || false,
        financial: application.decision_gates?.financial || false,
        documentation: application.decision_gates?.documentation || false,
        other: application.decision_gates?.other || false,
      })
      setGateNotes({
        academic: application.decision_gates?.academic_notes || '',
        financial: application.decision_gates?.financial_notes || '',
        documentation: application.decision_gates?.documentation_notes || '',
        other: application.decision_gates?.other_notes || '',
      })
    }
  }, [application?.id])

  const handleGateToggle = (gate) => {
    setGates(prev => ({ ...prev, [gate]: !prev[gate] }))
  }

  const handleSubmit = async () => {
    setUpdating(true)
    try {
      await onUpdate({
        decision_gates: {
          academic: gates.academic,
          financial: gates.financial,
          documentation: gates.documentation,
          other: gates.other,
          academic_notes: gateNotes.academic || null,
          financial_notes: gateNotes.financial || null,
          documentation_notes: gateNotes.documentation || null,
          other_notes: gateNotes.other || null,
        }
      })
    } catch (error) {
      console.error('Error updating decision gates:', error)
      alert('Failed to update decision gates: ' + error.message)
    } finally {
      setUpdating(false)
    }
  }

  const allGatesPassed = Object.values(gates).every(gate => gate === true)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Decision Gates</h3>
        {allGatesPassed && (
          <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded">
            All Gates Passed ✓
          </span>
        )}
      </div>

      <div className="space-y-4">
        {Object.values(DECISION_GATES).map((gate) => (
          <div key={gate} className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-slate-700">
                {DECISION_GATE_LABELS[gate]}
              </label>
              <Switch
                label={gates[gate] ? 'Passed' : 'Pending'}
                checked={gates[gate]}
                onChange={() => handleGateToggle(gate)}
              />
            </div>
            <Textarea
              rows={2}
              value={gateNotes[gate]}
              onChange={(e) => setGateNotes(prev => ({ ...prev, [gate]: e.target.value }))}
              placeholder={`Notes for ${DECISION_GATE_LABELS[gate].toLowerCase()}...`}
              className="text-sm"
            />
          </div>
        ))}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          onClick={handleSubmit}
          disabled={updating}
          className="flex-1 rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {updating ? 'Updating...' : 'Update Gates'}
        </button>
        <button
          onClick={onCancel}
          disabled={updating}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

