import React, { useState } from 'react'

export default function CollectionManager({
  collections,
  activeCollection,
  setActiveCollection,
  onCreateCollection,
  onDeleteCollection,
  requests,
  activeRequest,
  setActiveRequest,
  onCreateRequest,
  onDeleteRequest,
  onReorderRequests,
  onExecuteSuite,
  isExecuting
}) {
  const [newCollName, setNewCollName] = useState('')
  const [showAddColl, setShowAddColl] = useState(false)
  const [newReqName, setNewReqName] = useState('')
  const [showAddReq, setShowAddReq] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)

  const handleCreateCollection = (e) => {
    e.preventDefault()
    if (!newCollName.trim()) return
    onCreateCollection(newCollName)
    setNewCollName('')
    setShowAddColl(false)
  }

  const handleCreateRequest = (e) => {
    e.preventDefault()
    if (!newReqName.trim()) return
    onCreateRequest(newReqName)
    setNewReqName('')
    setShowAddReq(false)
  }

  // --- Drag and Drop Handlers for Request Sorting ---
  const handleDragStart = (index) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e, index) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return
    const updated = [...requests]
    const [draggedItem] = updated.splice(draggedIndex, 1)
    updated.splice(index, 0, draggedItem)
    setDraggedIndex(index)
    onReorderRequests(updated)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  // Move request up/down using controls
  const moveRequest = (index, direction) => {
    const newIndex = index + direction
    if (newIndex < 0 || newIndex >= requests.length) return
    const updated = [...requests]
    const temp = updated[index]
    updated[index] = updated[newIndex]
    updated[newIndex] = temp
    onReorderRequests(updated)
  }

  return (
    <div className="w-80 flex flex-col h-full bg-white dark:bg-darkbg-100 border-r border-slate-200 dark:border-slate-800">
      {/* Collections Section */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Collections
          </h3>
          <button
            onClick={() => setShowAddColl(!showAddColl)}
            className="p-1 hover:bg-slate-100 dark:hover:bg-darkbg-50 text-slate-500 dark:text-slate-400 rounded-md transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={showAddColl ? "M20 12H4" : "M12 4v16m8-8H4"} />
            </svg>
          </button>
        </div>

        {showAddColl && (
          <form onSubmit={handleCreateCollection} className="flex gap-2 mt-2">
            <input
              type="text"
              placeholder="Collection name..."
              value={newCollName}
              onChange={(e) => setNewCollName(e.target.value)}
              className="app-input flex-1 py-1 px-3 text-xs"
              autoFocus
            />
            <button type="submit" className="app-btn-primary py-1 px-3 text-xs font-semibold">
              Add
            </button>
          </form>
        )}

        <div className="flex flex-col gap-1 max-h-40 overflow-y-auto mt-2">
          {collections.map(coll => {
            const isActive = activeCollection?.id === coll.id
            return (
              <div
                key={coll.id}
                onClick={() => setActiveCollection(coll)}
                className={`group flex items-center justify-between p-2 rounded-xl cursor-pointer text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/10'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-darkbg-50'
                }`}
              >
                <span className="truncate pr-2">{coll.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    if (confirm('Delete this collection and all its requests?')) {
                      onDeleteCollection(coll.id)
                    }
                  }}
                  className={`opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-xs transition-opacity ${
                    isActive ? 'text-white' : 'text-slate-400 hover:text-red-500'
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            )
          })}
          {collections.length === 0 && (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-2">No collections created.</p>
          )}
        </div>
      </div>

      {/* Requests list inside Active Collection */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center flex-shrink-0">
          <div>
            <h3 className="font-semibold text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Requests & Order
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">Drag items to rearrange sequence</p>
          </div>
          {activeCollection && (
            <button
              onClick={() => setShowAddReq(!showAddReq)}
              className="p-1 hover:bg-slate-100 dark:hover:bg-darkbg-50 text-slate-500 dark:text-slate-400 rounded-md transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={showAddReq ? "M20 12H4" : "M12 4v16m8-8H4"} />
              </svg>
            </button>
          )}
        </div>

        {activeCollection && showAddReq && (
          <form onSubmit={handleCreateRequest} className="flex gap-2 p-4 border-b border-slate-100 dark:border-slate-800/40">
            <input
              type="text"
              placeholder="Request name..."
              value={newReqName}
              onChange={(e) => setNewReqName(e.target.value)}
              className="app-input flex-1 py-1 px-3 text-xs"
              autoFocus
            />
            <button type="submit" className="app-btn-primary py-1 px-3 text-xs font-semibold">
              Add
            </button>
          </form>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {activeCollection ? (
            requests.map((req, index) => {
              const isActive = activeRequest?.id === req.id
              const methodColors = {
                GET: 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400',
                POST: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400',
                PUT: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
                DELETE: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400',
              }

              return (
                <div
                  key={req.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  onClick={() => setActiveRequest(req)}
                  className={`group flex items-center justify-between p-3 rounded-xl border cursor-grab active:cursor-grabbing transition-all ${
                    isActive
                      ? 'border-brand-500/80 bg-brand-50/50 dark:bg-brand-950/15'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-darkbg-200/20 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Drag handle icon */}
                    <div className="text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400 mr-1 cursor-grab">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M7 2a2 2 0 11.001 3.999A2 2 0 017 2zm0 6a2 2 0 11.001 3.999A2 2 0 017 8zm0 6a2 2 0 11.001 3.999A2 2 0 017 14zm6-12a2 2 0 11.001 3.999A2 2 0 0113 2zm0 6a2 2 0 11.001 3.999A2 2 0 0113 8zm0 6a2 2 0 11.001 3.999A2 2 0 0113 14z" />
                      </svg>
                    </div>

                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${methodColors[req.method] || 'bg-slate-100 text-slate-700'}`}>
                      {req.method}
                    </span>

                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {req.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {/* Move Up/Down keyboard buttons */}
                    <button
                      disabled={index === 0}
                      onClick={(e) => { e.stopPropagation(); moveRequest(index, -1) }}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-darkbg-100 text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" /></svg>
                    </button>
                    <button
                      disabled={index === requests.length - 1}
                      onClick={(e) => { e.stopPropagation(); moveRequest(index, 1) }}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-darkbg-100 text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (confirm('Delete this request?')) {
                          onDeleteRequest(req.id)
                        }
                      }}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-darkbg-100 text-slate-400 hover:text-red-500"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              )
            })
          ) : (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6">Select a collection first.</p>
          )}

          {activeCollection && requests.length === 0 && (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6">No requests. Create one to get started!</p>
          )}
        </div>
      </div>

      {/* Execute Suite Button Footer */}
      {activeCollection && requests.length > 0 && (
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-darkbg-200/10">
          <button
            onClick={onExecuteSuite}
            disabled={isExecuting}
            className="w-full app-btn-primary py-3 glow-orange font-bold text-sm tracking-wide"
          >
            {isExecuting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Running Suite...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                <span>Execute Test Suite</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
