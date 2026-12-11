import { useRef, useState } from 'react'
import Dashboard from './Dashboard.jsx'
import EvidenceDrawer from './EvidenceDrawer.jsx'
import alerts from './data/alerts.json'

export default function App() {
  const [open, setOpen] = useState(false)
  const [investigation, setInvestigation] = useState(false)
  const triggerRef = useRef(null)

  function openEvidence(event) {
    triggerRef.current = event?.currentTarget || (event instanceof HTMLElement ? event : document.activeElement)
    setOpen(true)
  }

  return (
    <>
      <Dashboard alerts={alerts} investigation={investigation} onOpenEvidence={openEvidence} />
      <EvidenceDrawer
        open={open}
        onOpenChange={setOpen}
        investigation={investigation}
        onStart={() => setInvestigation(true)}
        alerts={alerts}
        triggerRef={triggerRef}
      />
    </>
  )
}
