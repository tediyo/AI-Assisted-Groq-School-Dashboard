'use client'

import { memo } from 'react'
import Link from 'next/link'

const accents = {
  slate: {
    iconBg: 'bg-slate-100',
    iconColor: 'text-slate-600',
  },
  indigo: {
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
  },
  emerald: {
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
  },
  amber: {
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
  },
  red: {
    iconBg: 'bg-red-100',
    iconColor: 'text-red-600',
  },
  blue: {
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
  },
}

function StatCard({ label, value, icon = '⬤', tone = 'slate', onClick, href, className = '' }) {
  const a = accents[tone] || accents.slate
  const baseClasses = [
    'bg-white rounded-lg shadow-sm p-6 border border-gray-200',
    className
  ].join(' ')
  
  const interactiveClasses = onClick || href 
    ? 'cursor-pointer hover:shadow-md hover:border-gray-300 transition-all' 
    : ''

  const content = (
    <div className={[baseClasses, interactiveClasses].join(' ')} onClick={onClick}>
      <div className="flex items-center justify-between mb-2">
        <div className={`w-10 h-10 rounded-lg ${a.iconBg} flex items-center justify-center`}>
          <span className={`text-lg ${a.iconColor}`}>{icon}</span>
        </div>
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-1">{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </div>
  )

  if (href) {
    return (
      <Link href={href} prefetch={true} className="block no-underline">
        {content}
      </Link>
    )
  }

  return content
}

export default memo(StatCard)

