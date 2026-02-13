'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import ChatList from '@/components/chat/ChatList'
import ChatWindow from '@/components/chat/ChatWindow'
import { useChat } from '@/context/ChatContext'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

export default function ChatPage() {
  const { contacts, selectedContact, loading, error, fetchConversations } = useChat()
  const { schoolId } = useAuth()
  const hasFetchedRef = useRef(false)

  // Fetch immediately on mount (like courses2 page) - no delay
  useLayoutEffect(() => {
    if (schoolId && !hasFetchedRef.current) {
      hasFetchedRef.current = true
      fetchConversations()
    }
  }, [schoolId, fetchConversations])

  useEffect(() => {
    const handleChatNavClick = () => {
      fetchConversations()
    }

    window.addEventListener('chat-nav-clicked', handleChatNavClick)
    return () => {
      window.removeEventListener('chat-nav-clicked', handleChatNavClick)
    }
  }, [fetchConversations])

  useEffect(() => {
    console.log('🔧 ChatPage: Setting up realtime subscription for student_messages')
    
    let channel = null
    let pollIntervalId = null
    
    const channelName = `student_messages_${Date.now()}`
    
    const stopPolling = () => {
      if (pollIntervalId) {
        clearInterval(pollIntervalId)
        pollIntervalId = null
        console.log('✅ ChatPage: Stopped polling, using realtime')
      }
    }
    
    const startPolling = () => {
      if (!pollIntervalId) {
        console.log('⚠️ ChatPage: Starting polling every 10 seconds (realtime not available)')
        pollIntervalId = setInterval(() => {
          fetchConversations(true)
        }, 10000) // Reduced frequency from 3s to 10s
      }
    }
    
    channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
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
          
          fetchConversations(true)
        }
      )
      .subscribe((status, err) => {
        console.log('📡 ChatPage: Subscription status changed:', status)
        if (err) {
          console.error('❌ ChatPage: Subscription error:', err)
        }
        
        if (status === 'SUBSCRIBED') {
          console.log('✅ ChatPage: Successfully subscribed to realtime updates!')
          stopPolling()
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ ChatPage: Channel error - realtime subscription failed')
          startPolling()
        } else if (status === 'TIMED_OUT') {
          console.warn('⚠️ ChatPage: Subscription timed out')
          startPolling()
        }
      })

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
  }, [fetchConversations])

  return (
    <div className="fixed inset-0 md:left-64 top-0 flex overflow-hidden bg-white">
      <div className="w-96 border-r border-gray-200 bg-white flex flex-col flex-shrink-0 h-full">
        <div className="px-6 py-5 border-b border-gray-200 flex-shrink-0">
          <h1 className="text-2xl font-semibold text-gray-900">Messages</h1>
          <p className="text-sm text-gray-500 mt-1">
            Conversations with students
          </p>
        </div>

        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex-shrink-0">
            <div className="font-medium mb-1">Error loading messages</div>
            <div className="text-xs">{error}</div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <ChatList />
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-gray-50 h-full">
        <ChatWindow contact={selectedContact} />
      </div>
    </div>
  )
}

