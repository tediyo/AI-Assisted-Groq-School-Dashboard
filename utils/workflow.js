/**
 * Application Workflow Stages
 * Defines the structured workflow for application processing
 */

export const WORKFLOW_STAGES = {
  SCREENING: 'screening',
  REVIEW: 'review',
  INTERVIEW: 'interview',
  DECISION: 'decision',
  OFFER: 'offer',
  ENROLLMENT: 'enrollment',
}

export const WORKFLOW_STAGE_LABELS = {
  [WORKFLOW_STAGES.SCREENING]: 'Initial Screening',
  [WORKFLOW_STAGES.REVIEW]: 'Review',
  [WORKFLOW_STAGES.INTERVIEW]: 'Interview',
  [WORKFLOW_STAGES.DECISION]: 'Decision',
  [WORKFLOW_STAGES.OFFER]: 'Offer',
  [WORKFLOW_STAGES.ENROLLMENT]: 'Enrollment',
}

export const WORKFLOW_STAGE_DESCRIPTIONS = {
  [WORKFLOW_STAGES.SCREENING]: 'Verifying application completeness and eligibility',
  [WORKFLOW_STAGES.REVIEW]: 'Evaluating application materials',
  [WORKFLOW_STAGES.INTERVIEW]: 'Conducting interview assessment',
  [WORKFLOW_STAGES.DECISION]: 'Making final decision',
  [WORKFLOW_STAGES.OFFER]: 'Sending offer letter',
  [WORKFLOW_STAGES.ENROLLMENT]: 'Confirming enrollment',
}

export const DECISION_GATES = {
  ACADEMIC: 'academic',
  FINANCIAL: 'financial',
  DOCUMENTATION: 'documentation',
  OTHER: 'other',
}

export const DECISION_GATE_LABELS = {
  [DECISION_GATES.ACADEMIC]: 'Academic Requirements',
  [DECISION_GATES.FINANCIAL]: 'Financial Requirements',
  [DECISION_GATES.DOCUMENTATION]: 'Documentation',
  [DECISION_GATES.OTHER]: 'Other',
}

/**
 * Maps application status to workflow stage
 */
export function getStageFromStatus(status) {
  const statusToStage = {
    pending: WORKFLOW_STAGES.SCREENING,
    under_review: WORKFLOW_STAGES.REVIEW,
    interview_scheduled: WORKFLOW_STAGES.INTERVIEW,
    interview_completed: WORKFLOW_STAGES.DECISION,
    accepted: WORKFLOW_STAGES.OFFER,
    enrolled: WORKFLOW_STAGES.ENROLLMENT,
    rejected: null, // Rejected can happen at any stage
    waitlisted: WORKFLOW_STAGES.DECISION,
    withdrawn: null,
  }
  return statusToStage[status] || WORKFLOW_STAGES.SCREENING
}

/**
 * Get next stage in workflow
 */
export function getNextStage(currentStage) {
  const stages = Object.values(WORKFLOW_STAGES)
  const currentIndex = stages.indexOf(currentStage)
  if (currentIndex >= 0 && currentIndex < stages.length - 1) {
    return stages[currentIndex + 1]
  }
  return null
}

/**
 * Get previous stage in workflow
 */
export function getPreviousStage(currentStage) {
  const stages = Object.values(WORKFLOW_STAGES)
  const currentIndex = stages.indexOf(currentStage)
  if (currentIndex > 0) {
    return stages[currentIndex - 1]
  }
  return null
}

/**
 * Check if stage is completed
 */
export function isStageCompleted(application, stage) {
  if (!application) return false

  switch (stage) {
    case WORKFLOW_STAGES.SCREENING:
      return application.screening_completed || application.status !== 'pending'
    case WORKFLOW_STAGES.REVIEW:
      return application.review_completed || ['accepted', 'rejected', 'waitlisted', 'interview_scheduled'].includes(application.status)
    case WORKFLOW_STAGES.INTERVIEW:
      return application.interview_completed || ['accepted', 'rejected', 'waitlisted'].includes(application.status)
    case WORKFLOW_STAGES.DECISION:
      return ['accepted', 'rejected', 'waitlisted'].includes(application.status)
    case WORKFLOW_STAGES.OFFER:
      return application.offer_sent || application.status === 'accepted'
    case WORKFLOW_STAGES.ENROLLMENT:
      return application.enrolled || application.status === 'enrolled'
    default:
      return false
  }
}

/**
 * Get workflow progress percentage
 */
export function getWorkflowProgress(application) {
  if (!application) return 0
  const stages = Object.values(WORKFLOW_STAGES)
  const completedStages = stages.filter(stage => isStageCompleted(application, stage))
  return Math.round((completedStages.length / stages.length) * 100)
}

/**a
 * Map workflow stage to tab name
 */
export function getTabForStage(stage) {
  const stageToTab = {
    [WORKFLOW_STAGES.SCREENING]: 'screening',
    [WORKFLOW_STAGES.REVIEW]: 'review',
    [WORKFLOW_STAGES.INTERVIEW]: 'interview',
    [WORKFLOW_STAGES.DECISION]: 'workflow', // Decision gates are in workflow tab
    [WORKFLOW_STAGES.OFFER]: 'offer',
    [WORKFLOW_STAGES.ENROLLMENT]: 'enrollment',
  }
  return stageToTab[stage] || 'overview'
}

