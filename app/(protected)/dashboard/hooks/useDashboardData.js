'use client'

import { useQuery } from '@tanstack/react-query'
import { getPipelineData, getAnalyticalData, getStrategicData, getTrendData } from '@/services/dashboard'

export function usePipelineData() {
  return useQuery({
    queryKey: ['dashboard', 'pipeline'],
    queryFn: getPipelineData,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useAnalyticalData(dateRange) {
  return useQuery({
    queryKey: ['dashboard', 'analytical', dateRange],
    queryFn: () => getAnalyticalData(dateRange),
    staleTime: 2 * 60 * 1000,
    enabled: !!dateRange || dateRange === null, // Allow null for default
  })
}

export function useStrategicData() {
  return useQuery({
    queryKey: ['dashboard', 'strategic'],
    queryFn: getStrategicData,
    staleTime: 5 * 60 * 1000, // 5 minutes (strategic data changes less frequently)
  })
}

export function useTrendData(dateRange) {
  return useQuery({
    queryKey: ['dashboard', 'trend', dateRange],
    queryFn: () => getTrendData(dateRange),
    staleTime: 2 * 60 * 1000,
    enabled: !!dateRange || dateRange === null,
  })
}

