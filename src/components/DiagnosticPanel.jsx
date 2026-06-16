import React, { useState } from 'react'

export default function DiagnosticPanel({ result }) {
  const [activeTab, setActiveTab] = useState('body') // 'body', 'headers', 'assertions'

  if (!result) {
    return (
      <div className="w-96 flex flex-col h-full bg-white dark:bg-darkbg-100 border-l border-slate-200 dark:border-slate-800 items-center justify-center p-8 text-center">
        <svg className="w-16 h-16 text-slate-300 dark:text-slate-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">No Response Diagnostic</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs">
          Send a request or execute your test suite. The latency breakdown, headers, and custom assertion results will display here.
        </p>
      </div>
    )
  }

  const { status, statusCode, responseTimeMs, assertionResults, responseData, responseHeaders, error } = result

  // Color mappings for HTTP Status Codes
  const getStatusColor = (code) => {
    if (!code) return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
    if (code >= 200 && code < 300) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
    if (code >= 300 && code < 400) return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
    return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
  }

  // Format body output
  let formattedBody = ''
  if (responseData) {
    if (typeof responseData === 'object') {
      formattedBody = JSON.stringify(responseData, null, 2)
    } else {
      formattedBody = String(responseData)
    }
  }

  const allPassed = assertionResults?.every(r => r.passed) ?? true

  return (
    <div className="w-96 flex flex-col h-full bg-white dark:bg-darkbg-100 border-l border-slate-200 dark:border-slate-800">
      {/* diagnostic stats header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3 flex-shrink-0">
        <h3 className="font-semibold text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider">
          Diagnostic Panel
        </h3>

        {error ? (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-950 rounded-xl">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-400 block mb-0.5">Network Error</span>
            <p className="text-[11px] text-rose-600 dark:text-rose-400 font-mono break-all">{error}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 dark:bg-darkbg-200/40 border border-slate-100 dark:border-slate-800/60 rounded-xl">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase font-bold tracking-wider">
                Status
              </span>
              <span className={`inline-block text-xs font-extrabold px-2 py-0.5 mt-1 rounded-md ${getStatusColor(statusCode)}`}>
                {statusCode || 'ERR'}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-darkbg-200/40 border border-slate-100 dark:border-slate-800/60 rounded-xl">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase font-bold tracking-wider">
                Latency
              </span>
              <span className="text-sm font-extrabold text-slate-700 dark:text-slate-200 mt-1 block">
                {responseTimeMs} ms
              </span>
            </div>
          </div>
        )}
      </div>

      {/* diagnostic tabs menu */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
        <button
          onClick={() => setActiveTab('body')}
          className={`flex-1 text-center py-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-[2px] transition-colors ${
            activeTab === 'body'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Response
        </button>
        <button
          onClick={() => setActiveTab('headers')}
          className={`flex-1 text-center py-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-[2px] transition-colors ${
            activeTab === 'headers'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Headers
        </button>
        <button
          onClick={() => setActiveTab('assertions')}
          className={`flex-1 text-center py-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-[2px] transition-colors ${
            activeTab === 'assertions'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Assertions
          {assertionResults?.length > 0 && (
            <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${allPassed ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400'}`}>
              {assertionResults.filter(r => r.passed).length}/{assertionResults.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-y-auto p-4 min-h-0 bg-slate-50/20 dark:bg-darkbg-200/5">
        {/* Body Viewer */}
        {activeTab === 'body' && (
          <div className="h-full flex flex-col">
            {formattedBody ? (
              <pre className="flex-1 font-mono text-[11px] leading-relaxed p-4 bg-slate-900 text-slate-200 dark:bg-black rounded-xl overflow-auto select-text max-h-[500px]">
                <code>{formattedBody}</code>
              </pre>
            ) : (
              <div className="flex-1 flex items-center justify-center py-12">
                <span className="text-xs text-slate-400 dark:text-slate-500">No response payload body.</span>
              </div>
            )}
          </div>
        )}

        {/* Headers Viewer */}
        {activeTab === 'headers' && (
          <div className="space-y-2">
            {responseHeaders && Object.keys(responseHeaders).length > 0 ? (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-darkbg-200 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <th className="p-2.5 font-semibold">Key</th>
                      <th className="p-2.5 font-semibold">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {Object.entries(responseHeaders).map(([key, val]) => (
                      <tr key={key} className="hover:bg-slate-50/55 dark:hover:bg-darkbg-200/25">
                        <td className="p-2.5 font-bold text-slate-700 dark:text-slate-300 break-all">{key}</td>
                        <td className="p-2.5 break-all">{String(val)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <span className="text-xs text-slate-400 dark:text-slate-500">No response headers found.</span>
              </div>
            )}
          </div>
        )}

        {/* Assertions Results */}
        {activeTab === 'assertions' && (
          <div className="space-y-3">
            {assertionResults && assertionResults.length > 0 ? (
              assertionResults.map((res, index) => (
                <div
                  key={index}
                  className={`flex items-start gap-3 p-3.5 border rounded-xl transition-all ${
                    res.passed
                      ? 'border-emerald-100 bg-emerald-50/30 dark:border-emerald-950/50 dark:bg-emerald-950/10'
                      : 'border-rose-100 bg-rose-50/30 dark:border-rose-950/50 dark:bg-rose-950/10'
                  }`}
                >
                  <div className={`mt-0.5 rounded-full p-0.5 ${
                    res.passed
                      ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'
                      : 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400'
                  }`}>
                    {res.passed ? (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider block text-slate-400 dark:text-slate-500">
                      {res.assertion?.type?.replace('_', ' ') || 'Assertion'}
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                      {res.message}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <span className="text-xs text-slate-400 dark:text-slate-500">No assertions validated in this request.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
