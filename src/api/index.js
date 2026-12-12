// 依環境變數選擇資料來源：沒有設定 Supabase 時一律使用假資料
import { createMockApi } from './mock.js'

const URL_ = import.meta.env.VITE_SUPABASE_URL || ''
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
const MODE = (import.meta.env.VITE_DATA_MODE || 'mock').toLowerCase()
const forceMock = new URLSearchParams(location.search).has('mock')

export const useSupabase = MODE === 'supabase' && URL_ && KEY && !forceMock

export async function loadApi() {
  if (!useSupabase) return createMockApi()
  const { createSupabaseApi } = await import('./supabase.js')
  return createSupabaseApi(URL_, KEY)
}
