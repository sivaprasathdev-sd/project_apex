import React, { useState, useEffect } from 'react'
import { db, auth, isMockMode } from './lib/supabase'
import Auth from './components/Auth'
import CollectionManager from './components/CollectionManager'
import RequestBuilder from './components/RequestBuilder'
import DiagnosticPanel from './components/DiagnosticPanel'
import HistoryDashboard from './components/HistoryDashboard'
import axios from 'axios'
import lodash from 'lodash'

export default function App() {
  const [user, setUser] = useState(null)
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('apex_theme') === 'dark' || 
      (!localStorage.getItem('apex_theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)
  })

  const [collections, setCollections] = useState([])
  const [activeCollection, setActiveCollection] = useState(null)
  const [requests, setRequests] = useState([])
  const [activeRequest, setActiveRequest] = useState(null)
  const [diagnosticResult, setDiagnosticResult] = useState(null)
  const [testRuns, setTestRuns] = useState([])
  const [isExecuting, setIsExecuting] = useState(false)
  const [useProxy, setUseProxy] = useState(false)
  const [showHistory, setShowHistory] = useState(false) // Default to false so request settings are nice and large


  // Listen to Auth State
  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await auth.getUser()
      if (user) {
        setUser(user)
      } else {
        const localUser = localStorage.getItem('apex_mock_user')
        if (localUser) {
          setUser(JSON.parse(localUser))
        }
      }
    }
    checkUser()
  }, [])

  // Manage Dark Mode class on document element
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('apex_theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('apex_theme', 'light')
    }
  }, [isDark])

  // Fetch Collections when User logs in
  useEffect(() => {
    if (user) {
      fetchCollections()
    } else {
      setCollections([])
      setActiveCollection(null)
      setRequests([])
      setActiveRequest(null)
      setDiagnosticResult(null)
      setTestRuns([])
    }
  }, [user])

  // Fetch Requests and runs when active collection changes
  useEffect(() => {
    if (activeCollection) {
      fetchRequests(activeCollection.id)
      fetchTestRuns(activeCollection.id)
    } else {
      setRequests([])
      setActiveRequest(null)
      setDiagnosticResult(null)
      setTestRuns([])
    }
  }, [activeCollection])

  const fetchCollections = async () => {
    try {
      const { data, error } = await db.from('collections').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setCollections(data || [])
      if (data && data.length > 0 && !activeCollection) {
        setActiveCollection(data[0])
      }
    } catch (e) {
      console.error('Error fetching collections', e)
    }
  }

  const fetchRequests = async (collectionId) => {
    try {
      const { data, error } = await db.from('requests').select('*').eq('collection_id', collectionId).order('sort_order', { ascending: true })
      if (error) throw error
      setRequests(data || [])
      if (data && data.length > 0) {
        setActiveRequest(data[0])
      } else {
        setActiveRequest(null)
      }
    } catch (e) {
      console.error('Error fetching requests', e)
    }
  }

  const fetchTestRuns = async (collectionId) => {
    try {
      const { data, error } = await db.from('test_runs').select('*').eq('collection_id', collectionId).order('started_at', { ascending: false })
      if (error) throw error
      setTestRuns(data || [])
    } catch (e) {
      console.error('Error fetching test runs', e)
    }
  }

  const handleCreateCollection = async (name) => {
    try {
      const { data, error } = await db.from('collections').insert({
        name,
        profile_id: user.id,
        description: 'New api testing collection'
      }).select().single()
      if (error) throw error
      setCollections([data, ...collections])
      setActiveCollection(data)
    } catch (e) {
      console.error('Error creating collection', e)
    }
  }

  const handleDeleteCollection = async (id) => {
    try {
      const { error } = await db.from('collections').delete().eq('id', id)
      if (error) throw error
      const updated = collections.filter(c => c.id !== id)
      setCollections(updated)
      if (activeCollection?.id === id) {
        setActiveCollection(updated[0] || null)
      }
    } catch (e) {
      console.error('Error deleting collection', e)
    }
  }

  const handleCreateRequest = async (name) => {
    if (!activeCollection) return
    try {
      const { data, error } = await db.from('requests').insert({
        collection_id: activeCollection.id,
        name,
        method: 'GET',
        url: 'https://jsonplaceholder.typicode.com/posts/1',
        headers: {},
        body: '',
        assertions: [],
        sort_order: requests.length
      }).select().single()
      if (error) throw error
      const updated = [...requests, data]
      setRequests(updated)
      setActiveRequest(data)
    } catch (e) {
      console.error('Error creating request', e)
    }
  }

  const handleDeleteRequest = async (id) => {
    try {
      const { error } = await db.from('requests').delete().eq('id', id)
      if (error) throw error
      const updated = requests.filter(r => r.id !== id)
      setRequests(updated)
      if (activeRequest?.id === id) {
        setActiveRequest(updated[0] || null)
      }
    } catch (e) {
      console.error('Error deleting request', e)
    }
  }

  const handleSaveRequest = async (updatedRequest) => {
    try {
      const { error } = await db.from('requests').update({
        name: updatedRequest.name,
        method: updatedRequest.method,
        url: updatedRequest.url,
        headers: updatedRequest.headers,
        body: updatedRequest.body,
        assertions: updatedRequest.assertions
      }).eq('id', updatedRequest.id)
      
      if (error) throw error
      
      setRequests(requests.map(r => r.id === updatedRequest.id ? updatedRequest : r))
      setActiveRequest(updatedRequest)
      alert('Request configuration saved!')
    } catch (e) {
      console.error('Error saving request', e)
      alert('Failed to save config: ' + e.message)
    }
  }

  const handleReorderRequests = async (reordered) => {
    // Optimistic UI update
    setRequests(reordered)
    try {
      // Update sort order in db
      for (let i = 0; i < reordered.length; i++) {
        await db.from('requests').update({ sort_order: i }).eq('id', reordered[i].id)
      }
    } catch (e) {
      console.error('Error updating requests sort order', e)
    }
  }

  // --- Core Request and Assertion Execution Logic ---
  const runSingleRequest = async (requestDef) => {
    const startTime = Date.now()
    let response
    let status = 'passed'
    const assertionResults = []
    
    // Choose to use proxy to bypass CORS if selected
    let targetUrl = requestDef.url
    if (useProxy) {
      targetUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(requestDef.url)}`
    }

    try {
      const config = {
        method: requestDef.method,
        url: targetUrl,
        headers: typeof requestDef.headers === 'string' ? JSON.parse(requestDef.headers) : requestDef.headers,
        data: requestDef.body && requestDef.method !== 'GET' ? JSON.parse(requestDef.body) : null,
        timeout: 10000,
        validateStatus: () => true // Allow non-200 responses to be examined
      }
      
      response = await axios(config)
    } catch (error) {
      return {
        status: 'failed',
        statusCode: null,
        responseTimeMs: Date.now() - startTime,
        assertionResults: [{
          assertion: { type: 'connection' },
          passed: false,
          message: `Connection failed: ${error.message}. ${
            !useProxy ? 'Try enabling the CORS Bypass Proxy option.' : ''
          }`
        }],
        responseData: null,
        responseHeaders: null,
        error: error.message
      }
    }

    const responseTimeMs = Date.now() - startTime
    const responseData = response.data
    const responseHeaders = response.headers

    // Evaluate assertions
    const assertions = requestDef.assertions || []
    for (const assertion of assertions) {
      let passed = false
      let message = ''

      if (assertion.type === 'status_code') {
        passed = response.status === parseInt(assertion.expected)
        message = `Expected status ${assertion.expected}, got ${response.status}`
      }
      else if (assertion.type === 'json_contains') {
        const actualValue = lodash.get(responseData, assertion.target)
        // Convert expected to match types roughly (e.g. number vs string)
        const expectedVal = isNaN(assertion.expected) ? assertion.expected : Number(assertion.expected)
        passed = lodash.isEqual(actualValue, expectedVal) || String(actualValue) === String(assertion.expected)
        message = `Expected path '${assertion.target}' to equal '${assertion.expected}', got '${actualValue}'`
      }
      else if (assertion.type === 'max_response_time') {
        passed = responseTimeMs <= parseInt(assertion.expected)
        message = `Expected response time ≤ ${assertion.expected}ms, got ${responseTimeMs}ms`
      }

      if (!passed) status = 'failed'
      assertionResults.push({
        assertion,
        passed,
        message
      })
    }

    return {
      status,
      statusCode: response.status,
      responseTimeMs,
      assertionResults,
      responseData,
      responseHeaders
    }
  }

  // Execute Entire Test Suite (all requests in active collection in sequence)
  const handleExecuteSuite = async () => {
    if (requests.length === 0) return
    setIsExecuting(true)
    setDiagnosticResult(null)

    const startTime = Date.now()
    let suiteFailed = false
    let passedCount = 0
    const totalRequests = requests.length
    
    // Create new running test_run record
    const { data: runRecord, error: runError } = await db.from('test_runs').insert({
      collection_id: activeCollection.id,
      triggered_by: 'manual',
      status: 'running',
      duration_ms: 0,
      success_rate: 0
    }).select().single()

    const resultsToInsert = []
    let lastResult = null

    for (const req of requests) {
      const result = await runSingleRequest(req)
      lastResult = result

      if (result.status === 'failed') {
        suiteFailed = true
      } else {
        passedCount++
      }

      resultsToInsert.push({
        test_run_id: runRecord.id,
        request_id: req.id,
        status: result.status,
        status_code: result.statusCode,
        response_time_ms: result.responseTimeMs,
        assertion_results: result.assertionResults
      })
    }

    const totalDuration = Date.now() - startTime
    const successRate = (passedCount / totalRequests) * 100
    const finalStatus = suiteFailed ? 'failed' : 'passed'

    // Update test_run record with final stats
    await db.from('test_runs').update({
      status: finalStatus,
      duration_ms: totalDuration,
      success_rate: successRate
    }).eq('id', runRecord.id)

    // Insert results to db
    await db.from('test_results').insert(resultsToInsert)

    // Set diagnostic panel to view the last request outcome
    setDiagnosticResult(lastResult)
    setIsExecuting(false)

    // Refresh history
    fetchTestRuns(activeCollection.id)
    setShowHistory(true)
  }

  const handleLogout = async () => {
    await auth.signOut()
    localStorage.removeItem('apex_mock_user')
    setUser(null)
  }

  if (!user) {
    return <Auth onAuthSuccess={(user) => setUser(user)} />
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50 dark:bg-darkbg text-slate-800 dark:text-slate-200">
      {/* Premium Navigation Header */}
      <header className="h-16 px-6 bg-white/70 dark:bg-darkbg-50/70 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-brand-500 rounded-xl text-white shadow-sm shadow-brand-500/10">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-800 dark:text-white m-0">Project Apex</h1>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">Developer Dashboard</p>
          </div>
        </div>

        {/* Global Toolbar Options */}
        <div className="flex items-center gap-4">
          {/* CORS Proxy toggle */}
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-400 select-none">
            <input
              type="checkbox"
              checked={useProxy}
              onChange={(e) => setUseProxy(e.target.checked)}
              className="rounded text-brand-500 focus:ring-brand-500/30 w-4 h-4 border-slate-300 dark:border-slate-800 dark:bg-darkbg"
            />
            <span>CORS Bypass Proxy</span>
          </label>

          {/* Theme Toggle */}
          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-darkbg-100 dark:hover:bg-darkbg-50 text-slate-600 dark:text-slate-400 rounded-xl transition-colors"
            title="Toggle Light/Dark Theme"
          >
            {isDark ? (
              <svg className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.46 5.05L5.75 4.343a1 1 0 10-1.414 1.414l.707.707zM4 11a1 1 0 100-2H3a1 1 0 100 2h1z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
              </svg>
            )}
          </button>

          {/* User Profile info */}
          <div className="flex items-center gap-3 border-l border-slate-200 dark:border-slate-800 pl-4 text-xs font-semibold">
            <div className="text-right">
              <span className="block text-slate-800 dark:text-slate-200">
                {user.user_metadata?.username || user.email}
              </span>
              <span className="block text-[10px] text-brand-500 font-bold">
                {isMockMode ? 'Guest Mode' : 'Supabase Active'}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 hover:bg-slate-100 dark:hover:bg-darkbg-50 text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 rounded-xl transition-colors"
              title="Sign Out"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid Panels */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        <CollectionManager
          collections={collections}
          activeCollection={activeCollection}
          setActiveCollection={setActiveCollection}
          onCreateCollection={handleCreateCollection}
          onDeleteCollection={handleDeleteCollection}
          requests={requests}
          activeRequest={activeRequest}
          setActiveRequest={setActiveRequest}
          onCreateRequest={handleCreateRequest}
          onDeleteRequest={handleDeleteRequest}
          onReorderRequests={handleReorderRequests}
          onExecuteSuite={handleExecuteSuite}
          isExecuting={isExecuting}
        />

        {/* Center Panel (Builder) & History Scroll area */}
        <div className="flex-1 flex flex-col overflow-y-auto min-h-0">
          <RequestBuilder
            request={activeRequest}
            onSaveRequest={handleSaveRequest}
          />
          {activeCollection && (
            <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-white/30 dark:bg-darkbg-100/10">
              {showHistory ? (
                <HistoryDashboard testRuns={testRuns} onClose={() => setShowHistory(false)} />
              ) : (
                <div className="flex justify-center py-2">
                  <button
                    onClick={() => setShowHistory(true)}
                    className="app-btn-secondary px-4 py-2 font-bold text-xs uppercase tracking-wide flex items-center gap-2 glow-orange"
                  >
                    <svg className="w-4 h-4 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
                    </svg>
                    <span>Show Analytics & Execution History ({testRuns.length})</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <DiagnosticPanel result={diagnosticResult} />
      </div>
    </div>
  )
}
