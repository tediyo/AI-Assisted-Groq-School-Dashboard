import { getCachedSchoolId, getCachedUserId, getCachedProfile, getCachedUser } from '../utils/userCache'
import { useAuthStore } from '../store/auth'
import { restGet, restPost, restPatch } from '../utils/restApi'
import { supabase } from '../lib/supabase' // Keep for auth.getSession() only

// Helper to get current user's school_id (UUID) - tries auth store first, then cache
async function getUserSchoolId() {
  // Try auth store first (most reliable)
  const authStore = useAuthStore.getState()
  if (authStore.schoolId) {
    return authStore.schoolId
  }
  // Fallback to cache
  return await getCachedSchoolId()
}

// Helper to get school object with name - tries auth store first, then cache
async function getUserSchool() {
  try {
    // Try auth store first (most reliable and already loaded)
    const authStore = useAuthStore.getState()
    console.log('🔍 getUserSchool: Auth store state:', {
      hasSchool: !!authStore.school,
      schoolId: authStore.schoolId,
      school: authStore.school
    })
    
    if (authStore.school && typeof authStore.school === 'object' && Object.keys(authStore.school).length > 0) {
      console.log('✅ getUserSchool: Using school from auth store:', authStore.school)
      return authStore.school
    }
    
    if (authStore.schoolId) {
      console.log('🔍 getUserSchool: Fetching school by ID:', authStore.schoolId)
      // If we have schoolId but not school object, fetch it
      try {
        const schoolResult = await restGet('schools', {
          eq: { id: authStore.schoolId }
        }, { timeout: 5000 })
        const school = Array.isArray(schoolResult.data) ? schoolResult.data[0] : schoolResult.data
        if (school) {
          console.log('✅ getUserSchool: Fetched school from API:', school)
          return school
        }
      } catch (err) {
        console.warn('⚠️ getUserSchool: Error fetching school from API:', err)
        // Ignore errors - fallback to cache
      }
    }
    
    // Fallback to cache
    const profile = await getCachedProfile()
    if (profile && profile.schools) {
      console.log('✅ getUserSchool: Using school from cache:', profile.schools)
      return profile.schools
    }
    
    console.warn('⚠️ getUserSchool: No school found in auth store, API, or cache')
    return null
  } catch (error) {
    console.error('❌ Error in getUserSchool:', error)
    return null
  }
}

// Helper to get all possible school identifiers for matching
// IMPORTANT: Student dashboard sends school_id with spaces removed (e.g., "Stockholm University" → "StockholmUniversity")
// So we need to generate identifiers that match this format
async function getAllSchoolIdentifiers() {
  const school = await getUserSchool()
  const authStore = useAuthStore.getState()
  
  const identifiers = []
  
  // If we have school object, use it
  if (school) {
    // Add slug variations
    if (school.slug) {
      identifiers.push(school.slug)
      identifiers.push(school.slug.toLowerCase())
      identifiers.push(school.slug.toUpperCase())
      // Also add slug with no spaces (student dashboard format)
      identifiers.push(school.slug.replace(/\s+/g, ''))
      identifiers.push(school.slug.replace(/\s+/g, '').toLowerCase())
    }
    
    // Add name variations - CRITICAL: Include no-spaces version (student dashboard format)
    if (school.name) {
      // Original name
      identifiers.push(school.name)
      identifiers.push(school.name.toLowerCase())
      identifiers.push(school.name.toUpperCase())
      
      // No spaces version (this is what student dashboard sends!)
      const nameNoSpaces = school.name.replace(/\s+/g, '')
      identifiers.push(nameNoSpaces)
      identifiers.push(nameNoSpaces.toLowerCase())
      identifiers.push(nameNoSpaces.toUpperCase())
      
      // Also add variations with different case patterns
      identifiers.push(school.name.replace(/\s+/g, '').toLowerCase())
      identifiers.push(school.name.replace(/\s+/g, ''))
    }
    
    // Add ID as string
    if (school.id) {
      identifiers.push(String(school.id))
    }
  }
  
  // Also try to get from auth store schoolId (even if school object is missing)
  if (authStore.schoolId) {
    identifiers.push(String(authStore.schoolId))
  }
  
  // Try to get from cache as fallback
  if (identifiers.length === 0) {
    try {
      const profile = await getCachedProfile()
      if (profile?.schools) {
        const cachedSchool = profile.schools
        if (cachedSchool.name) {
          identifiers.push(cachedSchool.name)
          identifiers.push(cachedSchool.name.toLowerCase())
          // CRITICAL: Add no-spaces version
          const nameNoSpaces = cachedSchool.name.replace(/\s+/g, '')
          identifiers.push(nameNoSpaces)
          identifiers.push(nameNoSpaces.toLowerCase())
        }
        if (cachedSchool.slug) {
          identifiers.push(cachedSchool.slug)
          identifiers.push(cachedSchool.slug.toLowerCase())
          identifiers.push(cachedSchool.slug.replace(/\s+/g, ''))
        }
        if (cachedSchool.id) {
          identifiers.push(String(cachedSchool.id))
        }
      }
      
      // Also try schoolId from cache
      const cachedSchoolId = await getCachedSchoolId()
      if (cachedSchoolId) {
        identifiers.push(String(cachedSchoolId))
      }
    } catch (err) {
      console.warn('⚠️ getAllSchoolIdentifiers: Error getting from cache:', err)
    }
  }
  
  // Remove duplicates and nulls
  const unique = [...new Set(identifiers.filter(Boolean))]
  console.log('🔍 getAllSchoolIdentifiers: Generated', unique.length, 'identifiers:', unique)
  return unique
}

// Helper to get current user ID and info - uses cache
async function getCurrentUser() {
  const user = await getCachedUser()
  if (!user) return null

  const profile = await getCachedProfile()

  return {
    id: user.id,
    email: user.email || profile?.email || null,
    name: profile?.full_name || user.email?.split('@')[0] || 'School Staff'
  }
}

/**
 * Get all messages for the current school
 * Now uses school UUID as primary filter (after SQL fix)
 */
export async function getSchoolMessages(filters = {}) {
  try {
    // Get school UUID - this is now the primary identifier after SQL fix
    const schoolId = await getUserSchoolId()
    const school = await getUserSchool()
    
    if (!schoolId) {
      console.log('❌ No school_id found, returning empty array')
      return []
    }

    console.log('🔍 Chat: Fetching messages for school UUID:', schoolId)
    console.log('🏫 Chat: Current school:', { id: school?.id, name: school?.name, slug: school?.slug })

    let data = []
    
    // PRIMARY STRATEGY: Filter by school UUID (this should work now after SQL fix)
    try {
      const result = await restGet('student_messages', {
        eq: { school_id: schoolId },
        order: 'sent_at.desc',
        select: '*'
      }, {
        range: { from: 0, to: 499 },
        timeout: 20000
      })
      
      data = result.data || []
      console.log('✅ Chat: Found', data.length, 'messages with school UUID filter')
      
      if (data.length > 0) {
        // Verify all messages have the correct school_id
        const allMatch = data.every(msg => String(msg.school_id) === String(schoolId))
        if (!allMatch) {
          console.warn('⚠️ Chat: Some messages have different school_id values')
          const uniqueSchoolIds = [...new Set(data.map(m => m.school_id).filter(Boolean))]
          console.warn('   Found school_ids:', uniqueSchoolIds)
        }
      }
    } catch (uuidError) {
      console.warn('⚠️ Chat: Error with UUID filter:', uuidError.message)
      
      // FALLBACK: Try with school name (for edge cases where some messages weren't fixed yet)
      if (school?.name) {
        console.log('🔍 Chat: Trying fallback with school_name:', school.name)
        try {
          const nameResult = await restGet('student_messages', {
            order: 'sent_at.desc',
            select: '*',
            ilike: { school_name: school.name }
          }, {
            range: { from: 0, to: 499 },
            timeout: 20000
          })
          
          if (nameResult.data && nameResult.data.length > 0) {
            data = nameResult.data
            console.log('✅ Chat: Found', data.length, 'messages by school_name fallback')
            
            // Filter to only include messages that match UUID (if available) or name
            data = data.filter(msg => {
              const msgSchoolId = String(msg.school_id || '').trim()
              // Match by UUID first
              if (msgSchoolId === String(schoolId)) {
                return true
              }
              // Match by name as fallback
              if (school.name && String(msg.school_name || '').toLowerCase() === school.name.toLowerCase()) {
                return true
              }
              return false
            })
            
            console.log('✅ Chat: Filtered to', data.length, 'messages after fallback filtering')
          }
        } catch (nameError) {
          console.warn('⚠️ Chat: Error with school_name fallback:', nameError.message)
        }
      }
    }

    // Apply additional filters client-side (programId, status)
    if (filters.programId) {
      data = data.filter(msg => msg.program_id === filters.programId)
    }

    if (filters.status) {
      data = data.filter(msg => msg.status === filters.status)
    }

    // Filter unread only (messages without replies) client-side
    if (filters.unreadOnly) {
      data = data.filter(msg => !msg.reply)
    }
    
    console.log('✅ Chat: Returning', data.length, 'messages after all filtering')
    return data
  } catch (error) {
    console.error('Error getting school messages:', error)
    throw error
  }
}

/**
 * Get messages grouped by student (for chat contacts list)
 */
export async function getMessagesGroupedByStudent() {
  try {
    const messages = await getSchoolMessages()

    console.log('💬 getMessagesGroupedByStudent: Fetched', messages?.length || 0, 'messages from database')

    if (!messages || messages.length === 0) {
      console.log('💬 getMessagesGroupedByStudent: No messages found, returning empty array')
      return []
    }

    // Group messages by student_id and program_id
    const contactsMap = new Map()

    messages.forEach(message => {
      // Skip messages without required fields
      if (!message.student_id || !message.id) {
        console.warn('⚠️ getMessagesGroupedByStudent: Skipping message with missing fields:', {
          id: message.id,
          student_id: message.student_id,
          hasMessage: !!message.message
        })
        return
      }
      
      const contactKey = `${message.student_id}_${message.program_id || 'general'}`

      if (!contactsMap.has(contactKey)) {
        contactsMap.set(contactKey, {
          id: contactKey,
          studentId: message.student_id,
          studentName: message.student_name || 'Unknown Student',
          studentEmail: message.student_email || '',
          programId: message.program_id,
          programTitle: message.program_title || 'General Inquiry',
          schoolId: message.school_id,
          schoolName: message.school_name,
          lastMessage: message.message || '',
          lastReply: message.reply || null,
          timestamp: message.sent_at || new Date().toISOString(),
          replyTimestamp: message.reply_timestamp || null,
          unread: !message.reply, // Unread if no reply yet
          messages: []
        })
      }

      const contact = contactsMap.get(contactKey)

      // Add student message (only if message text exists)
      if (message.message) {
        contact.messages.push({
          id: message.id,
          text: message.message,
          sender: 'student',
          timestamp: new Date(message.sent_at || Date.now()).toISOString(),
          fullTimestamp: new Date(message.sent_at || Date.now()).getTime(),
          messageType: message.message_type || 'message',
          status: message.status || 'sent'
        })
      }

      // Add reply if exists
      if (message.reply && message.reply_timestamp) {
        contact.messages.push({
          id: message.id + '_reply',
          text: message.reply,
          sender: 'school',
          timestamp: new Date(message.reply_timestamp).toISOString(),
          fullTimestamp: new Date(message.reply_timestamp).getTime(),
          messageType: 'reply',
          status: 'sent'
        })
      }

      // Update last message/reply
      const lastTimestamp = message.reply_timestamp 
        ? new Date(message.reply_timestamp).getTime()
        : new Date(message.sent_at).getTime()

      if (lastTimestamp > new Date(contact.timestamp).getTime()) {
        contact.lastMessage = message.reply || message.message
        contact.timestamp = message.reply ? message.reply_timestamp : message.sent_at
        contact.lastReply = message.reply
        contact.unread = !message.reply
      }
    })

    // Convert map to array and sort by timestamp
    const contacts = Array.from(contactsMap.values())
    contacts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))

    // Sort messages within each contact
    contacts.forEach(contact => {
      contact.messages.sort((a, b) => a.fullTimestamp - b.fullTimestamp)
    })

    console.log('💬 getMessagesGroupedByStudent: Grouped into', contacts.length, 'contacts')
    contacts.forEach(contact => {
      console.log('  -', contact.studentName, ':', contact.messages.length, 'messages')
    })

    return contacts
  } catch (error) {
    console.error('Error grouping messages:', error)
    throw error
  }
}

/**
 * Get messages for a specific student conversation
 */
export async function getStudentMessages(studentId, programId = null) {
  try {
    // First, try to get all school messages and filter client-side
    const allMessages = await getSchoolMessages()
    
    if (allMessages && allMessages.length > 0) {
      // Filter for this student
      let filtered = allMessages.filter(msg => msg.student_id === studentId)
      
      // Filter by program if specified
      if (programId) {
        filtered = filtered.filter(msg => msg.program_id === programId)
      } else {
        filtered = filtered.filter(msg => !msg.program_id || msg.program_id === null || msg.program_id === '')
      }
      
      // Convert to chat message format
      const messages = []
      filtered.forEach(message => {
        // Add student message
        messages.push({
          id: message.id,
          text: message.message,
          sender: 'student',
          timestamp: new Date(message.sent_at).toISOString(),
          fullTimestamp: new Date(message.sent_at).getTime(),
          messageType: message.message_type,
          status: message.status
        })

        // Add reply if exists
        if (message.reply) {
          messages.push({
            id: message.id + '_reply',
            text: message.reply,
            sender: 'school',
            timestamp: new Date(message.reply_timestamp).toISOString(),
            fullTimestamp: new Date(message.reply_timestamp).getTime(),
            messageType: 'reply',
            status: 'sent'
          })
        }
      })

      // Sort by timestamp
      messages.sort((a, b) => a.fullTimestamp - b.fullTimestamp)
      return messages
    }
    
    return []
  } catch (error) {
    console.error('Error getting student messages:', error)
    throw error
  }
}

/**
 * Send reply to a student message
 */
export async function sendReply(messageId, replyText) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      throw new Error('User must be authenticated and associated with a school')
    }

    const updateData = {
      reply: replyText,
      reply_timestamp: new Date().toISOString(),
      reply_by: user.name,
      reply_by_email: user.email,
      status: 'read', // Mark as read when replied
      updated_at: new Date().toISOString()
    }

    try {
      await restPatch(
        'student_messages',
        { eq: { id: messageId } },
        updateData,
        { timeout: 15000 }
      )

      // Fetch updated message
      const result = await restGet('student_messages', {
        eq: { id: messageId }
      }, { timeout: 10000 })

      const data = Array.isArray(result.data) ? result.data[0] : result.data
      if (!data) {
        throw new Error('Failed to fetch updated message')
      }

      return data
    } catch (error) {
      if (error.message?.includes('does not exist')) {
        throw new Error(
          'student_messages table does not exist or reply columns are missing. ' +
          'Please run: ALTER TABLE student_messages ADD COLUMN IF NOT EXISTS reply TEXT, ' +
          'ADD COLUMN IF NOT EXISTS reply_timestamp TIMESTAMPTZ, ' +
          'ADD COLUMN IF NOT EXISTS reply_by TEXT, ADD COLUMN IF NOT EXISTS reply_by_email TEXT;'
        )
      }
      throw error
    }
  } catch (error) {
    console.error('Error sending reply:', error)
    throw error
  }
}
