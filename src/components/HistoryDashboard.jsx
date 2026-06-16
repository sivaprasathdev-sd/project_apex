import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'

export default function HistoryDashboard({ testRuns, onClose }) {
  if (!testRuns || testRuns.length === 0) {
    return (
      <div className="bg-white dark:bg-darkbg-100 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
        <svg className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
        </svg>
        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">No Historical Runs Found</h4>
        <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm">
          Run your first test suite execution! Once finished, we will visualize response speed trends and success percentages.
        </p>
      </div>
    )
  }

  // Prepare chart data - reverse so oldest is first
  const chartData = [...testRuns].reverse().map((run, index) => ({
    name: `Run #${testRuns.length - index}`,
    latency: run.duration_ms || 0,
    successRate: parseFloat(run.success_rate || 0),
    date: new Date(run.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }))

  return (
    <div className="bg-white dark:bg-darkbg-100 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Analytics & Execution History
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Response trends and verification success rates</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-100 dark:hover:bg-darkbg-50 text-slate-500 dark:text-slate-400 rounded-lg text-xs font-semibold border border-slate-200/50 dark:border-slate-800/50 px-2.5 py-1"
          >
            Hide Dashboard
          </button>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latency Line Chart */}
        <div className="bg-slate-50/50 dark:bg-darkbg-200/20 border border-slate-100 dark:border-slate-800/60 p-4 rounded-xl">
          <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">
            Response Time Trend (ms)
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:hidden" />
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" className="hidden dark:block" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis unit="ms" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px'
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="#f97316"
                  strokeWidth={2}
                  activeDot={{ r: 6 }}
                  dot={{ stroke: '#f97316', strokeWidth: 2, r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Success Rate Area Chart */}
        <div className="bg-slate-50/50 dark:bg-darkbg-200/20 border border-slate-100 dark:border-slate-800/60 p-4 rounded-xl">
          <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">
            Success Rate (%)
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:hidden" />
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" className="hidden dark:block" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="successRate"
                  stroke="#22c55e"
                  fillOpacity={1}
                  fill="url(#colorSuccess)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Historical List table */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 dark:bg-darkbg-200 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold">
              <th className="p-3">Execution Time</th>
              <th className="p-3">Triggered By</th>
              <th className="p-3">Total Duration</th>
              <th className="p-3">Success Rate</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-600 dark:text-slate-300">
            {testRuns.map(run => (
              <tr key={run.id} className="hover:bg-slate-50/50 dark:hover:bg-darkbg-200/20">
                <td className="p-3">{new Date(run.started_at).toLocaleString()}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    run.triggered_by === 'github_actions'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400'
                      : 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                  }`}>
                    {run.triggered_by}
                  </span>
                </td>
                <td className="p-3 font-mono">{run.duration_ms} ms</td>
                <td className="p-3 font-mono font-bold">{parseFloat(run.success_rate || 0).toFixed(0)}%</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    run.status === 'passed'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                      : run.status === 'failed'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                  }`}>
                    {run.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
