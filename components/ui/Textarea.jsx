'use client'

import { memo } from 'react'

const Textarea = memo(function Textarea({ className = '', rows = 4, ...props }) {
  return (
    <textarea
      rows={rows}
      className={[
        'w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm',
        'placeholder:text-gray-400',
        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
        'resize-none',
        className,
      ].join(' ')}
      {...props}
    />
  )
})

export default Textarea







