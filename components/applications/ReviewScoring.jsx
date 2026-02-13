'use client'

import { useState, useEffect } from 'react'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'

export default function ReviewScoring({ application, onSave, onComplete }) {
  const [scores, setScores] = useState({
    academic: application?.review_scores?.academic || 0,
    experience: application?.review_scores?.experience || 0,
    motivation: application?.review_scores?.motivation || 0,
    fit: application?.review_scores?.fit || 0,
  })
  const [overallScore, setOverallScore] = useState(application?.overall_score || 0)
  const [reviewNotes, setReviewNotes] = useState(application?.review_notes || '')
  const [qualitativeAssessment, setQualitativeAssessment] = useState(application?.qualitative_assessment || '')
  const [saving, setSaving] = useState(false)

  // Reset state when application changes
  useEffect(() => {
    if (application) {
      const newScores = {
        academic: application.review_scores?.academic || 0,
        experience: application.review_scores?.experience || 0,
        motivation: application.review_scores?.motivation || 0,
        fit: application.review_scores?.fit || 0,
      }
      setScores(newScores)
      setOverallScore(application.overall_score || 0)
      setReviewNotes(application.review_notes || '')
      setQualitativeAssessment(application.qualitative_assessment || '')
    }
  }, [application?.id])

  const calculateOverall = () => {
    const total = Object.values(scores).reduce((sum, score) => sum + (parseFloat(score) || 0), 0)
    const average = total / Object.keys(scores).length
    setOverallScore(Math.round(average * 10) / 10)
  }

  const handleScoreChange = (category, value) => {
    const numValue = Math.max(0, Math.min(10, parseFloat(value) || 0))
    setScores(prev => {
      const newScores = { ...prev, [category]: numValue }
      calculateOverall()
      return newScores
    })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave({
        review_scores: scores,
        overall_score: overallScore,
        review_notes: reviewNotes || null,
        qualitative_assessment: qualitativeAssessment || null,
      })
    } catch (error) {
      console.error('Error saving review:', error)
      alert('Failed to save review: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleComplete = async () => {
    if (overallScore === 0) {
      alert('Please provide at least one score before completing review')
      return
    }

    setSaving(true)
    try {
      await onComplete({
        review_completed: true,
        review_completed_at: new Date().toISOString(),
        review_scores: scores,
        overall_score: overallScore,
        review_notes: reviewNotes || null,
        qualitative_assessment: qualitativeAssessment || null,
      })
    } catch (error) {
      console.error('Error completing review:', error)
      alert('Failed to complete review: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Review & Scoring</h3>
        {application?.review_completed && (
          <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded">
            Review Complete ✓
          </span>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Academic Background (0-10)
          </label>
          <Input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={scores.academic}
            onChange={(e) => handleScoreChange('academic', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Experience (0-10)
          </label>
          <Input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={scores.experience}
            onChange={(e) => handleScoreChange('experience', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Motivation (0-10)
          </label>
          <Input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={scores.motivation}
            onChange={(e) => handleScoreChange('motivation', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Program Fit (0-10)
          </label>
          <Input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={scores.fit}
            onChange={(e) => handleScoreChange('fit', e.target.value)}
          />
        </div>
      </div>

      <div className="bg-slate-50 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">Overall Score</span>
          <span className="text-2xl font-bold text-slate-900">{overallScore.toFixed(1)} / 10</span>
        </div>
        <div className="mt-2 w-full bg-slate-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all"
            style={{ width: `${(overallScore / 10) * 100}%` }}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Qualitative Assessment
        </label>
        <Textarea
          rows={4}
          value={qualitativeAssessment}
          onChange={(e) => setQualitativeAssessment(e.target.value)}
          placeholder="Provide a detailed qualitative assessment of the applicant..."
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Review Notes (Internal)
        </label>
        <Textarea
          rows={3}
          value={reviewNotes}
          onChange={(e) => setReviewNotes(e.target.value)}
          placeholder="Internal notes for the admissions team..."
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Draft'}
        </button>
        <button
          onClick={handleComplete}
          disabled={saving || overallScore === 0}
          className="flex-1 rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Completing...' : 'Complete Review'}
        </button>
      </div>
    </div>
  )
}

