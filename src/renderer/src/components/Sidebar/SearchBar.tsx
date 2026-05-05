import React from 'react'
import { useAppStore } from '../../store/useAppStore'

export default function SearchBar(): JSX.Element {
  const { search, setSearch } = useAppStore()

  return (
    <div className="relative px-3 py-2">
      <svg
        className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-netflix-muted"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search channels..."
        className="w-full pl-9 pr-3 py-2 rounded-lg bg-netflix-card border border-netflix-border text-netflix-text placeholder-netflix-muted focus:outline-none focus:border-netflix-red transition-colors text-sm"
      />
      {search && (
        <button
          onClick={() => setSearch('')}
          className="absolute right-6 top-1/2 -translate-y-1/2 text-netflix-muted hover:text-white transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}
