'use client'

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#6366f1']

export default function MarketingSourceWidget({ applications = [], onSourceClick }) {
  // Extract marketing sources from applications
  // If marketing_source field doesn't exist, we'll use a default or extract from additional_info
  const sourceMap = new Map()
  
  applications.forEach(app => {
    // Try to get marketing source from additional_info or use default
    const source = app.additional_info?.marketing_source || 
                   app.marketing_source || 
                   'Unknown'
    sourceMap.set(source, (sourceMap.get(source) || 0) + 1)
  })

  const chartData = Array.from(sourceMap.entries()).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value
  })).sort((a, b) => b.value - a.value)

  const total = chartData.reduce((sum, item) => sum + item.value, 0)

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-slate-500">
        <div className="text-center">
          <div className="text-sm">No marketing source data</div>
          <div className="text-xs mt-1">Marketing sources will appear when applications include this information</div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full" style={{ minHeight: '300px', height: '300px' }}>
      <ResponsiveContainer width="100%" height="100%" minHeight={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
            onClick={(data) => {
              if (onSourceClick && data) {
                onSourceClick(data.name)
              }
            }}
            style={{ cursor: onSourceClick ? 'pointer' : 'default' }}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value) => [
              `${value} applications`,
              `${total > 0 ? ((value / total) * 100).toFixed(1) : 0}% of total`
            ]}
          />
          <Legend 
            verticalAlign="bottom" 
            height={36}
            formatter={(value) => {
              const item = chartData.find(d => d.name === value)
              return item ? `${value} (${item.value})` : value
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

