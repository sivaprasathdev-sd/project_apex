import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const hasCredentials = !!(supabaseUrl && supabaseAnonKey && supabaseUrl !== 'your_supabase_url_here')

// Initialize actual Supabase client if credentials exist
export const supabase = hasCredentials 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export const isMockMode = !hasCredentials

// --- LocalStorage Mock Client for Demo Mode ---
const getMockData = (key, defaultVal = []) => {
  try {
    const data = localStorage.getItem(`apex_mock_${key}`)
    return data ? JSON.parse(data) : defaultVal
  } catch (e) {
    return defaultVal
  }
}

const setMockData = (key, data) => {
  localStorage.setItem(`apex_mock_${key}`, JSON.stringify(data))
}

// Seed initial mock data if empty
if (isMockMode) {
  if (getMockData('collections').length === 0) {
    const defaultCollection = {
      id: 'mock-collection-1',
      name: 'Demo JSONPlaceholder Suite',
      description: 'A mock api suite testing typical endpoints.',
      profile_id: 'mock-user-id',
      created_at: new Date().toISOString()
    }
    const defaultRequests = [
      {
        id: 'mock-req-1',
        collection_id: 'mock-collection-1',
        name: 'Get User Post 1',
        method: 'GET',
        url: 'https://jsonplaceholder.typicode.com/posts/1',
        headers: { 'Content-Type': 'application/json' },
        body: '',
        assertions: [
          { type: 'status_code', expected: '200' },
          { type: 'json_contains', target: 'id', expected: 1 },
          { type: 'max_response_time', expected: '800' }
        ],
        sort_order: 0,
        created_at: new Date().toISOString()
      },
      {
        id: 'mock-req-2',
        collection_id: 'mock-collection-1',
        name: 'Create a New Post',
        method: 'POST',
        url: 'https://jsonplaceholder.typicode.com/posts',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'foo', body: 'bar', userId: 1 }, null, 2),
        assertions: [
          { type: 'status_code', expected: '201' },
          { type: 'json_contains', target: 'title', expected: 'foo' }
        ],
        sort_order: 1,
        created_at: new Date().toISOString()
      }
    ]
    setMockData('collections', [defaultCollection])
    setMockData('requests', defaultRequests)
  }
}

export const mockDb = {
  auth: {
    getUser: async () => {
      const user = getMockData('user', null)
      return { data: { user }, error: null }
    },
    signUp: async ({ email, password, options }) => {
      const username = options?.data?.username || email.split('@')[0]
      const user = { id: 'mock-user-id', email, user_metadata: { username } }
      setMockData('user', user)
      return { data: { user }, error: null }
    },
    signInWithPassword: async ({ email, password }) => {
      const user = { id: 'mock-user-id', email, user_metadata: { username: email.split('@')[0] } }
      setMockData('user', user)
      return { data: { user }, error: null }
    },
    signOut: async () => {
      localStorage.removeItem('apex_mock_user')
      return { error: null }
    },
    onAuthStateChange: (callback) => {
      // Simulate listener
      const user = getMockData('user', null)
      callback(user ? 'SIGNED_IN' : 'SIGNED_OUT', user ? { user } : null)
      return { data: { subscription: { unsubscribe: () => {} } } }
    }
  },
  
  from: (table) => {
    return {
      select: (query = '*') => {
        let data = getMockData(table)
        
        return {
          order: (col, { ascending = true } = {}) => {
            data.sort((a, b) => {
              if (a[col] < b[col]) return ascending ? -1 : 1
              if (a[col] > b[col]) return ascending ? 1 : -1
              return 0
            })
            return {
              data,
              error: null,
              then: (cb) => cb({ data, error: null })
            }
          },
          eq: (col, val) => {
            const filtered = data.filter(item => item[col] === val)
            return {
              data: filtered,
              error: null,
              order: (c, { ascending = true } = {}) => {
                filtered.sort((a, b) => {
                  if (a[c] < b[c]) return ascending ? -1 : 1
                  if (a[c] > b[c]) return ascending ? 1 : -1
                  return 0
                })
                return { data: filtered, error: null, then: (cb) => cb({ data: filtered, error: null }) }
              },
              then: (cb) => cb({ data: filtered, error: null })
            }
          },
          single: () => {
            return {
              data: data[0] || null,
              error: data[0] ? null : { message: 'Row not found' },
              then: (cb) => cb({ data: data[0] || null, error: data[0] ? null : { message: 'Row not found' } })
            }
          },
          then: (cb) => cb({ data, error: null })
        }
      },
      insert: (rows) => {
        const data = getMockData(table)
        const newRows = (Array.isArray(rows) ? rows : [rows]).map(row => ({
          id: Math.random().toString(36).substring(2, 11),
          created_at: new Date().toISOString(),
          ...row
        }))
        const updated = [...data, ...newRows]
        setMockData(table, updated)
        return {
          data: newRows,
          error: null,
          select: () => ({
            single: () => ({
              data: newRows[0],
              error: null,
              then: (cb) => cb({ data: newRows[0], error: null })
            }),
            then: (cb) => cb({ data: newRows, error: null })
          }),
          then: (cb) => cb({ data: newRows, error: null })
        }
      },
      update: (values) => {
        return {
          eq: (col, val) => {
            const data = getMockData(table)
            const updated = data.map(item => {
              if (item[col] === val) {
                return { ...item, ...values }
              }
              return item
            })
            setMockData(table, updated)
            const matched = updated.filter(item => item[col] === val)
            return {
              data: matched,
              error: null,
              then: (cb) => cb({ data: matched, error: null })
            }
          }
        }
      },
      delete: () => {
        return {
          eq: (col, val) => {
            const data = getMockData(table)
            const filtered = data.filter(item => item[col] !== val)
            setMockData(table, filtered)
            return {
              data: [],
              error: null,
              then: (cb) => cb({ data: [], error: null })
            }
          }
        }
      }
    }
  }
}

// Unified client export
export const db = isMockMode ? mockDb : supabase
export const auth = isMockMode ? mockDb.auth : supabase.auth
