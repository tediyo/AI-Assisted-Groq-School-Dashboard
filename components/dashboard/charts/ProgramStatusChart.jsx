'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

const COLORS = {
  active: '#22c55e',    // Green
  full: '#ef4444',      // Red
  closed: '#6b7280',    // Gray
  draft: '#9ca3af',     // Light Gray
}

export default function ProgramStatusChart({ programs = [] }) {
  // Transform programs into chart data
  const chartData = programs.map(program => ({
    name: program.name || program.title || 'Unnamed Program',
    active: program.open && program.status === 'active' ? 1 : 0,
    full: program.open && program.status === 'full' ? 1 : 0,
    closed: !program.open || program.status === 'closed' ? 1 : 0,
    draft: program.status === 'draft' ? 1 : 0,
  }))

  if (programs.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-slate-500">
        <div className="text-center">
          <div className="text-sm">No programs available</div>
          <div className="text-xs mt-1">Create programs to see status breakdown</div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full" style={{ minHeight: '300px', height: '300px' }}>
      <ResponsiveContainer width="100%" height="100%" minHeight={300}>
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="name" 
            angle={-45} 
            textAnchor="end" 
            height={80}
            tick={{ fontSize: 12 }}
          />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip 
            formatter={(value, name) => {
              const labels = {
                active: 'Active',
                full: 'Full',
                closed: 'Closed',
                draft: 'Draft'
              }
              return [`${value}`, labels[name] || name]
            }}
          />
          <Legend 
            formatter={(value) => {
              const labels = {
                active: 'Active',
                full: 'Full',
                closed: 'Closed',
                draft: 'Draft'
              }
              return labels[value] || value
            }}
          />
          <Bar dataKey="active" stackId="status" fill={COLORS.active} />
          <Bar dataKey="full" stackId="status" fill={COLORS.full} />
          <Bar dataKey="closed" stackId="status" fill={COLORS.closed} />
          <Bar dataKey="draft" stackId="status" fill={COLORS.draft} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

