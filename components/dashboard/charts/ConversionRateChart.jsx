'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

const COLORS = {
  accepted: '#22c55e',    // Green
  rejected: '#ef4444',    // Red
  pending: '#8b5cf6',     // Purple
  under_review: '#3b82f6', // Blue
}

export default function ConversionRateChart({ data = [] }) {
  // Calculate conversion rates by status
  const total = data.reduce((sum, item) => sum + item.count, 0)
  
  const chartData = [
    {
      name: 'Accepted',
      value: data.find(d => d.status === 'accepted')?.count || 0,
      rate: total > 0 ? ((data.find(d => d.status === 'accepted')?.count || 0) / total * 100).toFixed(1) : 0,
      fill: COLORS.accepted
    },
    {
      name: 'Rejected',
      value: data.find(d => d.status === 'rejected')?.count || 0,
      rate: total > 0 ? ((data.find(d => d.status === 'rejected')?.count || 0) / total * 100).toFixed(1) : 0,
      fill: COLORS.rejected
    },
    {
      name: 'Pending',
      value: data.find(d => d.status === 'pending')?.count || 0,
      rate: total > 0 ? ((data.find(d => d.status === 'pending')?.count || 0) / total * 100).toFixed(1) : 0,
      fill: COLORS.pending
    },
    {
      name: 'In Review',
      value: data.find(d => d.status === 'under_review')?.count || 0,
      rate: total > 0 ? ((data.find(d => d.status === 'under_review')?.count || 0) / total * 100).toFixed(1) : 0,
      fill: COLORS.under_review
    },
  ].filter(item => item.value > 0)

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-slate-500">
        <div className="text-center">
          <div className="text-sm">No conversion data available</div>
          <div className="text-xs mt-1">Conversion rates will appear when applications are processed</div>
        </div>
      </div>
    )
  }

  const overallConversion = total > 0 
    ? ((data.find(d => d.status === 'accepted')?.count || 0) / total * 100).toFixed(1)
    : 0

  return (
    <div className="w-full" style={{ minHeight: '300px', height: '300px' }}>
      <div className="mb-4 text-center">
        <div className="text-3xl font-bold text-slate-900">{overallConversion}%</div>
        <div className="text-sm text-slate-500">Overall Conversion Rate</div>
      </div>
      <div className="w-full" style={{ minHeight: '250px', height: '250px' }}>
      <ResponsiveContainer width="100%" height="100%" minHeight={250}>
        <BarChart 
          data={chartData} 
          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="name" 
            tick={{ fontSize: 12 }}
          />
          <YAxis 
            tick={{ fontSize: 12 }}
            label={{ value: 'Percentage', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip 
            formatter={(value, name, props) => {
              if (name === 'rate') {
                return [`${props.payload.rate}%`, 'Conversion Rate']
              }
              return [`${value} applications`, name]
            }}
          />
          <Legend />
          <Bar dataKey="rate" name="Conversion Rate" radius={[8, 8, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      </div>
    </div>
  )
}

