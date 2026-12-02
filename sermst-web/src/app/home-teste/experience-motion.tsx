'use client'

import { useEffect } from 'react'

/** Progressive enhancement: the server always sends visible, usable content. */
export function ExperienceMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-home-teste="true"]')
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!root || preference.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return

    const tokens = getComputedStyle(root)
    const easing = tokens.getPropertyValue('--motion-ease-out').trim() || 'cubic-bezier(0.23, 1, 0.32, 1)'
    const copyDuration = Number.parseFloat(tokens.getPropertyValue('--motion-reveal')) || 680
    const imageDuration = Number.parseFloat(tokens.getPropertyValue('--motion-image')) || 760
    const animations = new Map<HTMLElement, Animation>()

    // Batch layout reads before preparing any animation. Restored scroll positions
    // and content already in view remain visible immediately.
    const candidates = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
      .filter(element => element.getBoundingClientRect().top >= window.innerHeight)

    const finish = (element: HTMLElement) => {
      const animation = animations.get(element)
      if (!animation) return
      animation.onfinish = null
      animation.cancel()
      animations.delete(element)
      observer.unobserve(element)
    }

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const element = entry.target as HTMLElement
        const animation = animations.get(element)
        observer.unobserve(element)
        animation?.play()
      }
    }, { rootMargin: '0px 0px 64px 0px', threshold: 0 })

    for (const element of candidates) {
      const isImage = element.dataset.reveal === 'image'
      const frames: Keyframe[] = isImage
        ? [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }]
        : [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0)' }]
      const animation = element.animate(frames, {
        duration: isImage ? imageDuration : copyDuration,
        delay: Math.min(140, Math.max(0, Number(element.dataset.revealDelay) || 0)),
        easing,
        fill: 'both',
      })
      animation.pause()
      animation.currentTime = 0
      animation.onfinish = () => finish(element)
      animations.set(element, animation)
      observer.observe(element)
    }

    // Keyboard and anchor navigation never have to wait for decorative motion.
    const revealTarget = (target: Element) => {
      for (const element of animations.keys()) {
        if (element === target || element.contains(target) || target.contains(element)) finish(element)
      }
    }
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element) revealTarget(event.target)
    }
    const onHashChange = () => {
      try {
        const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)))
        if (target) revealTarget(target)
      } catch { /* An invalid URL fragment must not affect page content. */ }
    }
    const stop = () => {
      observer.disconnect()
      for (const element of animations.keys()) finish(element)
    }
    const onPreferenceChange = () => {
      if (preference.matches) stop()
    }

    root.addEventListener('focusin', onFocus)
    window.addEventListener('hashchange', onHashChange)
    preference.addEventListener('change', onPreferenceChange)
    onHashChange()

    return () => {
      stop()
      root.removeEventListener('focusin', onFocus)
      window.removeEventListener('hashchange', onHashChange)
      preference.removeEventListener('change', onPreferenceChange)
    }
  }, [])

  return null
}
