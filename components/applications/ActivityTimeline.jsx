'use client'

import { WORKFLOW_STAGES, WORKFLOW_STAGE_LABELS } from '@/utils/workflow'

export default function ActivityTimeline({ activities = [] }) {
  // If no activities provided, generate from application data
  if (!activities || activities.length === 0) {
    return (
      <div className="text-center text-slate-500 py-4">
        <div className="text-sm">No activity recorded yet</div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-900">Activity Timeline</h3>
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-200" />
        
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={activity.id || index} className="relative flex gap-4">
              {/* Timeline dot */}
              <div className="flex-shrink-0">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  activity.type === 'status_change' ? 'bg-blue-500' :
                  activity.type === 'note' ? 'bg-green-500' :
                  activity.type === 'interview' ? 'bg-purple-500' :
                  'bg-slate-400'
                }`}>
                  {activity.type === 'status_change' && '📝'}
                  {activity.type === 'note' && '📋'}
                  {activity.type === 'interview' && '🎤'}
                  {activity.type === 'gate' && '🚪'}
                  {!['status_change', 'note', 'interview', 'gate'].includes(activity.type) && '•'}
                </div>
              </div>

              {/* Activity content */}
              <div className="flex-1 min-w-0 pb-4">
                <div className="text-sm font-medium text-slate-900">
                  {activity.title || getActivityTitle(activity)}
                </div>
                {activity.description && (
                  <div className="text-sm text-slate-600 mt-1">
                    {activity.description}
                  </div>
                )}
                <div className="text-xs text-slate-500 mt-1">
                  {activity.user_name || 'System'} • {formatActivityDate(activity.created_at || activity.timestamp)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function getActivityTitle(activity) {
  if (activity.type === 'status_change') {
    return `Status changed to ${activity.new_status || activity.status}`
  }
  if (activity.type === 'note') {
    return 'Review note added'
  }
  if (activity.type === 'interview') {
    return 'Interview scheduled'
  }
  if (activity.type === 'gate') {
    return `Decision gate: ${activity.gate_name}`
  }
  return 'Activity'
}

function formatActivityDate(dateString) {
  if (!dateString) return 'Recently'
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`
  if (minutes < 10080) return `${Math.floor(minutes / 1440)}d ago`
  return date.toLocaleDateString()
}

