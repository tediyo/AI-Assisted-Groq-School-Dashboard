'use client'

export default function Loader({ size = 'md', text, className = '', spinnerClassName = '' }) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  }

  // Determine border colors based on spinnerClassName
  const borderColor = spinnerClassName.includes('text-white') || className.includes('text-white')
    ? 'border-white/30 border-t-white'
    : 'border-gray-300 border-t-gray-900'

  const textColor = spinnerClassName.includes('text-white') || className.includes('text-white')
    ? 'text-white'
    : 'text-gray-600'

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div className={`${sizeClasses[size]} border-2 ${borderColor} rounded-full animate-spin ${spinnerClassName}`}></div>
      {text && (
        <div className={`text-sm ${textColor}`}>{text}</div>
      )}
    </div>
  )
}

