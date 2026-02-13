import { useAuthStore } from '../store/auth'
import { supabase } from '../lib/supabase'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Get authentication headers for REST API calls
 */
async function getAuthHeaders() {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'apikey': supabaseAnonKey,
    'Prefer': 'return=representation'
  }

  // Try to get session (with timeout)
  try {
    const sessionTimeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Session timeout')), 3000)
    })
    const sessionResult = await Promise.race([supabase.auth.getSession(), sessionTimeout])
    const session = sessionResult.data?.session

    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`
    }
  } catch (err) {
    // Continue without auth token - RLS will handle permissions
  }

  return headers
}

/**
 * Build query string for Supabase REST API filters
 */
function buildQueryString(filters = {}) {
  const params = new URLSearchParams()

  // Handle common filters
  if (filters.eq) {
    Object.entries(filters.eq).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(`${key}`, `eq.${value}`)
      }
    })
  }

  if (filters.gte) {
    Object.entries(filters.gte).forEach(([key, value]) => {
      params.append(`${key}`, `gte.${value}`)
    })
  }

  if (filters.lte) {
    Object.entries(filters.lte).forEach(([key, value]) => {
      params.append(`${key}`, `lte.${value}`)
    })
  }

  if (filters.lt) {
    Object.entries(filters.lt).forEach(([key, value]) => {
      params.append(`${key}`, `lt.${value}`)
    })
  }

  if (filters.in) {
    Object.entries(filters.in).forEach(([key, values]) => {
      if (Array.isArray(values) && values.length > 0) {
        params.append(`${key}`, `in.(${values.join(',')})`)
      }
    })
  }

  if (filters.or) {
    params.append('or', filters.or)
  }

  if (filters.ilike) {
    Object.entries(filters.ilike).forEach(([key, value]) => {
      params.append(`${key}`, `ilike.%${value}%`)
    })
  }

  if (filters.order) {
    params.append('order', filters.order)
  }

  if (filters.select) {
    params.append('select', filters.select)
  }

  return params.toString()
}

/**
 * Make a REST API call to Supabase
 */
export async function restApiCall({
  table,
  method = 'GET',
  filters = {},
  body = null,
  timeout = 15000,
  range = null // { from, to } for pagination
}) {
  try {
    const headers = await getAuthHeaders()
    
    // Build URL
    let url = `${supabaseUrl}/rest/v1/${table}`
    
    // Add query parameters
    const queryString = buildQueryString(filters)
    if (queryString) {
      url += `?${queryString}`
    }

    // Add pagination range (Supabase REST API uses Range header, not query param)
    if (range) {
      headers['Range'] = `${range.from}-${range.to}`
    }

    // Prepare fetch options
    const fetchOptions = {
      method,
      headers
    }

    if (body && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
      fetchOptions.body = JSON.stringify(body)
    }

    // Add timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)
    fetchOptions.signal = controller.signal

    // Make request
    const response = await fetch(url, fetchOptions)
    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`REST API error: ${response.status} ${errorText}`)
    }

    // Handle empty responses (204 No Content)
    if (response.status === 204 || response.headers.get('content-length') === '0') {
      return null
    }

    const data = await response.json()
    
    // Get total count from Content-Range header if available
    const contentRange = response.headers.get('content-range')
    let total = null
    if (contentRange) {
      const match = contentRange.match(/\/(\d+)/)
      if (match) {
        total = parseInt(match[1], 10)
      }
    }

    return { data, total, response }
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request timeout')
    }
    throw error
  }
}

/**
 * GET - Fetch records
 */
export async function restGet(table, filters = {}, options = {}) {
  const { range, timeout = 15000 } = options
  const result = await restApiCall({
    table,
    method: 'GET',
    filters,
    range,
    timeout
  })
  return result
}

/**
 * POST - Create record(s)
 */
export async function restPost(table, data, options = {}) {
  const { timeout = 15000 } = options
  const body = Array.isArray(data) ? data : [data]
  const result = await restApiCall({
    table,
    method: 'POST',
    body,
    timeout
  })
  return Array.isArray(data) ? result.data : (result.data?.[0] || result.data)
}

/**
 * PATCH - Update record(s)
 */
export async function restPatch(table, filters, updates, options = {}) {
  const { timeout = 15000 } = options
  const result = await restApiCall({
    table,
    method: 'PATCH',
    filters,
    body: updates,
    timeout
  })
  return result.data
}

/**
 * DELETE - Delete record(s)
 */
export async function restDelete(table, filters, options = {}) {
  const { timeout = 15000 } = options
  const result = await restApiCall({
    table,
    method: 'DELETE',
    filters,
    timeout
  })
  return result
}

/**
 * Helper to build select with relationships (for REST API, we need to use separate queries or embed)
 * Note: REST API doesn't support nested selects like Supabase client, so we'll fetch separately
 */
export async function restGetWithRelations(table, filters = {}, relations = [], options = {}) {
  // First get main records
  const mainResult = await restGet(table, filters, options)
  const mainData = Array.isArray(mainResult.data) ? mainResult.data : [mainResult.data].filter(Boolean)

  // For each relation, fetch related data
  const relationsData = {}
  for (const relation of relations) {
    const { table: relationTable, foreignKey, localKey = 'id', select = '*' } = relation
    
    // Get unique IDs from main data using the local key (e.g., course_id from applications)
    const ids = [...new Set(mainData.map(item => item[localKey]).filter(Boolean))]
    if (ids.length === 0) continue

    try {
      // Build relation filters with select and in clause
      const relationFilters = {
        in: { [foreignKey]: ids }
      }
      if (select && select !== '*') {
        relationFilters.select = select
      }

      const relationResult = await restGet(relationTable, relationFilters, { timeout: options.timeout || 15000 })

      // Group by foreign key (the ID field in the related table, e.g., course.id)
      const grouped = {}
      if (Array.isArray(relationResult.data)) {
        relationResult.data.forEach(item => {
          // Use the foreignKey as the grouping key (e.g., course.id)
          const key = item[foreignKey]
          if (key !== undefined && key !== null) {
            if (!grouped[key]) {
              grouped[key] = []
            }
            grouped[key].push(item)
          }
        })
      }

      relationsData[relationTable] = grouped
    } catch (error) {
      console.warn(`Failed to fetch relation ${relationTable}:`, error)
      // Continue with other relations even if one fails
    }
  }

  // Merge relations into main data
  const enriched = mainData.map(item => {
    const enrichedItem = { ...item }
    relations.forEach(relation => {
      const { table: relationTable, localKey = 'id', single = false } = relation
      // Look up related data using the local key value (e.g., application.course_id)
      const lookupKey = item[localKey]
      const related = relationsData[relationTable]?.[lookupKey]
      if (related) {
        enrichedItem[relationTable] = single ? related[0] : related
      }
    })
    return enrichedItem
  })

  return {
    data: enriched,
    total: mainResult.total
  }
}

