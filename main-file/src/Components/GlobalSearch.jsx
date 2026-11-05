import React, { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import searchIcon from './Assets/search.png'
import './GlobalSearch.css'

const destinations = [
  ['Reports', '/Reports_Management'],
  ['Alerts', '/Alerts_Management'],
  ['Users', '/User_Management'],
  ['Map locations', '/Map_Monitoring'],
  ['Evacuation centers', '/Evacuation_Centers'],
]

export default function GlobalSearch({ className = 'search-bar', placeholder = 'Search reports, alerts, users, locations...' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(() => searchParams.get('search') || '')
  const [open, setOpen] = useState(false)

  const go = (path) => {
    const value = query.trim()
    if (!value) return
    navigate(`${path}?search=${encodeURIComponent(value)}`)
    setOpen(false)
  }

  return (
    <div className={`global-search ${className}`}>
      <form onSubmit={event => { event.preventDefault(); go('/Reports_Management') }} onBlur={() => window.setTimeout(() => setOpen(false), 100)} role="search">
        <img src={searchIcon} alt="" />
        <input
          type="search"
          value={query}
          placeholder={placeholder}
          aria-label="Search reports, alerts, users, locations, or evacuation centers"
          aria-controls="global-search-options"
          onFocus={() => setOpen(true)}
          onChange={event => { setQuery(event.target.value); setOpen(true) }}
          onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}
        />
        {query && <button className="global-search-clear" type="button" aria-label="Clear search" onClick={() => { setQuery(''); setOpen(false) }}>×</button>}
      </form>
      {open && query.trim() && <div id="global-search-options" className="global-search-options">
        <p>Search “{query.trim()}” in</p>
        {destinations.map(([label, path]) => <button type="button" key={path} onMouseDown={event => event.preventDefault()} onClick={() => go(path)}>{label}<span aria-hidden="true">→</span></button>)}
        <small>Press Enter to search reports</small>
      </div>}
    </div>
  )
}
