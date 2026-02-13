'use client'

import React from 'react'

export default function CapacityIndicator({ 
  totalSeats = 0, 
  enrolled = 0, 
  reserved = 0, 
  available = 0,
  showLabels = true,
  size = 'md'
}) {
  const utilization = totalSeats > 0 ? (enrolled / totalSeats) * 100 : 0
  const reservedPercent = totalSeats > 0 ? (reserved / totalSeats) * 100 : 0
  const availablePercent = totalSeats > 0 ? (available / totalSeats) * 100 : 0

  // Determine color based on utilization
  const getColor = () => {
    if (utilization >= 90) return 'bg-red-600'
    if (utilization >= 75) return 'bg-amber-500'
    if (utilization >= 50) return 'bg-yellow-500'
    return 'bg-emerald-600'
  }

  const heightClass = size === 'sm' ? 'h-2' : size === 'lg' ? 'h-4' : 'h-3'

  if (totalSeats === 0) {
    return (
      <div className="space-y-1">
        <div className="text-xs text-slate-500">No capacity set</div>
        {showLabels && (
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span>Enrolled: {enrolled}</span>
            <span>Reserved: {reserved}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {/* Progress Bar */}
      <div className="relative">
        <div className={`w-full ${heightClass} bg-slate-200 rounded-full overflow-hidden`}>
          {/* Enrolled (filled) */}
          {enrolled > 0 && (
            <div
              className={`${getColor()} h-full transition-all duration-500`}
              style={{ width: `${utilization}%` }}
              title={`${enrolled} enrolled (${utilization.toFixed(1)}%)`}
            />
          )}
          {/* Reserved (overlay) */}
          {reserved > 0 && (
            <div
              className="bg-blue-500 h-full absolute top-0 transition-all duration-500 opacity-60"
              style={{ 
                width: `${reservedPercent}%`,
                left: `${utilization}%`
              }}
              title={`${reserved} reserved (${reservedPercent.toFixed(1)}%)`}
            />
          )}
        </div>
      </div>

      {/* Labels */}
      {showLabels && (
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-emerald-600"></div>
              <span className="text-slate-700">
                <strong>{enrolled}</strong> enrolled
              </span>
            </div>
            {reserved > 0 && (
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-blue-500"></div>
                <span className="text-slate-700">
                  <strong>{reserved}</strong> reserved
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-slate-300"></div>
              <span className="text-slate-700">
                <strong>{available}</strong> available
              </span>
            </div>
          </div>
          <div className="text-slate-600 font-medium">
            {utilization.toFixed(0)}% full
          </div>
        </div>
      )}

      {/* Capacity Summary */}
      <div className="text-xs text-slate-500">
        Total capacity: <strong className="text-slate-700">{totalSeats}</strong> seats
      </div>
    </div>
  )
}

