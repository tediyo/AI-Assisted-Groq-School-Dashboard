'use client'

import { WORKFLOW_STAGES, WORKFLOW_STAGE_LABELS, getStageFromStatus, isStageCompleted, getWorkflowProgress, getTabForStage } from '@/utils/workflow'

export default function WorkflowProgress({ application, onNavigateToTab }) {
  if (!application) return null

  const currentStage = getStageFromStatus(application.status)
  const progress = getWorkflowProgress(application)
  const stages = Object.values(WORKFLOW_STAGES)

  const handleStageClick = (stage) => {
    if (onNavigateToTab) {
      const tab = getTabForStage(stage)
      onNavigateToTab(tab)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Application Workflow</h3>
        <span className="text-xs text-slate-500">{progress}% Complete</span>
      </div>
      
      {/* Progress Bar */}
      <div className="w-full bg-slate-200 rounded-full h-2">
        <div 
          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Stages */}
      <div className="space-y-3">
        {stages.map((stage, index) => {
          const completed = isStageCompleted(application, stage)
          const isCurrent = currentStage === stage && !completed
          const isPast = stages.indexOf(currentStage) > stages.indexOf(stage)
          const isClickable = onNavigateToTab !== undefined

          return (
            <div 
              key={stage} 
              className={`flex items-start gap-3 ${
                isClickable ? 'cursor-pointer hover:bg-slate-50 rounded-lg p-2 -m-2 transition-colors' : ''
              }`}
              onClick={() => isClickable && handleStageClick(stage)}
              role={isClickable ? 'button' : undefined}
              tabIndex={isClickable ? 0 : undefined}
              onKeyDown={(e) => {
                if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  handleStageClick(stage)
                }
              }}
            >
              {/* Stage Indicator */}
              <div className="flex-shrink-0 mt-0.5">
                {completed ? (
                  <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                ) : isCurrent ? (
                  <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center animate-pulse">
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                ) : (
                  <div className={`w-6 h-6 rounded-full border-2 ${isPast ? 'border-slate-300' : 'border-slate-200'}`} />
                )}
              </div>

              {/* Stage Content */}
              <div className="flex-1 min-w-0">
                <div className={`text-sm font-medium ${
                  completed ? 'text-green-700' : isCurrent ? 'text-blue-700' : 'text-slate-500'
                } ${isClickable ? 'group-hover:text-blue-600' : ''}`}>
                  {WORKFLOW_STAGE_LABELS[stage]}
                  {isClickable && (
                    <span className="ml-2 text-xs text-slate-400">→</span>
                  )}
                </div>
                {completed && (
                  <div className="text-xs text-slate-500 mt-0.5">
                    {getStageCompletionDate(application, stage)}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function getStageCompletionDate(application, stage) {
  // This would ideally come from an activity log
  // For now, return based on status transitions
  const dateFields = {
    [WORKFLOW_STAGES.SCREENING]: application?.screening_completed_at,
    [WORKFLOW_STAGES.REVIEW]: application?.review_completed_at || application?.reviewed_at,
    [WORKFLOW_STAGES.INTERVIEW]: application?.interview_completed_at,
    [WORKFLOW_STAGES.DECISION]: application?.decision_made_at || application?.reviewed_at,
    [WORKFLOW_STAGES.OFFER]: application?.offer_sent_at,
    [WORKFLOW_STAGES.ENROLLMENT]: application?.enrolled_at,
  }

  const date = dateFields[stage]
  if (date) {
    return new Date(date).toLocaleDateString()
  }
  return 'Completed'
}

