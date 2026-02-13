import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables')
}

const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')

/**
 * GET /api/chat/messages?student_id=xxx&program_id=xxx
 * 
 * Optimized endpoint to fetch messages for a specific conversation.
 * 
 * Performance optimizations:
 * - Direct database query with indexed filters
 * - Only fetches required fields
 * - Server-side sorting
 * - Supports pagination via limit/offset
 * - Supports AbortController
 */
export async function GET(request) {
  const startTime = performance.now()
  
  try {
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('student_id')
    const programId = searchParams.get('program_id')
    const schoolId = searchParams.get('school_id')
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!studentId || !schoolId) {
      return NextResponse.json(
        { error: 'student_id and school_id are required' },
        { status: 400 }
      )
    }

    // Check for abort signal
    const signal = request.signal
    if (signal?.aborted) {
      return NextResponse.json(
        { error: 'Request aborted' },
        { status: 499 }
      )
    }

    // Build optimized query - get all messages (student messages + school replies)
    // We need to get:
    // 1. Student messages matching the criteria
    // 2. Reply messages (where parent_message_id exists) that belong to those student messages
    let baseQuery = supabase
      .from('student_messages')
      .select('id, message, reply, sent_at, reply_timestamp, message_type, status, parent_message_id, program_id')
      .eq('student_id', studentId)
      .eq('school_id', schoolId)

    // Filter by program_id if provided
    if (programId) {
      // Get messages with this program_id OR replies (parent_message_id not null)
      // We'll filter replies client-side to match the program_id of their parent
      baseQuery = baseQuery.or(`program_id.eq.${programId},parent_message_id.not.is.null`)
    } else {
      // Get messages without program_id OR replies
      baseQuery = baseQuery.or(`program_id.is.null,parent_message_id.not.is.null`)
    }

    const query = baseQuery
      .order('sent_at', { ascending: true })
      .range(offset, offset + limit - 1)

    const { data, error } = await query

    if (error) {
      console.error('Error fetching messages:', error)
      return NextResponse.json(
        { error: error.message || 'Failed to fetch messages' },
        { status: 500 }
      )
    }

    // First, get all parent message IDs to filter replies correctly
    const parentMessageIds = new Set(
      (data || [])
        .filter(msg => !msg.parent_message_id)
        .map(msg => msg.id)
    )

    // Transform to chat message format
    const messages = []
    for (const msg of data || []) {
      // Check if this is a school reply (new format) or a student message with old reply format
      const isSchoolReply = msg.message_type === 'school_reply' || msg.parent_message_id
      
      if (isSchoolReply) {
        // This is a school reply - only include if its parent matches our filter
        if (parentMessageIds.has(msg.parent_message_id)) {
          messages.push({
            id: msg.id,
            text: msg.message,
            sender: 'school',
            timestamp: new Date(msg.sent_at).toISOString(),
            fullTimestamp: new Date(msg.sent_at).getTime(),
            messageType: 'reply',
            status: msg.status || 'sent',
            parentMessageId: msg.parent_message_id
          })
        }
      } else {
        // This is a student message - check if it matches program_id filter
        const matchesProgram = programId 
          ? msg.program_id === programId 
          : !msg.program_id
        
        if (matchesProgram) {
          messages.push({
            id: msg.id,
            text: msg.message,
            sender: 'student',
            timestamp: new Date(msg.sent_at).toISOString(),
            fullTimestamp: new Date(msg.sent_at).getTime(),
            messageType: msg.message_type,
            status: msg.status
          })

          // Also add old-format reply if it exists (backward compatibility)
          if (msg.reply) {
            messages.push({
              id: `${msg.id}_reply`,
              text: msg.reply,
              sender: 'school',
              timestamp: new Date(msg.reply_timestamp).toISOString(),
              fullTimestamp: new Date(msg.reply_timestamp).getTime(),
              messageType: 'reply',
              status: 'sent'
            })
          }
        }
      }
    }

    // Sort by timestamp (already sorted from DB, but ensure)
    messages.sort((a, b) => a.fullTimestamp - b.fullTimestamp)

    const duration = performance.now() - startTime
    console.log(`[API] Messages fetched in ${duration.toFixed(2)}ms`)

    return NextResponse.json(messages, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=60', // Short cache for faster loads
        'X-Response-Time': `${duration.toFixed(2)}ms`,
      },
    })
  } catch (error) {
    console.error('Error in GET /api/chat/messages:', error)
    
    if (error.name === 'AbortError' || error.message?.includes('aborted')) {
      return NextResponse.json(
        { error: 'Request aborted' },
        { status: 499 }
      )
    }
    
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

