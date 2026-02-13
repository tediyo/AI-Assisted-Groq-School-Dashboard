'use client'

import { useState, useEffect } from 'react'
import GlassCard from '@/components/ui/GlassCard'

const AVAILABLE_WIDGETS = {
  operational: [
    { id: 'stat-cards', name: 'Stat Cards', default: true },
    { id: 'pipeline-chart', name: 'Pipeline Chart', default: true },
    { id: 'program-status', name: 'Program Status', default: true },
    { id: 'marketing-sources', name: 'Marketing Sources', default: true },
    { id: 'notifications', name: 'Notifications', default: true },
  ],
  analytical: [
    { id: 'stat-cards', name: 'Stat Cards', default: true },
    { id: 'trend-chart', name: 'Trend Chart', default: true },
    { id: 'pipeline-chart', name: 'Pipeline Chart', default: true },
    { id: 'conversion-rate', name: 'Conversion Rate', default: true },
    { id: 'marketing-sources', name: 'Marketing Sources', default: true },
  ],
  strategic: [
    { id: 'stat-cards', name: 'Stat Cards', default: true },
    { id: 'kpi-progress', name: 'KPI Progress', default: true },
    { id: 'program-status', name: 'Program Status', default: true },
    { id: 'pipeline-chart', name: 'Pipeline Chart', default: true },
  ],
}

export default function DashboardCustomizer({ view, visibleWidgets, onWidgetToggle, onClose }) {
  const availableWidgets = AVAILABLE_WIDGETS[view] || []
  const defaultWidgets = availableWidgets.filter(w => w.default).map(w => w.id)
  
  // Initialize with visibleWidgets if provided, otherwise use defaults
  const [localWidgets, setLocalWidgets] = useState(() => {
    if (visibleWidgets && visibleWidgets.length > 0) {
      return visibleWidgets
    }
    return defaultWidgets
  })

  const handleToggle = (widgetId) => {
    const isCurrentlyVisible = localWidgets.includes(widgetId)
    const newWidgets = isCurrentlyVisible
      ? localWidgets.filter(id => id !== widgetId)
      : [...localWidgets, widgetId]
    setLocalWidgets(newWidgets)
    
    // Update parent immediately for real-time preview
    if (onWidgetToggle) {
      onWidgetToggle(widgetId, !isCurrentlyVisible)
    }
  }

  const handleSave = () => {
    // Save to localStorage
    if (typeof window !== 'undefined') {
      const key = `dashboard-widgets-${view}`
      localStorage.setItem(key, JSON.stringify(localWidgets))
    }
    
    // Close - onClose will handle saving the current state
    onClose()
  }

  const handleReset = () => {
    const defaultWidgets = availableWidgets
      .filter(w => w.default)
      .map(w => w.id)
    setLocalWidgets(defaultWidgets)
    
    // Update parent immediately for real-time preview
    if (onWidgetToggle) {
      // First, remove all current widgets
      localWidgets.forEach(widgetId => {
        if (!defaultWidgets.includes(widgetId)) {
          onWidgetToggle(widgetId, false)
        }
      })
      // Then, add default widgets
      defaultWidgets.forEach(widgetId => {
        if (!localWidgets.includes(widgetId)) {
          onWidgetToggle(widgetId, true)
        }
      })
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <GlassCard className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Customize Dashboard</h2>
            <button
              onClick={onClose}
              className="text-slate-500 hover:text-slate-700 text-2xl"
            >
              ×
            </button>
          </div>

          <div className="mb-6">
            <p className="text-sm text-slate-600 mb-4">
              Select which widgets to display on your {view} dashboard
            </p>
            
            <div className="space-y-2">
              {availableWidgets.map(widget => (
                <label
                  key={widget.id}
                  className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={localWidgets.includes(widget.id)}
                    onChange={() => handleToggle(widget.id)}
                    className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                  />
                  <span className="flex-1 text-slate-700">{widget.name}</span>
                  {widget.default && (
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                      Default
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              onClick={handleReset}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Reset to Defaults
            </button>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  )
}

