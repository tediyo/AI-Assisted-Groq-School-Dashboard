'use client'

export default function GlassCard({ title, subtitle, value, children, className = '' }) {
  return (
    <div className={[
      'rounded-2xl border border-white/40 bg-white/60 backdrop-blur-xl shadow-[0_10px_30px_-12px_rgba(2,6,23,0.25)]',
      'p-4',
      className
    ].join(' ')}>
      {(title || subtitle) && (
        <div className="mb-2">
          {title && <div className="text-sm font-medium text-slate-700">{title}</div>}
          {subtitle && <div className="text-xs text-slate-500">{subtitle}</div>}
        </div>
      )}
      {value != null && (
        <div className="text-2xl font-semibold text-slate-900">{value}</div>
      )}
      {children}
    </div>
  )
}


