'use client'

import { useState } from 'react'

export default function ShareButton({ view, dateRange, className = '' }) {
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [shareLink, setShareLink] = useState('')
  const [copied, setCopied] = useState(false)

  const generateShareLink = () => {
    if (typeof window === 'undefined') return ''
    const baseUrl = window.location.origin
    const params = new URLSearchParams()
    
    params.set('view', view)
    if (dateRange?.startDate) {
      params.set('startDate', dateRange.startDate)
    }
    if (dateRange?.endDate) {
      params.set('endDate', dateRange.endDate)
    }
    
    const link = `${baseUrl}/dashboard?${params.toString()}`
    setShareLink(link)
    return link
  }

  const handleShare = () => {
    const link = generateShareLink()
    setShowShareMenu(true)
    
    // Copy to clipboard
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareLink || generateShareLink()).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }

  const handleShareViaEmail = () => {
    const link = shareLink || generateShareLink()
    const subject = encodeURIComponent(`Dashboard View: ${view}`)
    const body = encodeURIComponent(`View this dashboard: ${link}`)
    if (typeof window !== 'undefined') {
      window.location.href = `mailto:?subject=${subject}&body=${body}`
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={handleShare}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
        <span>Share</span>
      </button>

      {showShareMenu && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setShowShareMenu(false)}
          />
          <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg z-20 p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Share Dashboard</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Shareable Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={shareLink || generateShareLink()}
                    readOnly
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-3 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                  >
                    {copied ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-200">
                <button
                  onClick={handleShareViaEmail}
                  className="flex-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  📧 Email
                </button>
                {navigator.share && (
                  <button
                    onClick={async () => {
                      try {
                        await navigator.share({
                          title: `Dashboard View: ${view}`,
                          text: `View this dashboard`,
                          url: shareLink || generateShareLink()
                        })
                      } catch (err) {
                        // User cancelled or error
                      }
                    }}
                    className="flex-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    📱 Share
                  </button>
                )}
              </div>

              <div className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                <p>Anyone with this link can view the dashboard with the current filters.</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

