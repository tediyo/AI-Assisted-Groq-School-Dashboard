'use client'

import { useState, useEffect } from 'react'
import Textarea from '@/components/ui/Textarea'
import Input from '@/components/ui/Input'

export default function OfferLetter({ application, onSend, onSave, onCancel }) {
  const [offerLetter, setOfferLetter] = useState(application?.offer_letter || generateDefaultOffer(application))
  const [conditions, setConditions] = useState(application?.offer_conditions || [])
  const [newCondition, setNewCondition] = useState('')
  const [responseDeadline, setResponseDeadline] = useState('')
  const [processing, setProcessing] = useState(false)

  // Reset state when application changes
  useEffect(() => {
    if (application) {
      setOfferLetter(application.offer_letter || generateDefaultOffer(application))
      setConditions(application.offer_conditions || [])
      setNewCondition('')
      if (application.offer_response_deadline) {
        const date = new Date(application.offer_response_deadline)
        setResponseDeadline(date.toISOString().split('T')[0])
      } else {
        setResponseDeadline('')
      }
    }
  }, [application?.id])

  const handleAddCondition = () => {
    if (newCondition.trim()) {
      setConditions([...conditions, newCondition.trim()])
      setNewCondition('')
    }
  }

  const handleRemoveCondition = (index) => {
    setConditions(conditions.filter((_, i) => i !== index))
  }

  const handleSend = async () => {
    if (!offerLetter.trim()) {
      alert('Please provide an offer letter')
      return
    }

    setProcessing(true)
    try {
      await onSend({
        offer_letter: offerLetter,
        offer_conditions: conditions,
        offer_sent: true,
        offer_sent_at: new Date().toISOString(),
        status: 'accepted',
      })
    } catch (error) {
      console.error('Error sending offer:', error)
      alert('Failed to send offer: ' + error.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleSave = async () => {
    setProcessing(true)
    try {
      await onSave({
        offer_letter: offerLetter,
        offer_conditions: conditions,
      })
    } catch (error) {
      console.error('Error saving offer:', error)
      alert('Failed to save offer: ' + error.message)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Offer Letter</h3>
        {application?.offer_sent && (
          <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded">
            Offer Sent ✓
          </span>
        )}
      </div>

      {application?.offer_sent && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="text-sm font-medium text-green-800">Offer sent on:</div>
          <div className="text-sm text-green-700">
            {new Date(application.offer_sent_at).toLocaleString()}
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Offer Letter Content <span className="text-red-500">*</span>
        </label>
        <Textarea
          rows={12}
          value={offerLetter}
          onChange={(e) => setOfferLetter(e.target.value)}
          placeholder="Write the offer letter content..."
          className="font-serif"
        />
        <p className="text-xs text-slate-500 mt-1">
          Use {'{student_name}'}, {'{program_name}'} for variable substitution
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Offer Conditions
        </label>
        <div className="space-y-2">
          {conditions.map((condition, index) => (
            <div key={index} className="flex items-center gap-2 bg-slate-50 rounded-lg p-2">
              <span className="flex-1 text-sm text-slate-900">{condition}</span>
              <button
                onClick={() => handleRemoveCondition(index)}
                className="text-red-600 hover:text-red-800 text-sm"
              >
                Remove
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <Input
              value={newCondition}
              onChange={(e) => setNewCondition(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddCondition()}
              placeholder="Add condition (e.g., Submit transcripts, Pay deposit)"
              className="flex-1"
            />
            <button
              onClick={handleAddCondition}
              className="rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700"
            >
              Add
            </button>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Response Deadline (optional)
        </label>
        <Input
          type="date"
          value={responseDeadline}
          onChange={(e) => setResponseDeadline(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button
          onClick={handleSave}
          disabled={processing || !offerLetter.trim()}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {processing ? 'Saving...' : 'Save Draft'}
        </button>
        <button
          onClick={handleSend}
          disabled={processing || !offerLetter.trim()}
          className="flex-1 rounded-md bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing ? 'Sending...' : 'Send Offer'}
        </button>
        <button
          onClick={onCancel}
          disabled={processing}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

function generateDefaultOffer(application) {
  return `Dear ${application?.student_name || 'Applicant'},

Congratulations! We are pleased to offer you admission to our ${application?.courses?.title || 'program'}.

Your application has been carefully reviewed, and we believe you would be an excellent addition to our program.

NEXT STEPS:
1. Review this offer carefully
2. Accept or decline the offer by the deadline
3. Complete any required conditions (if applicable)

We look forward to welcoming you to our community.

Best regards,
Admissions Team`
}

