'use client'

import { useState } from 'react'
import { exportToCSV, exportToJSON, formatDataForExport, exportChartAsImage } from '@/utils/export'

// Simple inline spinner component
const Spinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  }
  return (
    <div className={`${sizeClasses[size]} border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin`}></div>
  )
}

export default function ExportButton({ 
  data, 
  dataType = 'applications', 
  filename,
  chartId,
  className = '' 
}) {
  const [exporting, setExporting] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  const handleExportCSV = async () => {
    setExporting(true)
    try {
      const formattedData = formatDataForExport(data, dataType)
      const exportFilename = filename || `dashboard-${dataType}-${new Date().toISOString().split('T')[0]}.csv`
      exportToCSV(formattedData, exportFilename)
    } catch (error) {
      console.error('Error exporting to CSV:', error)
      alert('Failed to export data. Please try again.')
    } finally {
      setExporting(false)
      setShowMenu(false)
    }
  }

  const handleExportJSON = async () => {
    setExporting(true)
    try {
      const exportFilename = filename || `dashboard-${dataType}-${new Date().toISOString().split('T')[0]}.json`
      exportToJSON(data, exportFilename)
    } catch (error) {
      console.error('Error exporting to JSON:', error)
      alert('Failed to export data. Please try again.')
    } finally {
      setExporting(false)
      setShowMenu(false)
    }
  }

  const handleExportChart = async () => {
    if (!chartId) {
      alert('Chart ID not provided')
      return
    }
    
    setExporting(true)
    try {
      const exportFilename = filename || `chart-${chartId}-${new Date().toISOString().split('T')[0]}.png`
      await exportChartAsImage(chartId, exportFilename)
    } catch (error) {
      console.error('Error exporting chart:', error)
      alert('Failed to export chart. Make sure html2canvas is installed for PNG export, or the chart supports SVG export.')
    } finally {
      setExporting(false)
      setShowMenu(false)
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setShowMenu(!showMenu)}
        disabled={exporting}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {exporting ? (
          <>
            <Spinner size="sm" />
            <span>Exporting...</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Export</span>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </>
        )}
      </button>

      {showMenu && !exporting && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setShowMenu(false)}
          />
          <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg z-20">
            <div className="py-1">
              {data && (
                <>
                  <button
                    onClick={handleExportCSV}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <span>📊</span>
                    <span>Export as CSV</span>
                  </button>
                  <button
                    onClick={handleExportJSON}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <span>📄</span>
                    <span>Export as JSON</span>
                  </button>
                </>
              )}
              {chartId && (
                <button
                  onClick={handleExportChart}
                  className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <span>🖼️</span>
                  <span>Export Chart as Image</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

