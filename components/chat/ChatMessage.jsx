'use client'

export default function ChatMessage({ message }) {
  const isSentByMe = message.sender === 'school'
  const isSending = message.isOptimistic || message.status === 'sending'
  
  return (
    <div className={`flex ${isSentByMe ? 'justify-end' : 'justify-start'} items-end gap-2`}>
      <div className={`max-w-[70%] rounded-lg px-4 py-2.5 ${
        isSentByMe 
          ? isSending
            ? 'bg-gray-700 text-white opacity-75'
            : 'bg-gray-900 text-white'
          : 'bg-white border border-gray-200 text-gray-900 shadow-sm'
      }`}>
        <div className="text-sm whitespace-pre-wrap break-words leading-relaxed">{message.text}</div>
        <div className={`text-xs mt-1.5 flex items-center gap-1 ${
          isSentByMe ? 'text-gray-300' : 'text-gray-400'
        }`}>
          {formatMessageTime(message.timestamp)}
          {isSending && (
            <span className="text-xs opacity-75">• Sending...</span>
          )}
        </div>
      </div>
    </div>
  )
}

function formatMessageTime(timestamp) {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`
  return date.toLocaleDateString()
}
