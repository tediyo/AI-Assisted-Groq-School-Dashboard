/**
 * Export utilities for dashboard data
 * NOTE: These functions use browser APIs and should only be called on the client side
 */

/**
 * Export data to CSV format
 */
export function exportToCSV(data, filename = 'dashboard-export.csv') {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    console.warn('exportToCSV can only be used in the browser')
    return
  }
  
  if (!data || data.length === 0) {
    console.warn('No data to export')
    return
  }

  // Get headers from first object
  const headers = Object.keys(data[0])
  
  // Create CSV content
  const csvContent = [
    // Headers
    headers.map(h => `"${h}"`).join(','),
    // Data rows
    ...data.map(row => 
      headers.map(header => {
        const value = row[header]
        // Handle null/undefined
        if (value === null || value === undefined) return '""'
        // Handle objects/arrays
        if (typeof value === 'object') return `"${JSON.stringify(value)}"`
        // Escape quotes and wrap in quotes
        return `"${String(value).replace(/"/g, '""')}"`
      }).join(',')
    )
  ].join('\n')

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
}

/**
 * Export chart as PNG image
 */
export function exportChartAsImage(chartId, filename = 'chart-export.png') {
  return new Promise((resolve, reject) => {
    try {
      // Find the chart container
      const chartElement = document.getElementById(chartId) || 
                          document.querySelector(`[data-chart-id="${chartId}"]`)
      
      if (!chartElement) {
        reject(new Error('Chart element not found'))
        return
      }

      // Use html2canvas if available, otherwise fallback to SVG
      if (window.html2canvas) {
        window.html2canvas(chartElement, {
          backgroundColor: '#ffffff',
          scale: 2,
          logging: false
        }).then(canvas => {
          canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.setAttribute('href', url)
            link.setAttribute('download', filename)
            link.style.visibility = 'hidden'
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
            resolve()
          }, 'image/png')
        }).catch(reject)
      } else {
        // Fallback: Try to export SVG if it's an SVG chart
        const svg = chartElement.querySelector('svg')
        if (svg) {
          const svgData = new XMLSerializer().serializeToString(svg)
          const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
          const url = URL.createObjectURL(svgBlob)
          const link = document.createElement('a')
          link.setAttribute('href', url)
          link.setAttribute('download', filename.replace('.png', '.svg'))
          link.style.visibility = 'hidden'
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
          resolve()
        } else {
          reject(new Error('Chart export not supported. Install html2canvas for PNG export.'))
        }
      }
    } catch (error) {
      reject(error)
    }
  })
}

/**
 * Export dashboard data as JSON
 */
export function exportToJSON(data, filename = 'dashboard-export.json') {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    console.warn('exportToJSON can only be used in the browser')
    return
  }
  
  const jsonContent = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
}

/**
 * Format data for export
 */
export function formatDataForExport(data, type = 'applications') {
  if (type === 'applications') {
    return data.map(app => ({
      'Application ID': app.id,
      'Student Name': app.student_name || app.name || 'N/A',
      'Email': app.email || 'N/A',
      'Program': app.course_name || app.program || 'N/A',
      'Status': app.status || 'N/A',
      'Submitted Date': app.created_at ? new Date(app.created_at).toLocaleDateString() : 'N/A',
      'Marketing Source': app.additional_info?.marketing_source || app.marketing_source || 'N/A',
    }))
  }
  
  if (type === 'pipeline') {
    return data.map(item => ({
      'Status': item.status || item.name,
      'Count': item.count || item.value,
      'Percentage': item.percentage || 'N/A'
    }))
  }
  
  if (type === 'stats') {
    return Object.entries(data).map(([key, value]) => ({
      'Metric': key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      'Value': value
    }))
  }
  
  return data
}

