import { useState, useEffect } from 'react'

interface TextScrollerProps {
  texts: string[]
  interval?: number
  className?: string
}

export function TextScroller({ texts, interval = 2000, className = '' }: TextScrollerProps) {
  const [index, setIndex] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (texts.length <= 1) return

    const timer = setInterval(() => {
      setIsAnimating(true)
      setTimeout(() => {
        setIndex(prev => (prev + 1) % texts.length)
        setIsAnimating(false)
      }, 200)
    }, interval)

    return () => clearInterval(timer)
  }, [texts, interval])

  return (
    <span className={`inline-block overflow-hidden ${className}`}>
      <span
        className={`inline-block transition-all duration-200 ${
          isAnimating ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'
        }`}
      >
        {texts[index]}
      </span>
    </span>
  )
}

