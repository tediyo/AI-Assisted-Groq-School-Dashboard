'use client'

import { useState } from 'react'
import Select from '@/components/ui/Select'

const PRESETS = {
  today: { label: 'Today', days: 0 },
  last7: { label: 'Last 7 days', days: 7 },
  last30: { label: 'Last 30 days', days: 30 },
  thisMonth: { label: 'This month', days: null },
  thisYear: { label: 'This year', days: null },
  custom: { label: 'Custom range', days: null },
}

export default function DateRangeSelector({ value, onChange }) {
  const [selectedPreset, setSelectedPreset] = useState('last30')

  const handlePresetChange = (preset) => {
    setSelectedPreset(preset)
    
    if (preset === 'custom') {
      // For custom, we'd show date pickers (simplified for now)
      onChange({ preset: 'custom', startDate: null, endDate: null })
      return
    }

    const presetConfig = PRESETS[preset]
    if (!presetConfig) return

    const endDate = new Date()
    endDate.setHours(23, 59, 59, 999)

    let startDate = new Date()
    
    if (preset === 'today') {
      startDate.setHours(0, 0, 0, 0)
    } else if (preset === 'thisMonth') {
      startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1)
    } else if (preset === 'thisYear') {
      startDate = new Date(endDate.getFullYear(), 0, 1)
    } else if (presetConfig.days !== null) {
      startDate.setDate(endDate.getDate() - presetConfig.days)
      startDate.setHours(0, 0, 0, 0)
    }

    onChange({
      preset,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      label: presetConfig.label
    })
  }

  return (
    <div className="flex items-center gap-2">
      <Select 
        value={selectedPreset} 
        onChange={(e) => handlePresetChange(e.target.value)}
        className="text-sm border-gray-300"
      >
        {Object.entries(PRESETS).map(([key, config]) => (
          <option key={key} value={key}>{config.label}</option>
        ))}
      </Select>
      {value?.label && (
        <span className="text-xs text-gray-500 font-medium">
          {value.label}
        </span>
      )}
    </div>
  )
}

