'use client'

export default function KPIProgressChart({ label, current, target, unit = '', color = 'indigo' }) {
  const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0
  const isOverTarget = current > target

  const colorClasses = {
    indigo: {
      bg: 'bg-indigo-500',
      text: 'text-indigo-600',
      ring: 'ring-indigo-200'
    },
    emerald: {
      bg: 'bg-emerald-500',
      text: 'text-emerald-600',
      ring: 'ring-emerald-200'
    },
    amber: {
      bg: 'bg-amber-500',
      text: 'text-amber-600',
      ring: 'ring-amber-200'
    },
    red: {
      bg: 'bg-red-500',
      text: 'text-red-600',
      ring: 'ring-red-200'
    },
    slate: {
      bg: 'bg-slate-500',
      text: 'text-slate-600',
      ring: 'ring-slate-200'
    }
  }

  const colors = colorClasses[color] || colorClasses.indigo

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className={`font-semibold ${colors.text}`}>
          {current}{unit} / {target}{unit}
        </span>
      </div>
      <div className="relative h-3 bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${colors.bg} transition-all duration-500 rounded-full ${
            isOverTarget ? 'bg-gradient-to-r from-emerald-500 to-emerald-600' : ''
          }`}
          style={{ width: `${Math.min(100, percentage)}%` }}
        />
        {isOverTarget && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
        )}
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{percentage}% complete</span>
        {isOverTarget && (
          <span className="text-emerald-600 font-medium">
            +{current - target}{unit} over target
          </span>
        )}
        {!isOverTarget && current < target && (
          <span className="text-slate-600">
            {target - current}{unit} remaining
          </span>
        )}
      </div>
    </div>
  )
}

