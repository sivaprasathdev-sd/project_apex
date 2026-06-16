import React, { useState, useEffect } from 'react'

export default function RequestBuilder({ request, onSaveRequest }) {
  const [name, setName] = useState('')
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('')
  const [headers, setHeaders] = useState('{}')
  const [body, setBody] = useState('')
  const [assertions, setAssertions] = useState([])
  const [headerError, setHeaderError] = useState(false)
  const [bodyError, setBodyError] = useState(false)
  const [activeTab, setActiveTab] = useState('params') // 'params', 'body', 'assertions'

  // Update internal states when selected request changes
  useEffect(() => {
    if (request) {
      setName(request.name || '')
      setMethod(request.method || 'GET')
      setUrl(request.url || '')
      setHeaders(
        typeof request.headers === 'string'
          ? request.headers
          : JSON.stringify(request.headers || {}, null, 2)
      )
      setBody(request.body || '')
      setAssertions(request.assertions || [])
    }
  }, [request])

  if (!request) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-orange-50/10 dark:bg-darkbg-200/5 p-8 text-center">
        <svg className="w-16 h-16 text-slate-300 dark:text-slate-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
        </svg>
        <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-1">No Request Selected</h3>
        <p className="text-sm text-slate-400 dark:text-slate-500 max-w-sm">
          Select an existing API request from the sidebar or create a new one to construct your HTTP test.
        </p>
      </div>
    )
  }

  const handleSave = () => {
    let parsedHeaders = {}
    try {
      parsedHeaders = JSON.parse(headers)
      setHeaderError(false)
    } catch (e) {
      setHeaderError(true)
      return
    }

    if (body) {
      try {
        JSON.parse(body)
        setBodyError(false)
      } catch (e) {
        // Body doesn't strictly have to be JSON, but let's warn or set flag if they want strict JSON.
        // We will allow text, but not block.
      }
    }

    onSaveRequest({
      ...request,
      name,
      method,
      url,
      headers: parsedHeaders,
      body,
      assertions
    })
  }

  const handleAddAssertion = (type) => {
    const newAssertion = {
      id: Math.random().toString(36).substring(2, 7),
      type,
      target: type === 'json_contains' ? 'id' : '',
      expected: type === 'status_code' ? '200' : type === 'max_response_time' ? '500' : ''
    }
    setAssertions([...assertions, newAssertion])
  }

  const handleUpdateAssertion = (id, field, value) => {
    setAssertions(
      assertions.map(a => (a.id === id || a.type === id ? { ...a, [field]: value } : a))
    )
  }

  const handleRemoveAssertion = (index) => {
    setAssertions(assertions.filter((_, i) => i !== index))
  }

  return (
    <div className="flex flex-col flex-shrink-0 min-h-[500px] bg-slate-50/50 dark:bg-darkbg-200/10 p-6 space-y-6 border-b border-slate-200 dark:border-slate-800">
      {/* Request Header Area */}
      <div className="flex flex-col gap-4">
        <div className="flex gap-4 items-center">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="text-lg font-bold text-slate-800 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-brand-500 focus:outline-none py-1 px-2 rounded transition-colors w-64"
            placeholder="Untitled Request"
          />
          <span className="text-xs text-slate-400 dark:text-slate-500">Auto-saves on "Save Config"</span>
        </div>

        {/* Method + URL Bar */}
        <div className="flex gap-3 items-center">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="px-3 py-2.5 bg-white dark:bg-darkbg-100 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-brand-600 dark:text-brand-400 cursor-pointer"
          >
            <option>GET</option>
            <option>POST</option>
            <option>PUT</option>
            <option>DELETE</option>
          </select>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://api.example.com/endpoints"
            className="app-input flex-1 py-2.5 text-sm"
          />
          <button
            onClick={handleSave}
            className="app-btn-primary py-2.5 px-6 font-bold shadow-md shadow-brand-500/10"
          >
            Save Config
          </button>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('params')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-[2px] transition-colors ${
            activeTab === 'params'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Headers
        </button>
        <button
          onClick={() => setActiveTab('body')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-[2px] transition-colors ${
            activeTab === 'body'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Body
        </button>
        <button
          onClick={() => setActiveTab('assertions')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-[2px] transition-colors ${
            activeTab === 'assertions'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Assertions ({assertions.length})
        </button>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-darkbg-50/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 overflow-y-auto">
        {/* Headers Tab */}
        {activeTab === 'params' && (
          <div className="flex flex-col h-full space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Headers (JSON Object format)
              </label>
              {headerError && (
                <span className="text-xs text-red-500 font-medium animate-pulse">Invalid JSON format</span>
              )}
            </div>
            <textarea
              value={headers}
              onChange={(e) => setHeaders(e.target.value)}
              placeholder='{ "Content-Type": "application/json" }'
              className="flex-1 font-mono text-xs p-4 bg-slate-50 dark:bg-darkbg-200/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500/30 focus:border-brand-500 resize-none min-h-[150px]"
            />
          </div>
        )}

        {/* Body Tab */}
        {activeTab === 'body' && (
          <div className="flex flex-col h-full space-y-2">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Request Payload (JSON or Raw Text)
            </label>
            <textarea
              value={body}
              disabled={method === 'GET'}
              onChange={(e) => setBody(e.target.value)}
              placeholder={method === 'GET' ? 'GET requests do not support payload bodies.' : '{ "name": "API Testing" }'}
              className={`flex-1 font-mono text-xs p-4 bg-slate-50 dark:bg-darkbg-200/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500/30 focus:border-brand-500 resize-none min-h-[150px] ${
                method === 'GET' ? 'opacity-40 cursor-not-allowed' : ''
              }`}
            />
          </div>
        )}

        {/* Assertions Tab */}
        {activeTab === 'assertions' && (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap items-center">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-2">Add Assertion:</span>
              <button
                onClick={() => handleAddAssertion('status_code')}
                className="app-btn-secondary py-1 px-3 text-xs flex items-center gap-1.5"
              >
                <span>Status Code</span>
              </button>
              <button
                onClick={() => handleAddAssertion('json_contains')}
                className="app-btn-secondary py-1 px-3 text-xs flex items-center gap-1.5"
              >
                <span>JSON Contains</span>
              </button>
              <button
                onClick={() => handleAddAssertion('max_response_time')}
                className="app-btn-secondary py-1 px-3 text-xs flex items-center gap-1.5"
              >
                <span>Latency Limit</span>
              </button>
            </div>

            <div className="space-y-3">
              {assertions.map((assertion, index) => (
                <div
                  key={assertion.id || index}
                  className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-darkbg-200/50 border border-slate-200 dark:border-slate-800 rounded-xl"
                >
                  {/* Assertion Type Badge */}
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 rounded-md">
                    {assertion.type.replace('_', ' ')}
                  </span>

                  {/* Dynamic inputs based on type */}
                  {assertion.type === 'status_code' && (
                    <div className="flex items-center gap-2 flex-1 text-sm">
                      <span className="text-slate-500">Assert Status Code is</span>
                      <input
                        type="number"
                        placeholder="200"
                        value={assertion.expected}
                        onChange={(e) => handleUpdateAssertion(assertion.id || assertion.type, 'expected', e.target.value)}
                        className="w-20 app-input py-1 px-2.5 text-xs font-bold text-center"
                      />
                    </div>
                  )}

                  {assertion.type === 'max_response_time' && (
                    <div className="flex items-center gap-2 flex-1 text-sm">
                      <span className="text-slate-500">Assert Response Time ≤</span>
                      <input
                        type="number"
                        placeholder="500"
                        value={assertion.expected}
                        onChange={(e) => handleUpdateAssertion(assertion.id || assertion.type, 'expected', e.target.value)}
                        className="w-24 app-input py-1 px-2.5 text-xs font-bold text-center"
                      />
                      <span className="text-slate-400">ms</span>
                    </div>
                  )}

                  {assertion.type === 'json_contains' && (
                    <div className="flex items-center gap-2 flex-1 text-sm flex-wrap">
                      <span className="text-slate-500">Key Path</span>
                      <input
                        type="text"
                        placeholder="data.user.id"
                        value={assertion.target}
                        onChange={(e) => handleUpdateAssertion(assertion.id || assertion.type, 'target', e.target.value)}
                        className="flex-1 min-w-[120px] app-input py-1 px-2.5 text-xs font-mono"
                      />
                      <span className="text-slate-500">equals</span>
                      <input
                        type="text"
                        placeholder="expected value"
                        value={assertion.expected}
                        onChange={(e) => handleUpdateAssertion(assertion.id || assertion.type, 'expected', e.target.value)}
                        className="flex-1 min-w-[120px] app-input py-1 px-2.5 text-xs font-mono"
                      />
                    </div>
                  )}

                  {/* Remove Button */}
                  <button
                    onClick={() => handleRemoveAssertion(index)}
                    className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-slate-200/50 dark:hover:bg-darkbg-100 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}

              {assertions.length === 0 && (
                <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    No custom validation assertions configured. Add one from above!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
