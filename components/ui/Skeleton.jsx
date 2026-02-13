'use client'

import { memo } from 'react'

/**
 * Skeleton loader component for better perceived performance
 */
function Skeleton({ 
  className = '', 
  variant = 'text', 
  width, 
  height,
  rounded = true,
  animate = true 
}) {
  const baseClasses = [
    'bg-gray-200',
    rounded ? 'rounded' : '',
    animate ? 'animate-pulse' : '',
    className
  ].filter(Boolean).join(' ')

  const style = {
    width: width || (variant === 'text' ? '100%' : undefined),
    height: height || (variant === 'text' ? '1em' : undefined),
  }

  if (variant === 'circle') {
    return (
      <div 
        className={`${baseClasses} rounded-full`}
        style={{ width: width || height || '40px', height: width || height || '40px' }}
      />
    )
  }

  if (variant === 'rect') {
    return (
      <div 
        className={baseClasses}
        style={style}
      />
    )
  }

  // Text variant (default)
  return (
    <div 
      className={baseClasses}
      style={style}
    />
  )
}

/**
 * Skeleton for table rows
 */
export function SkeletonRow({ columns = 5 }) {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-6 py-4">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
        </td>
      ))}
    </tr>
  )
}

/**
 * Skeleton for stat cards
 */
export function SkeletonStatCard() {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 animate-pulse">
      <div className="flex items-center justify-between mb-2">
        <div className="w-10 h-10 rounded-lg bg-gray-200" />
      </div>
      <div className="h-8 bg-gray-200 rounded w-1/2 mb-2" />
      <div className="h-4 bg-gray-200 rounded w-3/4" />
    </div>
  )
}

/**
 * Skeleton for chart
 */
export function SkeletonChart({ height = '400px' }) {
  return (
    <div 
      className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 animate-pulse"
      style={{ height }}
    >
      <div className="h-6 bg-gray-200 rounded w-1/3 mb-4" />
      <div className="h-4 bg-gray-200 rounded w-1/2 mb-6" />
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="h-4 bg-gray-200 rounded w-24" />
            <div className="flex-1 h-8 bg-gray-200 rounded" style={{ width: `${Math.random() * 60 + 20}%` }} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default memo(Skeleton)







