'use client'

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from 'react'

import {
  getMessagesGroupedByStudent,
  getStudentMessages,
  sendReply as sendReplyService,
} from '@/services/chat'

/* -----------------------------------------------
   INITIAL STATE
------------------------------------------------*/
const initialState = {
  contacts: [],
  selectedContact: null,
  messages: [],
  loading: true, // Start with loading true for instant skeleton display (like courses2)
  sendingMessage: false,
  error: null,
  pendingReplies: [], // Track message IDs we're currently replying to
}

/* -----------------------------------------------
   ACTION TYPES
------------------------------------------------*/
const CHAT_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_SENDING: 'SET_SENDING',
  SET_ERROR: 'SET_ERROR',
  SET_CONTACTS: 'SET_CONTACTS',
  SET_SELECTED_CONTACT: 'SET_SELECTED_CONTACT',
  SET_MESSAGES: 'SET_MESSAGES',
  CLEAR_SELECTED: 'CLEAR_SELECTED',
  UPDATE_CONTACT: 'UPDATE_CONTACT',
  ADD_OPTIMISTIC_REPLY: 'ADD_OPTIMISTIC_REPLY',
  REMOVE_OPTIMISTIC_REPLY: 'REMOVE_OPTIMISTIC_REPLY',
}

/* -----------------------------------------------
   REDUCER
------------------------------------------------*/
function chatReducer(state, action) {
  switch (action.type) {
    case CHAT_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload }

    case CHAT_ACTIONS.SET_SENDING:
      return { ...state, sendingMessage: action.payload }

    case CHAT_ACTIONS.SET_ERROR:
      return { ...state, error: action.payload }

    case CHAT_ACTIONS.SET_CONTACTS:
      return { ...state, contacts: action.payload }

    case CHAT_ACTIONS.SET_SELECTED_CONTACT:
      return { ...state, selectedContact: action.payload }

    case CHAT_ACTIONS.SET_MESSAGES:
      return { ...state, messages: action.payload }

    case CHAT_ACTIONS.CLEAR_SELECTED:
      return { ...state, selectedContact: null, messages: [] }

    case CHAT_ACTIONS.UPDATE_CONTACT:
      return {
        ...state,
        selectedContact: action.payload.contact,
        messages: action.payload.messages || state.messages,
      }

    case CHAT_ACTIONS.ADD_OPTIMISTIC_REPLY:
      // Optimistically add reply to messages array (always add new, don't replace)
      const { messageId: optMessageId, replyText: optReplyText, tempReplyId } = action.payload
      const updatedMessages = [...state.messages]
      
      // Always add as a new message at the end (unlimited replies)
      const newReply = {
        id: tempReplyId || `temp_${optMessageId}_${Date.now()}`,
        text: optReplyText,
        sender: 'school',
        timestamp: new Date().toISOString(),
        fullTimestamp: Date.now(),
        messageType: 'reply',
        status: 'sending',
        isOptimistic: true,
        parentMessageId: optMessageId,
      }
      updatedMessages.push(newReply)
      
      return {
        ...state,
        messages: updatedMessages,
        pendingReplies: state.pendingReplies.includes(tempReplyId || optMessageId)
          ? state.pendingReplies
          : [...state.pendingReplies, tempReplyId || optMessageId],
      }

    case CHAT_ACTIONS.REMOVE_OPTIMISTIC_REPLY:
      // Remove optimistic flag and update with real message ID from server
      const { messageId: removeMessageId, realMessageId } = action.payload
      const cleanedMessages = state.messages.map(msg => {
        // Match by temp ID or by parent message ID
        if ((msg.id === removeMessageId || msg.parentMessageId === removeMessageId) && msg.isOptimistic) {
          return {
            ...msg,
            id: realMessageId || msg.id,
            isOptimistic: false,
            status: 'sent',
          }
        }
        return msg
      })
      
      const newPendingReplies = state.pendingReplies.filter(id => id !== removeMessageId && id !== removeMessageId)
      
      return {
        ...state,
        messages: cleanedMessages,
        pendingReplies: newPendingReplies,
      }

    default:
      return state
  }
}

/* -----------------------------------------------
   CONTEXT
------------------------------------------------*/
const ChatContext = createContext(null)

/* -----------------------------------------------
   PROVIDER
------------------------------------------------*/
export function ChatProvider({ children }) {
  const [state, dispatch] = useReducer(chatReducer, initialState)

  // To avoid stale closure issues
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])

  // Prevent multiple simultaneous requests
  const pendingFetchRef = useRef(null)

  /* -----------------------------------------------
     SAFE TIMEOUT WITH ABORT CONTROLLER
  ------------------------------------------------*/
  const fetchWithTimeout = async (promiseFn, timeoutMs = 20000) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const result = await promiseFn(controller.signal)
      return result
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Please try again.')
      }
      throw err
    } finally {
      clearTimeout(timer)
    }
  }

  /* -----------------------------------------------
     FETCH CONVERSATIONS
  ------------------------------------------------*/
  const fetchConversations = useCallback(async (silent = false) => {
    if (pendingFetchRef.current) return pendingFetchRef.current

    if (!silent) {
      dispatch({ type: CHAT_ACTIONS.SET_LOADING, payload: true })
      dispatch({ type: CHAT_ACTIONS.SET_ERROR, payload: null })
    }

    const promise = fetchWithTimeout(async (signal) => {
      const contacts = await getMessagesGroupedByStudent({ signal, cache: 'default' }) // Use default cache like courses2
      dispatch({ type: CHAT_ACTIONS.SET_CONTACTS, payload: contacts || [] })

      const { selectedContact, messages } = stateRef.current

      // Auto-update selected contact
      if (selectedContact) {
        const updated = contacts.find((c) => c.id === selectedContact.id)
        if (updated) {
          dispatch({
            type: CHAT_ACTIONS.UPDATE_CONTACT,
            payload: { contact: updated, messages },
          })
        }
      }

      if (!silent) dispatch({ type: CHAT_ACTIONS.SET_LOADING, payload: false })
      return contacts
    })

    pendingFetchRef.current = promise

    try {
      return await promise
    } finally {
      pendingFetchRef.current = null
    }
  }, [])

  /* -----------------------------------------------
     SELECT CONVERSATION
  ------------------------------------------------*/
  const selectConversation = useCallback(async (contactId, silent = false) => {
    const contacts = stateRef.current.contacts
    const contact = contacts.find((c) => c.id === contactId)

    if (!contact) {
      dispatch({ type: CHAT_ACTIONS.CLEAR_SELECTED })
      return
    }

    dispatch({ type: CHAT_ACTIONS.SET_SELECTED_CONTACT, payload: contact })

    if (!silent) {
      dispatch({ type: CHAT_ACTIONS.SET_LOADING, payload: true })
      dispatch({ type: CHAT_ACTIONS.SET_ERROR, payload: null })
    }

    // Always fetch fresh messages with timeout support
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 20000)
      
      const messages = await getStudentMessages(
        contact.studentId, 
        contact.programId,
        { signal: controller.signal, cache: 'default' } // Use default cache
      )
      
      clearTimeout(timeoutId)
      dispatch({ type: CHAT_ACTIONS.SET_MESSAGES, payload: messages || [] })
    } catch (err) {
      console.error('Error fetching messages:', err)
      dispatch({ type: CHAT_ACTIONS.SET_ERROR, payload: err.message })
    }

    dispatch({ type: CHAT_ACTIONS.SET_LOADING, payload: false })
  }, [])

  /* -----------------------------------------------
     SEND REPLY
  ------------------------------------------------*/
  const sendReply = useCallback(async (messageId, replyText) => {
    if (!replyText.trim()) return

    // Check if we're already sending a reply (prevent duplicate sends of same text)
    const currentState = stateRef.current
    if (currentState.sendingMessage) {
      // Allow multiple sends, but prevent if already sending
      console.log('Already sending a message, please wait...')
    }

    dispatch({ type: CHAT_ACTIONS.SET_SENDING, payload: true })
    dispatch({ type: CHAT_ACTIONS.SET_ERROR, payload: null })

    // Generate a temporary ID for the optimistic reply
    const tempReplyId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    // Optimistically add reply to UI immediately
    dispatch({
      type: CHAT_ACTIONS.ADD_OPTIMISTIC_REPLY,
      payload: { messageId, replyText: replyText.trim(), tempReplyId },
    })

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 20000)
      
      const reply = await sendReplyService(messageId, replyText.trim(), {
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)

      // Remove optimistic flag and update with real message ID
      dispatch({
        type: CHAT_ACTIONS.REMOVE_OPTIMISTIC_REPLY,
        payload: { messageId, realMessageId: reply?.id },
      })

      // Refresh in background (non-blocking) - don't wait for it
      fetchConversations(true).catch(err => {
        console.error('Background refresh failed:', err)
      })
      
      // Refresh messages in background
      const selected = stateRef.current.selectedContact
      if (selected) {
        selectConversation(selected.id, true).catch(err => {
          console.error('Background message refresh failed:', err)
        })
      }

      return reply
    } catch (err) {
      // Remove optimistic reply on error - find and remove by parent message ID
      const tempReply = stateRef.current.messages.find(
        m => m.isOptimistic && m.parentMessageId === messageId
      )
      if (tempReply) {
        dispatch({
          type: CHAT_ACTIONS.REMOVE_OPTIMISTIC_REPLY,
          payload: { messageId: tempReply.id },
        })
        // Actually remove it from messages array on error
        const errorMessages = stateRef.current.messages.filter(m => m.id !== tempReply.id)
        dispatch({ type: CHAT_ACTIONS.SET_MESSAGES, payload: errorMessages })
      }
      
      dispatch({ type: CHAT_ACTIONS.SET_ERROR, payload: err.message })
      throw err
    } finally {
      dispatch({ type: CHAT_ACTIONS.SET_SENDING, payload: false })
    }
  }, [fetchConversations, selectConversation])

  /* -----------------------------------------------
     CLEAR SELECTED
  ------------------------------------------------*/
  const clearSelected = useCallback(() => {
    dispatch({ type: CHAT_ACTIONS.CLEAR_SELECTED })
  }, [])

  /* -----------------------------------------------
     MEMOIZED VALUE
  ------------------------------------------------*/
  const value = useMemo(
    () => ({
      ...state,
      fetchConversations,
      selectConversation,
      sendReply,
      clearSelected,
    }),
    [state, fetchConversations, selectConversation, sendReply, clearSelected]
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

/* -----------------------------------------------
   HOOK
-----------------------------------------------*/
export function useChat() {
  const context = useContext(ChatContext)
  if (!context) throw new Error('useChat must be used inside ChatProvider')
  return context
}
