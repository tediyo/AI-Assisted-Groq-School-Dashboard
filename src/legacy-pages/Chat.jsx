import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'
import ChatList from '../components/chat/ChatList'
import ChatWindow from '../components/chat/ChatWindow'
import { useChatStore } from '../store/chat'
import { supabase } from '../lib/supabase'

export default function ChatPage() {
  const location = useLocation()
  const contacts = useChatStore((s) => s.contacts)
  const selectedContact = useChatStore((s) => s.selectedContact)
  const loading = useChatStore((s) => s.loading)
  const error = useChatStore((s) => s.error)
  const fetchConversations = useChatStore((s) => s.fetchConversations)
  const lastPathnameRef = useRef('')

  // Fetch on mount or when navigating to /chat (with caching)
  useEffect(() => {
    if (location.pathname === '/chat') {
      // Only fetch if we don't have data or navigating from another page (store handles caching)
      if (contacts.length === 0 || lastPathnameRef.current !== location.pathname) {
        fetchConversations()
        lastPathnameRef.current = location.pathname
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]) // Only depend on pathname, store handles caching

  // Set up realtime subscription for student_messages table
  useEffect(() => {
    if (location.pathname !== '/chat') return

    console.log('🔧 ChatPage: Setting up realtime subscription for student_messages')
    
    let channel = null
    let pollIntervalId = null
    
    // Create a unique channel name to avoid conflicts
    const channelName = `student_messages_${Date.now()}`
    
    // Helper to stop polling
    const stopPolling = () => {
      if (pollIntervalId) {
        clearInterval(pollIntervalId)
        pollIntervalId = null
        console.log('✅ ChatPage: Stopped polling, using realtime')
      }
    }
    
    // Helper to start polling
    const startPolling = () => {
      if (!pollIntervalId) {
        console.log('⚠️ ChatPage: Starting polling every 3 seconds (realtime not available)')
        pollIntervalId = setInterval(() => {
          fetchConversations(true)
        }, 3000)
      }
    }
    
    // Set up realtime subscription
    channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'student_messages'
        },
        (payload) => {
          console.log('🔔 ChatPage: Realtime event received!', {
            eventType: payload.eventType,
            table: payload.table,
            new: payload.new,
            old: payload.old
          })
          
          // Refresh conversations when any change occurs (silent refresh for real-time)
          fetchConversations(true, false).then(() => {
            // After refreshing conversations, also refresh messages for selected contact
            const selectedContact = useChatStore.getState().selectedContact
            if (selectedContact) {
              useChatStore.getState().selectConversation(selectedContact.id, true)
            }
          }).catch(err => {
            console.warn('Real-time refresh failed (non-critical):', err)
          })
        }
      )
      .subscribe((status, err) => {
        console.log('📡 ChatPage: Subscription status changed:', status)
        if (err) {
          console.error('❌ ChatPage: Subscription error:', err)
        }
        
        if (status === 'SUBSCRIBED') {
          console.log('✅ ChatPage: Successfully subscribed to realtime updates!')
          console.log('   Channel:', channelName)
          console.log('   Table: student_messages')
          console.log('   Events: INSERT, UPDATE, DELETE')
          stopPolling()
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ ChatPage: Channel error - realtime subscription failed')
          console.error('   Error:', err)
          console.error('   Troubleshooting:')
          console.error('   1. Go to Supabase Dashboard → Database → Replication')
          console.error('   2. Find "student_messages" table')
          console.error('   3. Make sure the toggle is ON (enabled)')
          console.error('   4. If not listed, run: docs/enable_student_messages_realtime.sql')
          startPolling()
        } else if (status === 'TIMED_OUT') {
          console.warn('⚠️ ChatPage: Subscription timed out')
          startPolling()
        } else if (status === 'CLOSED') {
          console.log('ChatPage: Subscription closed')
        }
      })

    // Start polling as fallback (will stop if realtime works)
    startPolling()

    return () => {
      console.log('🧹 ChatPage: Cleaning up subscription and polling')
      if (channel) {
        supabase.removeChannel(channel)
      }
      if (pollIntervalId) {
        clearInterval(pollIntervalId)
      }
    }
  }, [location.pathname, fetchConversations])

  return (
    <AppLayout title="Chat">
      <div className="fixed inset-0 md:left-64 top-0 flex overflow-hidden bg-white">
        {/* Chat List Sidebar */}
        <div className="w-96 border-r border-gray-200 bg-white flex flex-col flex-shrink-0 h-full">
          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-200 flex-shrink-0">
            <h1 className="text-2xl font-semibold text-gray-900">Messages</h1>
            <p className="text-sm text-gray-500 mt-1">
              Conversations with students
            </p>
          </div>

          {/* Error Banner */}
          {/* Error messages removed - errors are logged to console only */}

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              <ChatList />
            </div>
          </div>
        </div>

        {/* Chat Window - Full Width */}
        <div className="flex-1 flex flex-col bg-gray-50 h-full">
          <ChatWindow contact={selectedContact} />
        </div>
      </div>
    </AppLayout>
  )
}


