'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

const COLORS = {
  pending: '#8b5cf6',        // Purple
  under_review: '#3b82f6',    // Blue
  interview_scheduled: '#06b6d4', // Cyan
  interview_completed: '#10b981', // Green
  accepted: '#22c55e',        // Bright Green
  rejected: '#ef4444',        // Red
  waitlisted: '#f59e0b',      // Amber
  enrolled: '#059669',        // Dark Green
}

export default function PipelineChart({ data = [], onSegmentClick }) {
  // Transform application data into pipeline format
  const pipelineData = [
    { name: 'Applied', value: data.find(d => d.status === 'pending')?.count || 0, fill: COLORS.pending },
    { name: 'In Review', value: data.find(d => d.status === 'under_review')?.count || 0, fill: COLORS.under_review },
    { name: 'Interview', value: (data.find(d => d.status === 'interview_scheduled')?.count || 0) + (data.find(d => d.status === 'interview_completed')?.count || 0), fill: COLORS.interview_scheduled },
    { name: 'Accepted', value: data.find(d => d.status === 'accepted')?.count || 0, fill: COLORS.accepted },
    { name: 'Enrolled', value: data.find(d => d.status === 'enrolled')?.count || 0, fill: COLORS.enrolled },
  ].filter(item => item.value > 0)

  const total = pipelineData.reduce((sum, item) => sum + item.value, 0)

  if (pipelineData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[400px] text-slate-500">
        <div className="text-center">
          <div className="text-sm">No application data available</div>
          <div className="text-xs mt-1">Applications will appear here once students apply</div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full" style={{ minHeight: '400px', height: '400px' }}>
      <ResponsiveContainer width="100%" height="100%" minHeight={400}>
        <BarChart 
          data={pipelineData} 
          layout="vertical"
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis type="number" tick={{ fontSize: 12 }} />
          <YAxis 
            dataKey="name" 
            type="category" 
            width={100}
            tick={{ fontSize: 12 }}
          />
          <Tooltip 
            formatter={(value, name, props) => {
              const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0
              return [
                `${value} applications (${percentage}%)`,
                props.payload?.name || name
              ]
            }}
          />
          <Bar 
            dataKey="value" 
            radius={[0, 8, 8, 0]}
            onClick={(data, index, e) => {
              if (onSegmentClick && data && data.payload) {
                // Map display name back to status
                const statusMap = {
                  'Applied': 'pending',
                  'In Review': 'under_review',
                  'Interview': 'interview_scheduled',
                  'Accepted': 'accepted',
                  'Enrolled': 'enrolled'
                }
                const name = data.payload.name || data.name
                const status = statusMap[name] || name.toLowerCase().replace(' ', '_')
                onSegmentClick(status)
              }
            }}
            style={{ cursor: onSegmentClick ? 'pointer' : 'default' }}
          >
            {pipelineData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

