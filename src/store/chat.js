import { create } from 'zustand'
import { getMessagesGroupedByStudent, getStudentMessages, sendReply as sendReplyService } from '../services/chat'
import { useAuthStore } from './auth'

// Get storage key based on current school ID (so each school has its own cache)
function getStorageKey() {
  const authStore = useAuthStore.getState()
  const schoolId = authStore.schoolId
  // If no school ID, use a default key (shouldn't happen in normal flow)
  return schoolId ? `chat-storage-${schoolId}` : 'chat-storage-default'
}

// Load from localStorage (for current school)
// IMPORTANT: Only loads if school ID is available
function loadFromStorage() {
  try {
    const authStore = useAuthStore.getState()
    const schoolId = authStore.schoolId
    
    // Don't load if school ID isn't available yet (will load later when school ID is ready)
    if (!schoolId) {
      console.log('🏫 Chat: School ID not available yet, skipping storage load')
      return null
    }
    
    const storageKey = getStorageKey()
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      const parsed = JSON.parse(stored)
      // Verify this data is for the current school (in case school changed)
      if (parsed.schoolId === schoolId) {
        console.log('✅ Chat: Loaded', parsed.contacts?.length || 0, 'contacts from storage for school', schoolId)
        return parsed
      } else {
        // School changed, clear old data
        console.log('🏫 Chat: School changed, clearing old cache')
        localStorage.removeItem(storageKey)
      }
    }
  } catch (error) {
    console.error('Error loading chat from storage:', error)
  }
  return null
}

// Save to localStorage (only contacts, not messages - messages are real-time)
function saveToStorage(state) {
  try {
    const authStore = useAuthStore.getState()
    const storageKey = getStorageKey()
    const toSave = {
      contacts: state.contacts,
      lastFetchTime: state.lastFetchTime,
      schoolId: authStore.schoolId // Store school ID to verify on next load
      // Don't save selectedContact or messages - they're real-time
    }
    localStorage.setItem(storageKey, JSON.stringify(toSave))
  } catch (error) {
    console.error('Error saving chat to storage:', error)
  }
}

// Clear chat storage (called on logout or school change)
export function clearChatStorage() {
  try {
    // Clear current school's storage
    const storageKey = getStorageKey()
    localStorage.removeItem(storageKey)
    
    // Also clear any old default storage
    localStorage.removeItem('chat-storage-default')
    
    // Clear all chat-storage-* keys (in case of orphaned data)
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('chat-storage-')) {
        localStorage.removeItem(key)
      }
    })
    console.log('🧹 Chat: Cleared all chat storage')
  } catch (error) {
    console.error('Error clearing chat storage:', error)
  }
}

// Initialize from storage - but don't load at module init (will load lazily when school ID is ready)
// This prevents loading wrong school's data on page load
const storedData = null // Always start empty, load lazily

export const useChatStore = create((set, get) => ({
  contacts: [], // Always start empty
  selectedContact: null,
  messages: [],
  loading: false,
  sendingMessage: false,
  error: null,
  lastFetchTime: null, // Always start empty
  CACHE_DURATION: 10000, // 10 seconds cache for chat (more dynamic)
  
  // Clear all chat data (called when school changes or on logout)
  clearChatData: () => {
    console.log('🧹 Chat: Clearing all chat data from store')
    set({ 
      contacts: [], 
      selectedContact: null, 
      messages: [], 
      lastFetchTime: null,
      error: null 
    })
  },

  fetchConversations: async (silent = false, force = false) => {
    let state = get() // Use let so we can update it after state changes
    const now = Date.now()
    
    // CRITICAL: Check if school ID is available - if not, wait a bit and retry
    const authStore = useAuthStore.getState()
    const currentSchoolId = authStore.schoolId
    
    let finalSchoolId = currentSchoolId
    if (!finalSchoolId) {
      console.log('⏳ Chat: School ID not available yet, waiting...')
      // Wait a bit for auth to load, then retry
      await new Promise(resolve => setTimeout(resolve, 500))
      const retryAuthStore = useAuthStore.getState()
      finalSchoolId = retryAuthStore.schoolId
      if (!finalSchoolId) {
        console.warn('⚠️ Chat: School ID still not available after wait')
        set({ loading: false, error: 'School information not loaded yet' })
        return
      }
    }
    
    // Try to load from storage if we don't have data yet (lazy load)
    // This handles the case where storage wasn't loaded at module init
    if (state.contacts.length === 0 && !state.lastFetchTime) {
      const storedData = loadFromStorage()
      if (storedData && storedData.contacts && storedData.contacts.length > 0) {
        console.log('✅ Chat: Loaded', storedData.contacts.length, 'contacts from storage on first fetch')
        set({ 
          contacts: storedData.contacts, 
          lastFetchTime: storedData.lastFetchTime 
        })
        // Update state reference after loading from storage
        state = get()
      }
    }
    
    // CRITICAL: Check if school ID matches - if not, clear store and force refresh
    // If we have cached data but school ID doesn't match, clear it
    // Also check if contacts exist but don't match current school (from previous session)
    if (state.contacts.length > 0) {
      const storedData = loadFromStorage()
      // Check if stored data exists and school ID doesn't match
      if (storedData && storedData.schoolId && storedData.schoolId !== finalSchoolId) {
        console.log('🏫 Chat: School ID mismatch detected in storage, clearing store')
        set({ contacts: [], selectedContact: null, messages: [], lastFetchTime: null })
        clearChatStorage()
        // Force refresh after clearing
        force = true
        // Update state reference after clearing
        state = get()
      } else if (!storedData && state.lastFetchTime) {
        // If we have contacts in memory but no matching storage, clear it (likely from wrong school)
        console.log('🏫 Chat: Contacts in memory but no matching storage, clearing store')
        set({ contacts: [], selectedContact: null, messages: [], lastFetchTime: null })
        // Force refresh after clearing
        force = true
        // Update state reference after clearing
        state = get()
      }
    }
    
    // If we have data in store (from localStorage or previous fetch), use it unless forced
    // Only fetch from API if:
    // 1. Force is true (explicit refresh)
    // 2. Silent is true (real-time update)
    // 3. We have no data at all
    // 4. Data is very stale (more than 2 minutes) AND we're not in a silent refresh
    const isStale = state.lastFetchTime && (now - state.lastFetchTime) > 120000 // 2 minutes for chat
    const hasData = state.contacts.length > 0
    
    // For silent refreshes (real-time), always allow fetch
    if (silent) {
      // Continue to fetch
    } else if (!force && hasData && !isStale) {
      return // Use cached data
    } else if (!force && hasData && isStale) {
      // Fetch in background without blocking
      get().fetchConversations(true, true).catch(err => {
        console.warn('Background refresh failed (non-critical):', err)
      })
      return // Return immediately with existing data
    }

    // Only show loading state for non-silent refreshes (auto-refresh)
    if (!silent) {
      set({ loading: true, error: null })
    }
    try {
      // Add timeout to prevent infinite loading (reduced since we prefer cached data)
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout. Please try again.')), 15000)
      )
      
      const contacts = await Promise.race([
        getMessagesGroupedByStudent(),
        timeoutPromise
      ])
      
      // If we have a selected contact, update it with fresh data
      const currentSelected = get().selectedContact
      if (currentSelected && contacts && contacts.length > 0) {
        const updatedContact = contacts.find(c => c.id === currentSelected.id)
        if (updatedContact) {
          // Always update messages when we have fresh data (for real-time updates)
          set({ 
            selectedContact: updatedContact,
            messages: updatedContact.messages || []
          })
        } else {
          // Contact not found in updated list, clear selection
          set({ selectedContact: null, messages: [] })
        }
      }
      
      const newState = { contacts: contacts || [], loading: false, lastFetchTime: Date.now() }
      set(newState)
      saveToStorage({ ...get(), ...newState })
      
      // Debug: Log contact count
      console.log('💬 Chat: Fetched', contacts.length, 'conversations')
    } catch (error) {
      console.error('Error fetching conversations:', error)
      const currentState = get()
      if (!silent) {
        // Don't clear contacts on error - keep existing data
        set({ 
          error: error.message, 
          loading: false,
          // Keep existing contacts if we have them
          contacts: currentState.contacts.length > 0 ? currentState.contacts : []
        })
      } else {
        // For silent refreshes, just ensure loading is false
        set({ loading: false })
      }
    }
  },

  selectConversation: async (contactId, silent = false) => {
    const contacts = get().contacts
    const contact = contacts.find(c => c.id === contactId)
    
    if (!contact) {
      set({ selectedContact: null, messages: [] })
      return
    }

    // Only show loading state for non-silent refreshes
    if (!silent) {
      set({ selectedContact: contact, loading: true, error: null })
    } else {
      set({ selectedContact: contact })
    }
    
    // Always use messages from contact object first (they're already loaded and grouped)
    if (contact.messages && contact.messages.length > 0) {
      set({ messages: contact.messages, loading: false })
      console.log('💬 Chat: Loaded', contact.messages.length, 'messages from contact object for', contact.studentName)
      
      // Also fetch fresh messages in background to ensure we have latest
      getStudentMessages(contact.studentId, contact.programId)
        .then(freshMessages => {
          const currentContact = get().selectedContact
          if (currentContact?.id === contactId && freshMessages && freshMessages.length > 0) {
            console.log('💬 Chat: Updated with', freshMessages.length, 'fresh messages')
            set({ messages: freshMessages })
          }
        })
        .catch(err => {
          console.warn('Background message fetch failed (non-critical):', err)
        })
      return
    }
    
    console.log('💬 Chat: No messages in contact object, fetching from database for', contact.studentName)
    
    // Otherwise, fetch messages from database
    try {
      const messages = await getStudentMessages(contact.studentId, contact.programId)
      set({ messages: messages || [], loading: false })
    } catch (error) {
      console.error('Error fetching messages:', error)
      if (!silent) {
        set({ error: error.message, loading: false, messages: [] })
      } else {
        set({ loading: false })
      }
    }
  },

  sendReply: async (messageId, replyText) => {
    if (!replyText.trim()) return

    set({ sendingMessage: true, error: null })
    try {
      // Save the reply text for optimistic update
      const replyTextToSend = replyText.trim()
      
      // Immediately add the reply to the messages list for instant UI update (optimistic)
      const currentMessages = get().messages
      const messageToUpdate = currentMessages.find(m => m.id === messageId)
      let updatedMessages = currentMessages
      
      if (messageToUpdate) {
        // Check if reply already exists (don't duplicate)
        const replyExists = currentMessages.some(m => m.id === messageId + '_reply')
        if (!replyExists) {
          const newReplyMessage = {
            id: messageId + '_reply',
            text: replyTextToSend,
            sender: 'school',
            timestamp: new Date().toISOString(),
            fullTimestamp: Date.now(),
            messageType: 'reply',
            status: 'sending' // Mark as sending until confirmed
          }
          updatedMessages = [...currentMessages, newReplyMessage].sort((a, b) => a.fullTimestamp - b.fullTimestamp)
          set({ messages: updatedMessages })
        }
      }
      
      // Send reply to database
      const reply = await sendReplyService(messageId, replyTextToSend)
      console.log('✅ Reply saved to database:', reply)
      
      // Update the optimistic message to confirmed status
      const confirmedMessages = updatedMessages.map(m => {
        if (m.id === messageId + '_reply' && m.status === 'sending') {
          return {
            ...m,
            status: 'sent',
            timestamp: reply.reply_timestamp || m.timestamp,
            fullTimestamp: new Date(reply.reply_timestamp || m.timestamp).getTime()
          }
        }
        return m
      })
      set({ messages: confirmedMessages, sendingMessage: false })
      
      // Refresh the contacts list to update the contact object with the new reply
      // Wait a bit for the database to be ready, then refresh
      setTimeout(() => {
        get().fetchConversations(true, true).catch(err => {
          console.warn('Background refresh failed (non-critical):', err)
        })
      }, 500)
      
      // Also refresh messages for the selected contact to ensure we have the latest
      // But wait a bit to ensure database is updated
      const selectedContact = get().selectedContact
      if (selectedContact) {
        setTimeout(() => {
          // Force fetch fresh messages from database (not from cached contact object)
          getStudentMessages(selectedContact.studentId, selectedContact.programId)
            .then(freshMessages => {
              if (freshMessages && freshMessages.length > 0) {
                console.log('✅ Updated messages with fresh data from database:', freshMessages.length, 'messages')
                set({ messages: freshMessages })
              }
            })
            .catch(err => {
              console.warn('Background message refresh failed (non-critical):', err)
            })
        }, 1000)
      }
      
      return reply
    } catch (error) {
      console.error('Error sending reply:', error)
      
      // Remove the optimistic message on error
      const currentMessages = get().messages
      const messagesWithoutFailedReply = currentMessages.filter(m => 
        !(m.id === messageId + '_reply' && m.status === 'sending')
      )
      set({ 
        messages: messagesWithoutFailedReply,
        error: error.message, 
        sendingMessage: false 
      })
      throw error
    }
  },

  clearSelected: () => {
    set({ selectedContact: null, messages: [] })
  },
}))

