// Add verified, approved YouTube videos here. Use the 11-character video ID,
// an English and Chinese title, and the actual series/body shape in each title.
// Models entries are instrument sound demos; About entries are maker/workshop films.
// Example shape: { youtubeId: '', titleEn: 'Traditional Series · OM', titleCh: '传统系列 · OM' }
export const videos = {
  models: [],
  about: [],
}

function bilingualText(parent, en, ch, doc) {
  const english = doc.createElement('span')
  english.dataset.lang = 'en'
  english.textContent = en
  const chinese = doc.createElement('span')
  chinese.dataset.lang = 'ch'
  chinese.lang = 'zh-Hans'
  chinese.textContent = ch || en
  parent.append(english, chinese)
}

export function mountVideoGalleries(doc, library = videos) {
  for (const section of doc.querySelectorAll('[data-video-section]')) {
    const key = section.dataset.videoSection
    const grid = section.querySelector('[data-video-grid]')
    const entries = (library[key] || []).filter(v =>
      /^[A-Za-z0-9_-]{11}$/.test(v.youtubeId || '') && v.titleEn?.trim()
    )
    if (!grid) continue
    grid.replaceChildren()
    for (const video of entries) {
      const card = doc.createElement('article')
      card.className = 'video-card'
      const frame = doc.createElement('iframe')
      frame.src = 'https://www.youtube-nocookie.com/embed/' + video.youtubeId
      frame.title = video.titleEn
      frame.loading = 'lazy'
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen'
      frame.allowFullscreen = true
      frame.referrerPolicy = 'strict-origin-when-cross-origin'
      const heading = doc.createElement('h3')
      bilingualText(heading, video.titleEn, video.titleCh, doc)
      const link = doc.createElement('a')
      link.className = 'video-link'
      link.href = 'https://www.youtube.com/watch?v=' + video.youtubeId
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      bilingualText(link, 'Watch on YouTube', '在 YouTube 观看', doc)
      card.append(frame, heading, link)
      grid.append(card)
    }
    section.hidden = entries.length === 0
    for (const jump of doc.querySelectorAll('[data-video-jump]')) {
      if (jump.dataset.videoJump === key) jump.hidden = section.hidden
    }
  }
}

if (typeof document !== 'undefined') mountVideoGalleries(document)
