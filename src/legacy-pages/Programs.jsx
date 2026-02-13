import AppLayout from '../components/layout/AppLayout'
import GlassCard from '../components/ui/GlassCard'
import StatCard from '../components/ui/StatCard'
import Table from '../components/ui/Table'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Loader from '../components/ui/Loader'
import ProgramForm from '../components/programs/ProgramForm'
import ProgramDetail from '../components/programs/ProgramDetail'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import CapacityIndicator from '../components/programs/CapacityIndicator'
import { useProgramsStore } from '../store/programs'
import { getProgramsWithCapacity } from '../services/programs'
import { useMemo, useState, useEffect } from 'react'

export default function ProgramsPage() {
  const programs = useProgramsStore((s) => s.programs)
  const loading = useProgramsStore((s) => s.loading)
  const error = useProgramsStore((s) => s.error)
  const fetchPrograms = useProgramsStore((s) => s.fetchPrograms)
  const createProgram = useProgramsStore((s) => s.createProgram)
  const updateProgram = useProgramsStore((s) => s.updateProgram)
  const deleteProgram = useProgramsStore((s) => s.deleteProgram)
  const deletePrograms = useProgramsStore((s) => s.deletePrograms)

  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [viewingId, setViewingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [modalityFilter, setModalityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [programsWithCapacity, setProgramsWithCapacity] = useState([])
  const [selectedPrograms, setSelectedPrograms] = useState(new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false)

  useEffect(() => {
    // Fetch all programs (default limit is 1000 in store)
    fetchPrograms()
    loadCapacityData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only on mount, store handles caching and persistence

  const loadCapacityData = async () => {
    try {
      const data = await getProgramsWithCapacity()
      setProgramsWithCapacity(data)
    } catch (error) {
      console.error('Error loading capacity data:', error)
    }
  }

  const stats = useMemo(() => ({
    total: programs.length,
    open: programs.filter((p) => p.open).length,
    closed: programs.filter((p) => !p.open).length,
    totalSeats: programs.reduce((sum, p) => sum + (p.seats || 0), 0),
  }), [programs])

  // Clear selection when filters change
  useEffect(() => {
    setSelectedPrograms(new Set())
  }, [searchQuery, modalityFilter, statusFilter])

  // Filter programs
  const filteredPrograms = useMemo(() => {
    return programs.filter((p) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const matchesSearch = 
          p.name?.toLowerCase().includes(query) ||
          p.title?.toLowerCase().includes(query) ||
          p.course_code?.toLowerCase().includes(query) ||
          p.category?.toLowerCase().includes(query)
        if (!matchesSearch) return false
      }

      // Modality filter
      if (modalityFilter !== 'all') {
        const modality = p.modality?.toLowerCase() || ''
        if (modalityFilter === 'online' && !modality.includes('online')) return false
        if (modalityFilter === 'on-campus' && !modality.includes('campus') && !modality.includes('on-site')) return false
        if (modalityFilter === 'hybrid' && !modality.includes('hybrid')) return false
      }

      // Status filter
      if (statusFilter === 'open' && !p.open) return false
      if (statusFilter === 'closed' && p.open) return false

      return true
    })
  }, [programs, searchQuery, modalityFilter, statusFilter])

  // Toggle selection for a single program
  const toggleSelection = (id) => {
    setSelectedPrograms(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Toggle select all
  const toggleSelectAll = () => {
    if (selectedPrograms.size === filteredPrograms.length) {
      setSelectedPrograms(new Set())
    } else {
      setSelectedPrograms(new Set(filteredPrograms.map(p => p.id)))
    }
  }

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedPrograms.size === 0) return
    
    setShowBulkDeleteConfirm(true)
  }

  const confirmBulkDelete = async () => {
    if (selectedPrograms.size === 0) return
    
    setShowBulkDeleteConfirm(false)
    setBulkDeleting(true)
    try {
      await deletePrograms(Array.from(selectedPrograms))
      setSelectedPrograms(new Set())
      setBulkDeleting(false)
      // Refresh capacity data
      await loadCapacityData()
    } catch (error) {
      console.error('Error deleting programs:', error)
      setBulkDeleting(false)
    }
  }

  const columns = [
    { 
      header: (
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={filteredPrograms.length > 0 && selectedPrograms.size === filteredPrograms.length}
            onChange={toggleSelectAll}
            className="w-4 h-4 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
          />
          <span>Program</span>
        </div>
      ), 
      accessor: 'checkbox' 
    },
    { header: 'Program', accessor: 'name' },
    { header: 'Modality', accessor: 'modality' },
    { header: 'Fee', accessor: 'fee' },
    { header: 'Capacity', accessor: 'capacity' },
    { header: 'Deadline', accessor: 'deadline' },
    { header: 'Status', accessor: 'status' },
    { header: 'Actions', accessor: 'actions' },
  ]

  const rows = filteredPrograms.map((p) => {
    const capacityData = programsWithCapacity.find(c => c.id === p.id)?.capacity || {
      totalSeats: p.seats || 0,
      enrolled: 0,
      reserved: 0,
      available: p.seats || 0,
      utilization: 0,
    }

    const deadline = p.application_deadline || p.deadline
    const deadlineDate = deadline ? new Date(deadline) : null
    const isDeadlinePassed = deadlineDate && deadlineDate < new Date()
    const daysUntilDeadline = deadlineDate 
      ? Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24))
      : null

    const isSelected = selectedPrograms.has(p.id)

    return {
      ...p,
      checkbox: (
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => toggleSelection(p.id)}
          className="w-4 h-4 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
        />
      ),
      name: (
        <div>
          <div className="font-semibold text-slate-900">{p.name || p.title || 'Untitled Program'}</div>
          {p.course_code && (
            <div className="text-xs text-slate-500 mt-0.5">{p.course_code}</div>
          )}
        </div>
      ),
      modality: (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
          {p.modality === 'Online' && '🌐'}
          {p.modality === 'Hybrid' && '🔄'}
          {p.modality === 'On-campus' && '🏫'}
          {p.modality || 'N/A'}
        </span>
      ),
      fee: (
        <span className="font-medium text-slate-900">
          {p.fee > 0 ? `$${p.fee.toLocaleString()}` : <span className="text-emerald-600">Free</span>}
        </span>
      ),
      capacity: (
        <div className="min-w-[200px]">
          <CapacityIndicator
            totalSeats={capacityData.totalSeats}
            enrolled={capacityData.enrolled}
            reserved={capacityData.reserved}
            available={capacityData.available}
            showLabels={false}
            size="sm"
          />
          <div className="text-xs text-slate-600 mt-1">
            {capacityData.enrolled}/{capacityData.totalSeats} enrolled
            {capacityData.reserved > 0 && ` • ${capacityData.reserved} reserved`}
          </div>
        </div>
      ),
      deadline: deadline ? (
        <div className="min-w-[120px]">
          <div className={`text-xs font-medium ${
            isDeadlinePassed 
              ? 'text-red-600' 
              : daysUntilDeadline !== null && daysUntilDeadline <= 7
              ? 'text-amber-600'
              : 'text-slate-700'
          }`}>
            {deadlineDate.toLocaleDateString()}
          </div>
          {daysUntilDeadline !== null && (
            <div className={`text-xs ${
              isDeadlinePassed 
                ? 'text-red-500' 
                : daysUntilDeadline <= 7
                ? 'text-amber-500'
                : 'text-slate-500'
            }`}>
              {isDeadlinePassed 
                ? 'Passed' 
                : daysUntilDeadline === 0
                ? 'Today'
                : daysUntilDeadline === 1
                ? 'Tomorrow'
                : `${daysUntilDeadline} days left`}
            </div>
          )}
        </div>
      ) : (
        <span className="text-xs text-slate-400">No deadline</span>
      ),
      status: (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          p.open 
            ? 'bg-emerald-100 text-emerald-800' 
            : 'bg-slate-100 text-slate-600'
        }`}>
          {p.open ? '✓ Open' : '✗ Closed'}
        </span>
      ),
      actions: (
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewingId(p.id)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 hover:border-slate-400 transition-colors"
            title="View details"
          >
            View
          </button>
          <button
            onClick={() => onEdit(p.id)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 hover:border-slate-400 transition-colors"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(p.id)}
            className="px-3 py-1.5 rounded-lg border border-red-300 bg-white text-red-600 text-xs font-medium hover:bg-red-50 hover:border-red-400 transition-colors"
          >
            Delete
          </button>
        </div>
      ),
    }
  })

  const onCreate = () => { setEditing(null); setShowForm(true) }
  const onEdit = (id) => { 
    setViewingId(null)
    setEditing(programs.find((p) => p.id === id))
    setShowForm(true) 
  }
  const onDelete = (id) => { setDeletingId(id) }
  const onView = (id) => { setViewingId(id) }
  
  const handleConfirmDelete = async () => {
    if (deletingId) {
      try {
        await deleteProgram(deletingId)
        // Refresh capacity data after delete
        await loadCapacityData()
        setDeletingId(null)
      } catch (error) {
        console.error('Error deleting program:', error)
        // Error will be shown in the error state from the store
        setDeletingId(null)
      }
    }
  }
  
  const handleCancelDelete = () => {
    setDeletingId(null)
  }

  const [submitError, setSubmitError] = useState('')

  const handleSubmit = async (payload) => {
    console.log('Programs.handleSubmit called with:', payload)
    setSubmitError('')
    try {
      // Map to simple list model while retaining detailed payload in store
      const mapped = {
        ...payload,
        name: payload.title,
        modality: payload.modality,
        fee: payload.tuition,
        seats: payload.credits,
      }
      console.log('Mapped payload:', mapped)
      if (editing) {
        console.log('Updating program:', editing.id)
        await updateProgram(editing.id, mapped)
      } else {
        console.log('Creating new program')
        await createProgram(mapped)
      }
      console.log('Program saved successfully, closing form')
      // Close form immediately - don't wait for capacity data
      setShowForm(false)
      setEditing(null)
      // Refresh capacity data in background (non-blocking)
      loadCapacityData().catch(err => {
        console.warn('Error refreshing capacity data (non-critical):', err)
      })
    } catch (error) {
      console.error('Error saving program:', error)
      const errorMessage = error.message || 'Failed to save program. Please check console for details.'
      setSubmitError(errorMessage)
      // Re-throw so form can show the error
      throw error
    }
  }

  return (
    <AppLayout title="Programs">
      <div className="grid gap-8 pb-8">
        {/* Error messages removed - errors are logged to console only */}

        {/* Stats Cards */}
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Programs"
            value={stats.total}
            icon="📚"
            tone="indigo"
          />
          <StatCard
            label="Open for Applications"
            value={stats.open}
            icon="✅"
            tone="emerald"
          />
          <StatCard
            label="Closed Programs"
            value={stats.closed}
            icon="🔒"
            tone="slate"
          />
          <StatCard
            label="Total Seats"
            value={stats.totalSeats}
            icon="🪑"
            tone="blue"
          />
        </div>

        {/* Header with Search and Filters */}
        <GlassCard title="Program Catalogue" subtitle="Manage your academic programs">
          <div className="space-y-4">
            {/* Search and Filters Row */}
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 min-w-[250px]">
                <Input
                  placeholder="Search programs by name, code, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                />
              </div>
              <div className="w-full md:w-48">
                <Select
                  value={modalityFilter}
                  onChange={(e) => setModalityFilter(e.target.value)}
                >
                  <option value="all">All Modalities</option>
                  <option value="online">Online</option>
                  <option value="on-campus">On-campus</option>
                  <option value="hybrid">Hybrid</option>
                </Select>
              </div>
              <div className="w-full md:w-48">
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </Select>
              </div>
              <button
                onClick={onCreate}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 flex items-center gap-2 whitespace-nowrap"
              >
                <span className="text-lg">+</span>
                <span>New Program</span>
              </button>
            </div>

            {/* Results Count and Bulk Actions */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="text-sm text-slate-600">
                {searchQuery || modalityFilter !== 'all' || statusFilter !== 'all' ? (
                  <>
                    Showing {filteredPrograms.length} of {programs.length} programs
                    <button
                      onClick={() => {
                        setSearchQuery('')
                        setModalityFilter('all')
                        setStatusFilter('all')
                      }}
                      className="ml-2 text-slate-900 hover:text-slate-800 font-medium"
                    >
                      Clear filters
                    </button>
                  </>
                ) : (
                  `${programs.length} program${programs.length !== 1 ? 's' : ''}`
                )}
              </div>
              
              {selectedPrograms.size > 0 && (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-700 font-medium">
                    {selectedPrograms.size} selected
                  </span>
                  <button
                    onClick={() => setSelectedPrograms(new Set())}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50"
                  >
                    Clear Selection
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    disabled={bulkDeleting || loading}
                    className="px-4 py-1.5 rounded-lg border border-red-300 bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {bulkDeleting ? (
                      <>
                        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Deleting...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete Selected ({selectedPrograms.size})
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Programs Table */}
        {loading && programs.length === 0 ? (
          <GlassCard>
            <div className="py-16">
              <Loader size="lg" text="Loading programs..." />
            </div>
          </GlassCard>
        ) : filteredPrograms.length === 0 ? (
          <GlassCard>
            <div className="text-center py-12">
              <div className="text-5xl mb-4">📚</div>
              <div className="text-lg font-semibold text-slate-900 mb-2">
                {programs.length === 0 ? 'No programs yet' : 'No programs match your filters'}
              </div>
              <div className="text-sm text-slate-600 mb-6">
                {programs.length === 0
                  ? 'Get started by creating your first program'
                  : 'Try adjusting your search or filter criteria'}
              </div>
              {programs.length === 0 && (
                <button
                  onClick={onCreate}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
                >
                  Create Your First Program
                </button>
              )}
            </div>
          </GlassCard>
        ) : (
          <GlassCard>
            <div className="overflow-x-auto">
              <Table 
                columns={columns} 
                data={rows}
                getRowClassName={(row) => selectedPrograms.has(row.id) ? 'bg-blue-50/50' : ''}
              />
            </div>
          </GlassCard>
        )}

        {viewingId && (
          <ProgramDetail
            programId={viewingId}
            onClose={() => setViewingId(null)}
            onEdit={() => {
              setViewingId(null)
              onEdit(viewingId)
            }}
            onRefresh={loadCapacityData}
          />
        )}

        <ConfirmDialog
          isOpen={deletingId !== null}
          onClose={handleCancelDelete}
          onConfirm={handleConfirmDelete}
          title="Delete Program"
          message={`Are you sure you want to delete "${programs.find(p => p.id === deletingId)?.name || 'this program'}"? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
          confirmButtonStyle="bg-red-600 hover:bg-red-700"
        />

        <ConfirmDialog
          isOpen={showBulkDeleteConfirm}
          onClose={() => setShowBulkDeleteConfirm(false)}
          onConfirm={confirmBulkDelete}
          title="Delete Selected Programs"
          message={`Are you sure you want to delete ${selectedPrograms.size} program${selectedPrograms.size !== 1 ? 's' : ''}? This action cannot be undone.`}
          confirmText={`Delete ${selectedPrograms.size} Program${selectedPrograms.size !== 1 ? 's' : ''}`}
          cancelText="Cancel"
          confirmButtonStyle="bg-red-600 hover:bg-red-700"
        />

        {showForm && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 md:p-6">
            <div className="w-full max-w-4xl rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col my-auto border border-slate-200/50">
              <div className="flex-shrink-0 bg-slate-900 px-6 py-4 flex items-center justify-between">
                <div className="text-lg font-semibold text-white flex items-center gap-2">
                  <span>{editing ? '✏️' : '➕'}</span>
                  <span>{editing ? 'Edit Program' : 'New Program'}</span>
                </div>
                <button
                  onClick={() => { setShowForm(false); setEditing(null); setSubmitError(''); }}
                  className="rounded-lg bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 text-sm font-medium transition-colors border border-white/20"
                >
                  ✕ Close
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <div className="px-6 md:px-8 pt-6 pb-8">
                  {submitError && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                      <span>⚠️</span>
                      <span>{submitError}</span>
                    </div>
                  )}
                  <ProgramForm
                    initial={editing}
                    onSubmit={handleSubmit}
                    onCancel={() => { setShowForm(false); setEditing(null); setSubmitError(''); }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}


