import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file')
  console.error('Example .env file:')
  console.error('VITE_SUPABASE_URL=https://your-project.supabase.co')
  console.error('VITE_SUPABASE_ANON_KEY=your-anon-key')
}

// Create client with Chrome-specific UTF-8 optimizations
// Chrome handles UTF-8 encoding differently than Safari, especially for large payloads
export const supabase = createClient(
  supabaseUrl || '',
  supabaseAnonKey || '',
  {
    db: {
      schema: 'public',
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    },
    global: {
      headers: {
        'x-client-info': 'taleema-dashboard',
        'Content-Type': 'application/json; charset=utf-8' // Explicit UTF-8 for Chrome
      },
      // Chrome-specific: Custom fetch with explicit UTF-8 handling
      fetch: (url, options = {}) => {
        // Ensure UTF-8 encoding is explicit for Chrome
        const headers = new Headers(options.headers || {})
        if (!headers.has('Content-Type') && options.body) {
          headers.set('Content-Type', 'application/json; charset=utf-8')
        }
        
        // Chrome optimization: Better timeout handling
        const controller = new AbortController()
        const timeout = options.timeout || 120000
        const timeoutId = setTimeout(() => controller.abort(), timeout)
        
        return fetch(url, {
          ...options,
          headers,
          signal: controller.signal
        }).finally(() => clearTimeout(timeoutId))
      }
    },
    realtime: {
      params: {
        eventsPerSecond: 10
      }
    }
  }
)

