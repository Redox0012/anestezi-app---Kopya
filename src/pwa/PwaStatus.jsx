import { useEffect, useRef, useState } from 'react'

export default function PwaStatus() {
  const [online, setOnline] = useState(navigator.onLine)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [waiting, setWaiting] = useState(null)
  const reloadRequested = useRef(false)
  const supported = import.meta.env.PROD && location.protocol !== 'file:' && window.isSecureContext && 'serviceWorker' in navigator

  useEffect(() => {
    if (!supported) return undefined
    let disposed = false
    let registration
    const cleanups = []
    const onOnline = () => { setOnline(true); registration?.update().catch(() => {}) }
    const onOffline = () => setOnline(false)
    const onPrompt = (event) => { event.preventDefault(); setInstallPrompt(event) }
    const onInstalled = () => setInstallPrompt(null)
    const onController = () => {
      if (reloadRequested.current) window.location.reload()
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    navigator.serviceWorker.addEventListener('controllerchange', onController)
    const workerUrl = new URL('./sw.js', document.baseURI)
    navigator.serviceWorker.register(workerUrl, { scope: new URL('./', document.baseURI).pathname })
      .then((reg) => {
        if (disposed) return
        registration = reg
        if (reg.waiting) setWaiting(reg.waiting)
        const watch = (worker) => {
          if (!worker) return
          const changed = () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) setWaiting(reg.waiting || worker)
            if (worker.state === 'redundant' && !reg.active) setFailed(true)
          }
          worker.addEventListener('statechange', changed)
          cleanups.push(() => worker.removeEventListener('statechange', changed))
        }
        watch(reg.installing)
        const onUpdate = () => watch(reg.installing)
        reg.addEventListener('updatefound', onUpdate)
        cleanups.push(() => reg.removeEventListener('updatefound', onUpdate))
        navigator.serviceWorker.ready.then(() => { if (!disposed) setReady(true) })
      })
      .catch(() => { if (!disposed) setFailed(true) })
    return () => {
      disposed = true
      cleanups.forEach((cleanup) => cleanup())
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      navigator.serviceWorker.removeEventListener('controllerchange', onController)
    }
  }, [supported])

  if (!supported) return null
  const install = async () => {
    if (!installPrompt) return
    try { await installPrompt.prompt() } catch { /* Tarayıcı menüsünden de yüklenebilir. */ } finally { setInstallPrompt(null) }
  }
  const update = () => {
    if (!waiting) return
    reloadRequested.current = true
    waiting.postMessage('ACTIVATE_UPDATE')
  }
  return (
    <aside className={`pwa-status ${waiting ? 'pwa-status--update' : ''}`} aria-label="Tablet uygulaması durumu">
      <span role="status">
        {waiting ? 'Güncelleme hazır. Devam eden vakayı bitirdikten sonra yükle.'
          : failed ? 'Çevrimdışı hazırlık tamamlanamadı. İnternet varken yeniden aç.'
            : !online ? 'Çevrimdışı çalışıyor'
              : ready ? 'Çevrimdışı kullanım hazır' : 'Çevrimdışı kullanım hazırlanıyor…'}
      </span>
      {installPrompt && <button type="button" onClick={install}>Tablete yükle</button>}
      {waiting && <button type="button" onClick={update}>Güncelle ve yeniden aç</button>}
    </aside>
  )
}
