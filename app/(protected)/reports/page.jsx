'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import GlassCard from '@/components/ui/GlassCard'
import StatCard from '@/components/ui/StatCard'
import DateRangeSelector from '@/components/dashboard/DateRangeSelector'
import { 
  getEnrollmentTrends, 
  getMarketingSourceAnalysis, 
  getPipelineEfficiency, 
  getDemographicsReport,
  getConversionRateAnalysis 
} from '@/services/reports'
import { exportToCSV, exportToJSON } from '@/utils/export'

// Dynamically import heavy recharts components to reduce initial bundle size
const LineChart = dynamic(() => import('recharts').then(mod => mod.LineChart), { ssr: false })
const Line = dynamic(() => import('recharts').then(mod => mod.Line), { ssr: false })
const BarChart = dynamic(() => import('recharts').then(mod => mod.BarChart), { ssr: false })
const Bar = dynamic(() => import('recharts').then(mod => mod.Bar), { ssr: false })
const PieChart = dynamic(() => import('recharts').then(mod => mod.PieChart), { ssr: false })
const Pie = dynamic(() => import('recharts').then(mod => mod.Pie), { ssr: false })
const Cell = dynamic(() => import('recharts').then(mod => mod.Cell), { ssr: false })
const XAxis = dynamic(() => import('recharts').then(mod => mod.XAxis), { ssr: false })
const YAxis = dynamic(() => import('recharts').then(mod => mod.YAxis), { ssr: false })
const CartesianGrid = dynamic(() => import('recharts').then(mod => mod.CartesianGrid), { ssr: false })
const Tooltip = dynamic(() => import('recharts').then(mod => mod.Tooltip), { ssr: false })
const Legend = dynamic(() => import('recharts').then(mod => mod.Legend), { ssr: false })
const ResponsiveContainer = dynamic(() => import('recharts').then(mod => mod.ResponsiveContainer), { ssr: false })

// Simple inline spinner component
const Spinner = ({ size = 'md', text }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  }
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sizeClasses[size]} border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin`}></div>
      {text && <div className="text-sm text-gray-600">{text}</div>}
    </div>
  )
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4']

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('enrollment')
  const [dateRange, setDateRange] = useState(() => {
    // Initialize date range only on client side
    if (typeof window === 'undefined') {
      return {
        preset: 'last30',
        startDate: new Date().toISOString(),
        endDate: new Date().toISOString(),
        label: 'Last 30 days'
      }
    }
    return {
      preset: 'last30',
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date().toISOString(),
      label: 'Last 30 days'
    }
  })
  const [loading, setLoading] = useState(true) // Start with true like courses2
  const abortControllerRef = useRef(null)

  const [enrollmentData, setEnrollmentData] = useState({ trends: [], yoy: 0, qoq: 0, mom: 0 })
  const [marketingData, setMarketingData] = useState({ sources: [], total: 0, conversionBySource: {} })
  const [pipelineData, setPipelineData] = useState({ stages: [], avgTimeByStage: {}, dropoffRates: {}, totalTime: 0 })
  const [demographicsData, setDemographicsData] = useState({ ageGroups: {}, genders: {}, countries: {}, education: {} })
  const [conversionData, setConversionData] = useState({ overall: 0, byProgram: [], bySource: [], byMonth: [] })

  useEffect(() => {
    // Only load data on client side
    if (typeof window === 'undefined') return
    
    // Cancel previous request if still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Remove debounce delay - load immediately like courses2
    loadReportData()
  }, [activeTab, dateRange])

  const loadReportData = async () => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller
    const controller = new AbortController()
    abortControllerRef.current = controller
    
    setLoading(true)
    try {
      const range = {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      }

      let dataPromise
      switch (activeTab) {
        case 'enrollment':
          dataPromise = getEnrollmentTrends(range, { signal: controller.signal })
          break
        case 'marketing':
          dataPromise = getMarketingSourceAnalysis(range, { signal: controller.signal })
          break
        case 'pipeline':
          dataPromise = getPipelineEfficiency(range, { signal: controller.signal })
          break
        case 'demographics':
          dataPromise = getDemographicsReport(range, { signal: controller.signal })
          break
        case 'conversion':
          dataPromise = getConversionRateAnalysis(range, { signal: controller.signal })
          break
        default:
          setLoading(false)
          return
      }

      const result = await dataPromise
      
      // Check if request was aborted
      if (controller.signal.aborted) {
        return
      }

      switch (activeTab) {
        case 'enrollment':
          setEnrollmentData(result)
          break
        case 'marketing':
          setMarketingData(result)
          break
        case 'pipeline':
          setPipelineData(result)
          break
        case 'demographics':
          setDemographicsData(result)
          break
        case 'conversion':
          setConversionData(result)
          break
      }
    } catch (error) {
      // Ignore abort errors
      if (error.name === 'AbortError' || error.message?.includes('aborted')) {
        return
      }
      
      console.error('Error loading report data:', error)
      switch (activeTab) {
        case 'enrollment':
          setEnrollmentData({ trends: [], yoy: 0, qoq: 0, mom: 0 })
          break
        case 'marketing':
          setMarketingData({ sources: [], total: 0, conversionBySource: {} })
          break
        case 'pipeline':
          setPipelineData({ stages: [], avgTimeByStage: {}, dropoffRates: {}, totalTime: 0 })
          break
        case 'demographics':
          setDemographicsData({ ageGroups: {}, genders: {}, countries: {}, education: {} })
          break
        case 'conversion':
          setConversionData({ overall: 0, byProgram: [], bySource: [], byMonth: [] })
          break
      }
    } finally {
      // Only clear loading if request wasn't aborted
      if (!controller.signal.aborted) {
        setLoading(false)
      }
      abortControllerRef.current = null
    }
  }

  const handleExport = (format) => {
    let data = []
    let filename = 'report'

    switch (activeTab) {
      case 'enrollment':
        data = enrollmentData.trends.map(t => ({
          Month: t.month,
          Applications: t.applications,
          Enrolled: t.enrolled,
          'Conversion Rate (%)': t.conversionRate
        }))
        filename = 'enrollment-trends'
        break
      case 'marketing':
        data = marketingData.sources.map(s => ({
          Source: s.name,
          'Total Applications': s.total,
          Accepted: s.accepted,
          Enrolled: s.enrolled,
          'Conversion Rate (%)': s.conversionRate,
          'Enrollment Rate (%)': s.enrollmentRate
        }))
        filename = 'marketing-source-analysis'
        break
      case 'pipeline':
        data = pipelineData.stages.map(s => ({
          Stage: s.name,
          Count: s.count,
          'Percentage (%)': s.percentage
        }))
        filename = 'pipeline-efficiency'
        break
      case 'demographics':
        data = [
          ...Object.entries(demographicsData.ageGroups).map(([age, count]) => ({
            Category: 'Age Group',
            Value: age,
            Count: count
          })),
          ...Object.entries(demographicsData.genders).map(([gender, count]) => ({
            Category: 'Gender',
            Value: gender,
            Count: count
          })),
          ...Object.entries(demographicsData.countries).map(([country, count]) => ({
            Category: 'Country',
            Value: country,
            Count: count
          }))
        ]
        filename = 'demographics-report'
        break
      case 'conversion':
        data = conversionData.byProgram.map(p => ({
          Program: p.name,
          'Total Applications': p.total,
          Accepted: p.accepted,
          'Conversion Rate (%)': p.rate
        }))
        filename = 'conversion-rate-analysis'
        break
    }

    if (format === 'csv') {
      exportToCSV(data, `${filename}-${new Date().toISOString().split('T')[0]}.csv`)
    } else if (format === 'json') {
      exportToJSON(data, `${filename}-${new Date().toISOString().split('T')[0]}.json`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Analytics & Reports</h1>
          <DateRangeSelector value={dateRange} onChange={setDateRange} />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleExport('csv')}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            📥 Export CSV
          </button>
          <button
            onClick={() => handleExport('json')}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            📥 Export JSON
          </button>
        </div>
      </div>

      <div className="border-b border-slate-200">
        <div className="flex gap-1 overflow-x-auto">
          {[
            { id: 'enrollment', label: '📈 Enrollment Trends', icon: '📈' },
            { id: 'marketing', label: '📢 Marketing Sources', icon: '📢' },
            { id: 'pipeline', label: '⚙️ Pipeline Efficiency', icon: '⚙️' },
            { id: 'demographics', label: '👥 Demographics', icon: '👥' },
            { id: 'conversion', label: '🎯 Conversion Rates', icon: '🎯' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16">
          <Spinner 
            size="lg" 
            text={activeTab === 'enrollment' ? 'Loading enrollment trends...' : activeTab === 'marketing' ? 'Loading marketing analysis...' : activeTab === 'pipeline' ? 'Loading pipeline metrics...' : activeTab === 'demographics' ? 'Loading demographics...' : 'Loading conversion rates...'} 
          />
        </div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'enrollment' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-3 gap-4">
                <StatCard label="Year-over-Year" value={`${enrollmentData.yoy > 0 ? '+' : ''}${enrollmentData.yoy}%`} icon="📈" tone="emerald" />
                <StatCard label="Quarter-over-Quarter" value={`${enrollmentData.qoq > 0 ? '+' : ''}${enrollmentData.qoq}%`} icon="📊" tone="blue" />
                <StatCard label="Month-over-Month" value={`${enrollmentData.mom > 0 ? '+' : ''}${enrollmentData.mom}%`} icon="📅" tone="indigo" />
              </div>
              <GlassCard title="Enrollment Trends Over Time" subtitle="Monthly application and enrollment data">
                <div style={{ minHeight: '400px', height: '400px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={enrollmentData.trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="applications" stroke="#3b82f6" strokeWidth={2} name="Applications" />
                      <Line type="monotone" dataKey="enrolled" stroke="#10b981" strokeWidth={2} name="Enrolled" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>
            </div>
          )}

          {activeTab === 'marketing' && !loading && (
            <div className="space-y-6">
              <StatCard label="Total Applications" value={marketingData.total} icon="📊" tone="slate" />
              <div className="grid md:grid-cols-2 gap-6">
                <GlassCard title="Applications by Source" subtitle="Distribution of applications">
                  <div style={{ minHeight: '350px', height: '350px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={marketingData.sources}
                          dataKey="total"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        >
                          {marketingData.sources.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
                <GlassCard title="Conversion Rate by Source" subtitle="Acceptance rates">
                  <div style={{ minHeight: '350px', height: '350px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={marketingData.sources}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="conversionRate" fill="#3b82f6" name="Conversion Rate (%)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
              </div>
            </div>
          )}

          {activeTab === 'pipeline' && !loading && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-3 gap-4">
                <StatCard 
                  label="Avg. Review Time" 
                  value={`${pipelineData.avgTimeByStage['pending_to_review'] || 0}d`} 
                  icon="⏱️" 
                  tone="blue" 
                />
                <StatCard 
                  label="Avg. Decision Time" 
                  value={`${pipelineData.avgTimeByStage['review_to_decision'] || 0}d`} 
                  icon="⚡" 
                  tone="indigo" 
                />
                <StatCard 
                  label="Avg. Enrollment Time" 
                  value={`${pipelineData.avgTimeByStage['decision_to_enrollment'] || 0}d`} 
                  icon="📝" 
                  tone="emerald" 
                />
              </div>
              <GlassCard title="Pipeline Stages Distribution" subtitle="Applications by status">
                <div style={{ minHeight: '400px', height: '400px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pipelineData.stages}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-45} textAnchor="end" height={80} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#3b82f6" name="Applications" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>
            </div>
          )}

          {activeTab === 'demographics' && !loading && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <GlassCard title="Age Distribution" subtitle="Applications by age group">
                  <div style={{ minHeight: '300px', height: '300px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={Object.entries(demographicsData.ageGroups).map(([name, value]) => ({ name, value }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
                <GlassCard title="Gender Distribution" subtitle="Applications by gender">
                  <div style={{ minHeight: '300px', height: '300px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={Object.entries(demographicsData.genders).map(([name, value]) => ({ name, value }))}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label
                        >
                          {Object.entries(demographicsData.genders).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
              </div>
            </div>
          )}

          {activeTab === 'conversion' && !loading && (
            <div className="space-y-6">
              <StatCard label="Overall Conversion Rate" value={`${conversionData.overall}%`} icon="🎯" tone="emerald" />
              <div className="grid md:grid-cols-2 gap-6">
                <GlassCard title="Conversion by Program" subtitle="Acceptance rates per program">
                  <div style={{ minHeight: '400px', height: '400px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={conversionData.byProgram.slice(0, 10)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="rate" fill="#3b82f6" name="Conversion Rate (%)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
                <GlassCard title="Conversion by Marketing Source" subtitle="Acceptance rates by source">
                  <div style={{ minHeight: '400px', height: '400px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={conversionData.bySource}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="rate" fill="#10b981" name="Conversion Rate (%)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

