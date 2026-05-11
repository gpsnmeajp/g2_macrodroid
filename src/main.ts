// main.ts — G2 MacroDroid HTTP Poller
// Polls a MacroDroid HTTP server, parses JSON, and displays the result on the G2 glasses.

import { waitForEvenAppBridge, TextContainerProperty, CreateStartUpPageContainer, RebuildPageContainer, TextContainerUpgrade, OsEventTypeList } from '@evenrealities/even_hub_sdk'

// ---------------------------------------------------------------------------
// Console log interception
// ---------------------------------------------------------------------------
const _origLog = console.log.bind(console)
const _origWarn = console.warn.bind(console)
const _origError = console.error.bind(console)

function appendLog(level: 'log' | 'warn' | 'error', args: unknown[]) {
  const el = document.querySelector<HTMLDivElement>('#console-output')
  if (!el) return
  const line = document.createElement('div')
  const color = level === 'error' ? '#f66' : level === 'warn' ? '#fa0' : '#cfc'
  line.style.cssText = `color:${color};font-size:12px;border-bottom:1px solid #333;padding:2px 0;word-break:break-all;`
  line.textContent = `[${level}] ${args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')}`
  el.appendChild(line)
  el.scrollTop = el.scrollHeight
}

console.log = (...args) => {
  _origLog(...args)
  if (args.length > 0 && typeof args[0] === 'string' && (args[0].startsWith('[EvenAppBridge]') || args[0].startsWith('[Simulator]'))) return
  appendLog('log', args)
}
console.warn = (...args) => { _origWarn(...args); appendLog('warn', args) }
console.error = (...args) => { _origError(...args); appendLog('error', args) }

// ---------------------------------------------------------------------------
// Bridge init
// ---------------------------------------------------------------------------
const bridge = await waitForEvenAppBridge()

const STORAGE_KEY_PORT     = 'g2_pollPort'
const STORAGE_KEY_PATH     = 'g2_pollPath'
const STORAGE_KEY_INTERVAL = 'g2_pollInterval'

// Restore settings from SDK storage
let pollPort     = parseInt(await bridge.getLocalStorage(STORAGE_KEY_PORT), 10)
let pollPath     = await bridge.getLocalStorage(STORAGE_KEY_PATH)
let pollInterval = parseInt(await bridge.getLocalStorage(STORAGE_KEY_INTERVAL), 10)

if (!pollPort || isNaN(pollPort))                         pollPort = 8080
if (!pollPath || pollPath.length < 1)                     pollPath = 'g2/'
if (!pollInterval || isNaN(pollInterval) || pollInterval < 100) pollInterval = 1000

// ---------------------------------------------------------------------------
// G2 display setup
// ---------------------------------------------------------------------------
const mainText = new TextContainerProperty({
  xPosition: 0,
  yPosition: 0,
  width: 576,
  height: 288,
  borderWidth: 0,
  borderColor: 2,
  paddingLength: 4,
  containerID: 1,
  containerName: 'main',
  content: 'Polling...',
  isEventCapture: 1,
})

const result = await bridge.createStartUpPageContainer(new CreateStartUpPageContainer({
  containerTotalNum: 1,
  textObject: [mainText],
}))
console.log('Page created:', result === 0 ? 'success' : 'failed')

if (result !== 0) {
  console.log('createStartUpPageContainer failed, falling back to rebuildPageContainer')
  const rebuilt = await bridge.rebuildPageContainer(new RebuildPageContainer({
    containerTotalNum: 1,
    textObject: [mainText],
  }))
  console.log('Page rebuilt:', rebuilt ? 'success' : 'failed')
}

// Notify UI of restored settings
window.dispatchEvent(new CustomEvent('settings-restored', {
  detail: { port: pollPort, path: pollPath, intervalMs: pollInterval }
}))

// ---------------------------------------------------------------------------
// Gesture trigger paths
// ---------------------------------------------------------------------------
const STORAGE_KEY_TAP_PATH  = 'g2_tapPath'
const STORAGE_KEY_UP_PATH   = 'g2_upPath'
const STORAGE_KEY_DOWN_PATH = 'g2_downPath'

let tapPath  = await bridge.getLocalStorage(STORAGE_KEY_TAP_PATH)
if (!tapPath || tapPath.length < 1) tapPath = 'g2/tap/'
let upPath   = await bridge.getLocalStorage(STORAGE_KEY_UP_PATH)
if (!upPath || upPath.length < 1) upPath = 'g2/up/'
let downPath = await bridge.getLocalStorage(STORAGE_KEY_DOWN_PATH)
if (!downPath || downPath.length < 1) downPath = 'g2/down/'

window.dispatchEvent(new CustomEvent('gesture-settings-restored', {
  detail: { tapPath, upPath, downPath }
}))

// ---------------------------------------------------------------------------
// HTTP polling
// ---------------------------------------------------------------------------
let pollTimer: ReturnType<typeof setInterval> | null = null

async function poll(): Promise<void> {
  const url = `http://127.0.0.1:${pollPort}/${pollPath}`
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const json: unknown = await response.json()
    const text = typeof json === 'string' ? json : JSON.stringify(json)
    const displayText = text.slice(0, 2000)
    await bridge.textContainerUpgrade(new TextContainerUpgrade({
      containerID: 1,
      content: displayText || ' ',
    }))
    window.dispatchEvent(new CustomEvent('poll-success', { detail: { text: displayText, url } }))
  } catch (e) {
    const errMsg = String(e)
    console.error('[Poll]', errMsg)
    window.dispatchEvent(new CustomEvent('poll-error', { detail: { error: errMsg, url } }))
  }
}

function startPolling(): void {
  if (pollTimer) clearInterval(pollTimer)
  poll()
  pollTimer = setInterval(poll, pollInterval)
  console.log(`[Poll] Started: http://127.0.0.1:${pollPort}/${pollPath} every ${pollInterval}ms`)
}

// ---------------------------------------------------------------------------
// Expose settings control to index.html
// ---------------------------------------------------------------------------
const _w = window as unknown as Record<string, unknown>

_w.saveSettings = async (port: number, path: string, intervalMs: number) => {
  pollPort     = port
  pollPath     = path
  pollInterval = intervalMs > 0 ? intervalMs : 1000
  await bridge.setLocalStorage(STORAGE_KEY_PORT,     String(pollPort))
  await bridge.setLocalStorage(STORAGE_KEY_PATH,     pollPath)
  await bridge.setLocalStorage(STORAGE_KEY_INTERVAL, String(pollInterval))
  startPolling()
  window.dispatchEvent(new CustomEvent('settings-saved', {
    detail: { port: pollPort, path: pollPath, intervalMs: pollInterval }
  }))
}

// ---------------------------------------------------------------------------
// Gesture trigger
// ---------------------------------------------------------------------------
async function triggerGesture(gesture: string, path: string): Promise<void> {
  if (!path) return
  const url = `http://127.0.0.1:${pollPort}/${path}`
  console.log(`[Gesture:${gesture}] → ${url}`)
  try {
    const response = await fetch(url)
    console.log(`[Gesture:${gesture}] ✓ ${response.status} ${url}`)
    window.dispatchEvent(new CustomEvent('gesture-triggered', {
      detail: { gesture, url, ok: response.ok, status: response.status }
    }))
  } catch (e) {
    console.error(`[Gesture:${gesture}]`, String(e))
    window.dispatchEvent(new CustomEvent('gesture-triggered', {
      detail: { gesture, url, ok: false, error: String(e) }
    }))
  }
}

bridge.onEvenHubEvent((event) => {
  const et = event.textEvent?.eventType ?? event.listEvent?.eventType ?? event.sysEvent?.eventType
  switch (et) {
    case undefined:                           void triggerGesture('tap',         tapPath);  break
    case OsEventTypeList.SCROLL_TOP_EVENT:    void triggerGesture('scroll-up',   upPath);   break
    case OsEventTypeList.SCROLL_BOTTOM_EVENT: void triggerGesture('scroll-down', downPath); break
  }
})

_w.saveGestureSettings = async (tap: string, up: string, down: string) => {
  tapPath  = tap
  upPath   = up
  downPath = down
  await bridge.setLocalStorage(STORAGE_KEY_TAP_PATH,  tapPath)
  await bridge.setLocalStorage(STORAGE_KEY_UP_PATH,   upPath)
  await bridge.setLocalStorage(STORAGE_KEY_DOWN_PATH, downPath)
  window.dispatchEvent(new CustomEvent('gesture-settings-saved', {
    detail: { tapPath, upPath, downPath }
  }))
}

startPolling()

