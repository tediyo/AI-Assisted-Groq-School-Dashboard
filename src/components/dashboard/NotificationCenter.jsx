import { Link } from 'react-router-dom'
import { useApplicationsStore } from '../../store/applications'
import { useMemo } from 'react'

export default function NotificationCenter() {
  const applications = useApplicationsStore((s) => s.applications)
  const stats = useApplicationsStore((s) => s.stats)

  // Generate notifications from application data
  const notifications = useMemo(() => {
    const notifs = []

    // New applications (pending review)
    if (stats.pending > 0) {
      notifs.push({
        id: 'new-applications',
        type: 'info',
        title: `${stats.pending} new application${stats.pending > 1 ? 's' : ''} pending review`,
        message: 'Applications are waiting for your review',
        priority: 'high',
        link: '/applicants?status=pending',
        count: stats.pending
      })
    }

    // Applications in review
    if (stats.under_review > 0) {
      notifs.push({
        id: 'in-review',
        type: 'info',
        title: `${stats.under_review} application${stats.under_review > 1 ? 's' : ''} under review`,
        message: 'Applications are currently being reviewed',
        priority: 'medium',
        link: '/applicants?status=under_review',
        count: stats.under_review
      })
    }

    // Recent applications (last 24 hours)
    const recentApps = applications.filter(app => {
      const submittedAt = app.submitted_at || app.created_at
      if (!submittedAt) return false
      const submitted = new Date(submittedAt)
      const now = new Date()
      const hoursDiff = (now - submitted) / (1000 * 60 * 60)
      return hoursDiff <= 24
    })

    if (recentApps.length > 0) {
      notifs.push({
        id: 'recent-applications',
        type: 'success',
        title: `${recentApps.length} new application${recentApps.length > 1 ? 's' : ''} in last 24 hours`,
        message: 'Recent activity detected',
        priority: 'medium',
        link: '/applicants',
        count: recentApps.length
      })
    }

    return notifs
  }, [applications, stats])

  if (notifications.length === 0) {
    return (
      <div className="p-6 text-center text-slate-500">
        <div className="text-sm">No notifications</div>
        <div className="text-xs mt-1">You're all caught up!</div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {notifications.map((notif) => (
        <Link
          key={notif.id}
          to={notif.link}
          className="block p-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={`inline-flex items-center justify-center w-2 h-2 rounded-full ${
                  notif.priority === 'high' ? 'bg-red-500' : 
                  notif.priority === 'medium' ? 'bg-amber-500' : 
                  'bg-blue-500'
                }`} />
                <h4 className="text-sm font-semibold text-slate-900">{notif.title}</h4>
              </div>
              <p className="text-xs text-slate-600">{notif.message}</p>
            </div>
            {notif.count > 0 && (
              <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-medium rounded-full bg-slate-900 text-white">
                {notif.count}
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  )
}

