import { Fragment, useMemo, useRef, useState } from 'react'
import './Dashboard.css'

// This fixture is a 12-minute observation window ending at the 02:52 snapshot.
const WINDOW_START = '02:40'
const SNAPSHOT_TIME = '02:52:00'
const GPU = 'GPU temperature'
const CATEGORIES = [GPU, 'Fan speed', 'Workload slowdown', 'Network port errors', 'Cooling flow']
const COLUMNS = [
  ['time', 'Time'], ['device', 'Device'], ['location', 'Location'],
  ['type', 'Alert type'], ['observation', 'Observation'],
  ['severity', 'Severity'], ['origin', 'Record origin'],
]

function asMinute(time) {
  const [hours, minutes] = time.split(':')
  return Number(hours) * 60 + Number(minutes)
}

function formatMinute(minute) {
  return [Math.floor(minute / 60), minute % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

function summarize(alerts) {
  const start = asMinute(WINDOW_START)
  const finish = asMinute(SNAPSHOT_TIME)
  const buckets = Array.from({ length: finish - start }, (_, index) => ({
    time: formatMinute(start + index),
    count: 0,
  }))
  const counts = new Map()
  const racks = new Set()
  for (const alert of alerts) {
    counts.set(alert.type, (counts.get(alert.type) ?? 0) + 1)
    if (alert.type === GPU) {
      const bucket = buckets[asMinute(alert.time) - start]
      if (bucket) bucket.count += 1
      racks.add(alert.location)
    }
  }
  const locations = [...racks].sort()
  return { counts, buckets, locations }
}

function Icon({ name }) {
  return <img className="cc-icon" src={`${import.meta.env.BASE_URL}assets/dashboard/${name}.svg`} alt="" />
}

function Sidebar({ count, resetFilters }) {
  return (
    <aside id="facility-navigation" className="cc-rail">
      <div className="cc-identity">
        <div className="cc-brand"><span className="cc-logo"><Icon name="layers" /></span>Corvane</div>
        <div className="cc-product">Command Center</div>
      </div>
      <div className="cc-context">
        <span className="cc-kicker">Facility</span>
        <strong>Hall 01</strong>
      </div>
      <nav className="cc-nav" aria-label="Hall 01">
        <button type="button" className="cc-nav-item" disabled title="Hall overview is outside this prototype">
          <Icon name="overview" />Overview
        </button>
        <button type="button" className="cc-nav-item cc-active-nav" aria-current="page" onClick={resetFilters}>
          <Icon name="activity" />Alerts<span className="cc-alert-count">{count}</span>
        </button>
      </nav>
      <footer className="cc-shift">
        <span className="cc-kicker">On shift</span>
        <div className="cc-operator"><span className="cc-avatar">A</span>Ana · Night shift</div>
      </footer>
    </aside>
  )
}

function TypeSummary({ counts, total, filter, onFilter, onOpenEvidence }) {
  return (
    <section className="cc-card cc-types" aria-labelledby="type-summary-title">
      <div className="cc-type-head">
        <h2 id="type-summary-title">Alert types</h2>
        <span>Count</span><span>Share of total</span><span aria-hidden="true" />
      </div>
      <div className="cc-category-list">
        {CATEGORIES.map(type => {
          const count = counts.get(type) ?? 0
          const share = total ? (100 * count / total).toFixed(1) : '0.0'
          return (
            <Fragment key={type}>
              <button type="button" className="cc-category" aria-controls="alert-table"
                aria-label={`Filter alert feed by ${type}, ${count} records`}
                aria-pressed={filter === type} onClick={() => onFilter(type)}>
                <span className="cc-category-name">{type}</span>
                <span className="cc-category-count">{count}</span>
                <span className="cc-category-share">{share}%</span>
                <Icon name="chevron" />
              </button>
              {type === GPU && (
                <div className="cc-evidence-wrap">
                  <button className="cc-evidence" type="button" onClick={onOpenEvidence} aria-haspopup="dialog">
                    <strong>AI hypothesis</strong>
                    <span className="cc-evidence-description">Cooling loss may explain these warnings.</span>
                    <span className="cc-evidence-action">View evidence →</span>
                  </button>
                </div>
              )}
            </Fragment>
          )
        })}
      </div>
    </section>
  )
}

function VolumeChart({ buckets, locations }) {
  const peak = Math.max(0, ...buckets.map(bucket => bucket.count))
  const scope = locations.length > 1 ? `${locations[0]}–${locations.at(-1)}` : locations[0]
  return (
    <section className="cc-card cc-volume" aria-labelledby="volume-chart-title">
      <header>
        <h2 id="volume-chart-title">GPU warning volume</h2>
        <p>Temperature warnings per minute{scope && `  ·  ${scope}`}</p>
      </header>
      <div className="cc-chart" role="img" aria-label={`GPU warnings per minute: ${buckets.map(b => `${b.time}, ${b.count}`).join('; ')}.`}>
        <div className="cc-bars" aria-hidden="true">
          {buckets.map(({ count, time }) => (
            <div className="cc-bar-column" key={time}>
              <span>{count}</span>
              {count > 0 && <div className={count === peak ? 'cc-bar cc-bar-peak' : 'cc-bar'}
                style={{ height: `${(count / peak) * 107}px` }} />}
            </div>
          ))}
        </div>
        <div className="cc-ticks" aria-hidden="true">
          {buckets.map(({ time }) => <span key={time}>{time}</span>)}
        </div>
      </div>
      <div className="cc-peak"><span>Peak volume</span><strong>{peak} warnings/min</strong></div>
    </section>
  )
}

function AlertFeed({ rows, filter, clearFilter, newest, toggleSort, scrollRef }) {
  return (
    <section className="cc-card cc-feed" aria-labelledby="feed-title">
      <header className="cc-feed-head">
        <h2 id="feed-title">Alert feed</h2>
        <span className="cc-record-count" aria-live="polite">{rows.length} {rows.length === 1 ? 'record' : 'records'}</span>
        {filter && <button type="button" className="cc-clear" onClick={clearFilter} aria-label={`Clear ${filter} filter`}>{filter} ×</button>}
        <button type="button" className="cc-sort" onClick={toggleSort} title="Reverse chronological order">
          <Icon name="sort" />{newest ? 'Newest first' : 'Oldest first'}
        </button>
      </header>
      <div className="cc-table-scroll" tabIndex={0} role="region" aria-label="Scrollable alert records" ref={scrollRef}>
        <table id="alert-table" className="cc-table" aria-label="Alert feed">
          <thead><tr>{COLUMNS.map(([key, label]) =>
            <th scope="col" key={key} className={`cc-cell-${key}`} aria-sort={key === 'time' ? (newest ? 'descending' : 'ascending') : undefined}>{label}</th>
          )}</tr></thead>
          <tbody>
            {rows.map(row => <tr key={row.id}>{COLUMNS.map(([key]) =>
              <td key={key} className={`cc-cell-${key}`}>{row[key]}</td>
            )}</tr>)}
          </tbody>
        </table>
        {rows.length === 0 && <p className="cc-empty">No alerts in this view.</p>}
      </div>
    </section>
  )
}

export default function Dashboard({ alerts, investigation, onOpenEvidence }) {
  const [filter, setFilter] = useState(null)
  const [newest, setNewest] = useState(true)
  const [railVisible, setRailVisible] = useState(true)
  const scrollRef = useRef(null)
  const { counts, buckets, locations } = useMemo(() => summarize(alerts), [alerts])
  const rows = useMemo(() => {
    const filtered = filter ? alerts.filter(row => row.type === filter) : alerts
    return newest ? filtered : [...filtered].reverse()
  }, [alerts, filter, newest])

  function selectType(type) {
    setFilter(previous => previous === type ? null : type)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }
  function resetFilters() {
    setFilter(null)
    setNewest(true)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }
  function toggleSort() {
    setNewest(previous => !previous)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }

  return (
    <div className={railVisible ? 'cc-dashboard' : 'cc-dashboard cc-rail-hidden'}>
      <Sidebar count={alerts.length} resetFilters={resetFilters} />
      <div className="cc-workspace">
        <header className="cc-topbar">
          <div className="cc-breadcrumb">
            <button type="button" className="cc-toggle" aria-label={railVisible ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-expanded={railVisible} aria-controls="facility-navigation" onClick={() => setRailVisible(previous => !previous)}>
              <Icon name="panel" />
            </button>
            <span className="cc-vertical-rule" /><span>Hall 01</span>
            <Icon name="chevron" /><strong>Alert overview</strong>
          </div>
          <div className="cc-snapshot"><Icon name="clock" /><span>Snapshot</span><strong>{SNAPSHOT_TIME}</strong></div>
        </header>
        <main className="cc-content">
          <header className="cc-heading">
            <div><h1>Alert overview</h1><p>{alerts.length} new alerts · {WINDOW_START}–{SNAPSHOT_TIME.slice(0, 5)}</p></div>
            {investigation && <button type="button" className="cc-owner" onClick={onOpenEvidence}>P3 investigation · Ana</button>}
          </header>
          <div className="cc-summary">
            <TypeSummary counts={counts} total={alerts.length} filter={filter} onFilter={selectType} onOpenEvidence={onOpenEvidence} />
            <VolumeChart buckets={buckets} locations={locations} />
          </div>
          <AlertFeed rows={rows} filter={filter} clearFilter={() => selectType(filter)} newest={newest} toggleSort={toggleSort} scrollRef={scrollRef} />
        </main>
      </div>
    </div>
  )
}
