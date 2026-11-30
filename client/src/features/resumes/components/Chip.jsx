import React from 'react'

const TONES = {
    neutral: "border text-foreground",
    good: "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
    bad: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
}

function Chip({ tone = "neutral", children }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs ${TONES[tone]}`}>{children}</span>
}

export default Chip