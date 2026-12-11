import { useMemo } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import './EvidenceDrawer.css'

const drawerAssets = `${import.meta.env.BASE_URL}assets/drawer/`
const servedRacks = Array.from({ length: 10 }, (_, index) => `R${21 + index}`)

function secondsSinceMidnight(time) {
  const [hours, minutes, seconds] = time.split(':').map(Number)
  return hours * 3600 + minutes * 60 + seconds
}

function temperatureEvent(record, detail) {
  const temperature = record.observation.match(/\d+(?:\.\d+)?\s*°C/)?.[0]
  return {
    record,
    title: temperature
      ? `${record.device} reached ${temperature}`
      : `Temperature warning on ${record.device}`,
    detail,
  }
}

function buildEvidence(alerts) {
  const chronological = [...alerts].sort((a, b) => a.time.localeCompare(b.time))
  const temperatures = chronological.filter(alert => alert.type === 'GPU temperature')
  const onLoop = temperatures.filter(alert => servedRacks.includes(alert.location))
  const supplied = chronological.filter(alert => alert.origin === 'Provided')
  const pump = supplied.find(alert => alert.type === 'Cooling flow' && alert.device === 'P3')
  const first = onLoop[0]
  const nextRack = onLoop.find(alert => alert.location !== first?.location)
  const slowdown = supplied.find(alert =>
    alert.type === 'Workload slowdown' && servedRacks.includes(alert.location)
  )
  const switches = supplied.filter(alert =>
    alert.type === 'Network port errors' && alert.location === 'Unknown'
  )
  const events = []
  if (pump) {
    events.push({ record: pump, title: 'P3 stopped', detail: 'Coolant flow on Loop 3 fell to zero.' })
  }
  if (first) {
    const scope = first.id === temperatures[0].id ? 'in this snapshot' : 'on this loop'
    events.push(temperatureEvent(first, `First GPU temperature warning ${scope}.`))
  }
  if (nextRack) {
    events.push(temperatureEvent(nextRack, `${nextRack.location} was the second rack to report a temperature warning.`))
  }
  if (slowdown) {
    events.push({
      record: slowdown,
      title: `Training slowed on ${slowdown.device}`,
      detail: 'The workload alert attributes the slowdown to heat.',
    })
  }
  events.sort((a, b) => a.record.time.localeCompare(b.record.time))
  const delta = pump && first ? secondsSinceMidnight(first.time) - secondsSinceMidnight(pump.time) : null
  const summary = delta !== null && delta > 0
    ? `P3 stopped ${Math.floor(delta / 60)} min ${delta % 60} s before the first GPU temperature warning on Loop 3. Loss of coolant flow may explain the temperature rise.`
    : 'Review the available pump and temperature records to assess a possible cooling fault.'
  return {
    events,
    summary,
    total: temperatures.length,
    onLoop: onLoop.length,
    switchNames: new Intl.ListFormat('en').format([...new Set(switches.map(alert => alert.device))]),
  }
}

function EvidenceTimeline({ events }) {
  return (
    <section className="ev-timeline">
      <h3>Alert timeline</h3>
      <ol>
        {events.map(({ record, title, detail }, index) => (
          <li key={record.id} title={`${record.origin} · ${record.id} · ${record.observation}`}>
            <time dateTime={record.time}>{record.time}</time>
            <span className="ev-track" aria-hidden="true">
              <img src={`${drawerAssets}${index === 0 ? 'marker-first' : 'marker'}.svg`} alt="" width="10" height="10" />
            </span>
            <div className="ev-event">
              <strong>{title}</strong>
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** A modal analysis panel for the Hall 01 snapshot. The parent owns investigation state. */
export default function EvidenceDrawer({ open, onOpenChange, investigation, onStart, alerts, triggerRef }) {
  const evidence = useMemo(() => buildEvidence(alerts), [alerts])
  const allOnLoop = evidence.total > 0 && evidence.total === evidence.onLoop

  function restoreFocus(event) {
    if (triggerRef.current?.isConnected) {
      event.preventDefault()
      triggerRef.current.focus({ preventScroll: true })
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="ev-overlay" />
        <Dialog.Content className="ev-drawer" onCloseAutoFocus={restoreFocus}>
          <header className="ev-header">
            <Dialog.Title className="ev-title">AI analysis</Dialog.Title>
            <Dialog.Close type="button" className="ev-close" aria-label="Close analysis">
              <img src={`${drawerAssets}close.svg`} alt="" width="16" height="16" />
            </Dialog.Close>
          </header>

          <div className="ev-body">
            <section className="ev-hero">
              <span className={`ev-badge${investigation ? ' ev-badge--active' : ''}`}>
                {investigation ? 'Investigation in progress' : 'Recommended next step'}
              </span>
              <h2>{investigation ? 'Investigating cooling pump P3' : 'Check cooling pump P3 first'}</h2>
              <Dialog.Description>{evidence.summary}</Dialog.Description>
            </section>

            <section className="ev-equipment">
              <h3>Racks served by P3</h3>
              <div className="ev-path">
                <strong>Pump P3</strong><span aria-hidden="true">→</span>
                <strong>Loop 3</strong><span aria-hidden="true">→</span>
                <strong>Racks {servedRacks[0]}–{servedRacks[servedRacks.length - 1]}</strong>
              </div>
              <p>
                {allOnLoop ? `All ${evidence.total}` : `${evidence.onLoop} of ${evidence.total}`} GPU
                temperature warnings came from these {servedRacks.length} racks.
              </p>
            </section>

            <EvidenceTimeline events={evidence.events} />

            {evidence.switchNames && (
              <aside className="ev-network">
                <strong>Review switch alerts separately</strong>
                <p>{evidence.switchNames} reported port errors. Their locations are unknown, so a link to Loop 3 is unconfirmed.</p>
              </aside>
            )}
          </div>

          <footer className="ev-footer">
            <div className={investigation ? 'ev-owner ev-owner--active' : 'ev-owner'} role="status" aria-live="polite" aria-atomic="true">
              <span>{investigation ? 'Investigation started' : 'On shift'}</span>
              <strong>{investigation ? 'Ana is investigating P3.' : 'Ana · Night shift'}</strong>
            </div>
            <button type="button" className={`ev-action${investigation ? ' ev-action--return' : ''}`}
              onClick={investigation ? () => onOpenChange(false) : onStart}>
              {investigation ? 'Return to alerts' : 'Start P3 investigation'}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
