'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

export default function TrendChart({ data = [], dateRange = null }) {
  // Transform data into time series format
  // data should be an array of { date, value, label } objects
  const chartData = data.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    value: item.value,
    label: item.label || 'Applications'
  }))

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-slate-500">
        <div className="text-center">
          <div className="text-sm">No trend data available</div>
          <div className="text-xs mt-1">Historical data will appear here</div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full" style={{ minHeight: '300px', height: '300px' }}>
      <ResponsiveContainer width="100%" height="100%" minHeight={300}>
        <LineChart 
          data={chartData} 
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12 }}
            angle={-45}
            textAnchor="end"
            height={60}
          />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip 
            formatter={(value, name) => [
              `${value} applications`,
              name || 'Applications'
            ]}
          />
          <Legend />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke="#3b82f6" 
            strokeWidth={2}
            dot={{ fill: '#3b82f6', r: 4 }}
            activeDot={{ r: 6 }}
            name="Applications"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

