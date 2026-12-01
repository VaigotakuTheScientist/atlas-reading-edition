import { routePath } from './site-path'
import * as audioPlayer from './audio-player'

// --- Notebox drilldown ---

let isInDrilldown = false
let savedScrollPosition = 0

function showNotebox(noteboxId: string) {
  const wrapper = document.querySelector(`[data-notebox-id="${noteboxId}"]`)
  if (!wrapper) return

  const contentDiv = wrapper.querySelector('.notebox-content') as HTMLElement
  const title = contentDiv?.getAttribute('data-notebox-title') || ''
  const readingTime = contentDiv?.getAttribute('data-notebox-time') || ''
  const metaText = `Optional · ${readingTime} read`
  const contentHtml = contentDiv?.innerHTML || ''

  isInDrilldown = true

  const mainView = document.getElementById('main-content-view')
  const drilldownView = document.getElementById('notebox-drilldown')
  const drilldownTitle = document.getElementById('notebox-title')
  const drilldownMeta = document.getElementById('notebox-meta')
  const drilldownBody = document.getElementById('notebox-body')
  if (!mainView || !drilldownView || !drilldownTitle || !drilldownMeta || !drilldownBody) return

  savedScrollPosition = window.scrollY
  mainView.classList.add('hidden')
  drilldownView.classList.remove('hidden')
  drilldownTitle.textContent = title
  drilldownMeta.textContent = metaText
  drilldownBody.innerHTML = contentHtml
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function hideNotebox() {
  isInDrilldown = false

  const mainView = document.getElementById('main-content-view')
  const drilldownView = document.getElementById('notebox-drilldown')

  if (mainView && drilldownView) {
    const pos = savedScrollPosition
    drilldownView.classList.add('hidden')
    mainView.classList.remove('hidden')
    requestAnimationFrame(() => { window.scrollTo(0, pos) })
  }
}

// Notebox trigger clicks (event delegation)
document.addEventListener('click', (e) => {
  const trigger = (e.target as HTMLElement).closest('.notebox-trigger')
  if (!trigger) return
  e.preventDefault()
  const wrapper = trigger.closest('.notebox-wrapper')
  const noteboxId = wrapper?.getAttribute('data-notebox-id')
  if (noteboxId) {
    history.pushState({ notebox: noteboxId }, '', `#${noteboxId}`)
    showNotebox(noteboxId)
  }
})

// Back button clicks (event delegation)
document.addEventListener('click', (e) => {
  const back = (e.target as HTMLElement).closest('#notebox-back')
  if (!back) return
  e.preventDefault()
  history.replaceState(null, '', window.location.pathname + window.location.search)
  hideNotebox()
})

// Browser back/forward
window.addEventListener('popstate', () => {
  const hash = window.location.hash.slice(1)
  if (hash && hash.startsWith('notebox-')) {
    showNotebox(hash)
  } else if (isInDrilldown) {
    hideNotebox()
  }
})

// --- Audio Player (delegated to audio-player.ts) ---

audioPlayer.setup()

// --- Reading position tracking ---

function saveReadingPosition() {
  const pageData = document.getElementById('audio-page-data')
  const url = window.location.pathname
  const match = routePath(url).match(/^\/chapters\/[^/]+\/[^/]+\/[^/]+/)
  if (!match) return

  const data: Record<string, string> = { url, timestamp: Date.now().toString() }
  if (pageData) {
    data.sectionTitle = pageData.dataset.sectionTitle || ''
    data.chapterTitle = pageData.dataset.chapterTitle || ''
    data.chapterNumber = pageData.dataset.chapterNumber || ''
    data.sectionNumber = pageData.dataset.sectionNumber || ''
  }
  try { localStorage.setItem('atlas-reading-position', JSON.stringify(data)) } catch {}
}

// --- Per-page init (re-runs on each client-side navigation) ---

let navController: AbortController | null = null

function initReader() {
  // Abort listeners from the previous navigation
  navController?.abort()
  navController = new AbortController()
  const { signal } = navController

  isInDrilldown = false

  saveReadingPosition()

  // Handle section links and direct links to notes.
  const hash = window.location.hash.slice(1)
  if (hash.startsWith('notebox-')) showNotebox(hash)

  const outline = document.getElementById('reader-outline')
  outline?.addEventListener('click', event => {
    if ((event.target as HTMLElement).closest('a[href^="#"]')) outline.hidePopover()
  }, { signal })

  const report = document.getElementById('report-form')
  report?.addEventListener('submit', () => {
    const metadata = {
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      timestamp: new Date().toISOString(),
      fullUrl: window.location.href,
    }
    for (const [name, value] of Object.entries(metadata)) {
      const field = report.querySelector<HTMLInputElement>(`[name="${name}"]`)
      if (field) field.value = value
    }
  }, { signal })

  // Copy markdown buttons
  document.querySelectorAll<HTMLElement>('[data-copy-markdown]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const url = btn.dataset.markdownUrl
      const label = btn.querySelector('[data-copy-label]')
      if (!url || !label) return
      const buttonText = 'Copy section Markdown'
      try {
        label.textContent = 'Loading...'
        const res = await fetch(url)
        if (!res.ok) throw new Error('Markdown could not be downloaded')
        const markdown = await res.text()
        await navigator.clipboard.writeText(markdown)
        label.textContent = 'Copied!'
        setTimeout(() => { label.textContent = buttonText }, 2000)
      } catch {
        label.textContent = 'Failed to copy'
        setTimeout(() => { label.textContent = buttonText }, 2000)
      }
    }, { signal })
  })

  // Audio: sync player with current page
  audioPlayer.onNavigate()
}

initReader()
document.addEventListener('astro:page-load', initReader)
