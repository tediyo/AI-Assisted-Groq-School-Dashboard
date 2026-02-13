'use client'

import { useState, useEffect, useRef, memo } from 'react'
import Input from './Input'
import { useDebounce } from '@/utils/hooks/useDebounce'

/**
 * Input component with built-in debouncing
 * Prevents excessive re-renders and API calls while typing
 */
function DebouncedInput({ 
  value: externalValue, 
  onChange, 
  debounceMs = 300,
  onDebouncedChange,
  ...props 
}) {
  const [internalValue, setInternalValue] = useState(externalValue || '')
  const debouncedValue = useDebounce(internalValue, debounceMs)
  const isControlled = externalValue !== undefined
  const value = isControlled ? externalValue : internalValue

  // Update internal value when external value changes
  useEffect(() => {
    if (isControlled && externalValue !== internalValue) {
      setInternalValue(externalValue)
    }
  }, [externalValue, isControlled])

  // Call debounced callback
  useEffect(() => {
    if (onDebouncedChange && debouncedValue !== (isControlled ? externalValue : '')) {
      onDebouncedChange(debouncedValue)
    }
  }, [debouncedValue, onDebouncedChange, isControlled, externalValue])

  const handleChange = (e) => {
    const newValue = e.target.value
    if (!isControlled) {
      setInternalValue(newValue)
    }
    if (onChange) {
      onChange(e)
    }
  }

  return (
    <Input
      {...props}
      value={value}
      onChange={handleChange}
    />
  )
}

export default memo(DebouncedInput)







