import { useState } from 'react'
import { motion } from 'framer-motion'
import { SCOPE_GROUPS } from '../lib/data'

const FILL = {
  coral: 'bg-coral', sky: 'bg-sky', grape: 'bg-grape',
  mint: 'bg-mint', tangerine: 'bg-tangerine', ocean: 'bg-ocean', blush: 'bg-blush',
}
const TEXT = {
  coral: 'text-coral', sky: 'text-sky', grape: 'text-grape',
  mint: 'text-mint', tangerine: 'text-tangerine', ocean: 'text-ocean', blush: 'text-blush',
}

export default function LetsDrill({ onStart, onCancel }) {
  const [picked, setPicked] = useState(() => new Set())

  const toggle = (lvl) => setPicked(prev => {
    const next = new Set(prev)
    next.has(lvl) ? next.delete(lvl) : next.add(lvl)
    return next
  })
  const toggleGroup = (group) => setPicked(prev => {
    const next = new Set(prev)
    const allOn = group.skills.every(s => next.has(s.lvl))
    group.skills.forEach(s => (allOn ? next.delete(s.lvl) : next.add(s.lvl)))
    return next
  })

  const count = picked.size

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3 }} className="flex-1 flex flex-col"
    >
      <div className="flex items-center gap-3 px-4 sm:px-6 py-4 shrink-0">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onCancel}
          className="w-10 h-10 rounded-xl bg-white border border-ink/10 flex items-center justify-center text-ink-soft hover:text-ink shadow-sm cursor-pointer shrink-0">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.button>
        <h2 className="font-display text-xl font-700 text-ink">🎯 Let's Drill!</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-5 sm:px-8 pb-40">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6">
            <h3 className="font-display text-2xl font-700 text-ink mb-1">Pick the skills to drill</h3>
            <p className="text-ink-soft font-display font-600">
              Choose any mix — tap a heading to grab the whole group. Activities will use only these.
            </p>
          </div>

          <div className="space-y-6">
            {SCOPE_GROUPS.map(group => {
              const allOn = group.skills.every(s => picked.has(s.lvl))
              return (
                <div key={group.name}>
                  <button onClick={() => toggleGroup(group)}
                    className={`font-display font-700 text-sm uppercase tracking-wider mb-3 cursor-pointer hover:underline ${TEXT[group.color]}`}>
                    {group.name} {allOn ? '✓' : '+'}
                  </button>
                  <div className="flex flex-wrap gap-2.5">
                    {group.skills.map(skill => {
                      const on = picked.has(skill.lvl)
                      return (
                        <motion.button
                          key={skill.id}
                          whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }}
                          onClick={() => toggle(skill.lvl)}
                          className={`relative px-4 py-3 rounded-2xl border-2 cursor-pointer text-left min-w-[110px] transition-colors duration-200
                            ${on ? `${FILL[group.color]} border-transparent text-white shadow-md` : 'bg-white border-ink/10 text-ink-soft'}`}
                        >
                          <div className="font-display font-700 text-base leading-tight">{skill.label}</div>
                          <div className={`text-xs font-display ${on ? 'text-white/80' : 'text-ink/40'}`}>{skill.ex}</div>
                          {on && (
                            <span className="absolute -top-2 -right-2 bg-white text-ink rounded-full w-6 h-6 flex items-center justify-center text-xs font-700 shadow border border-ink/10">✓</span>
                          )}
                        </motion.button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-ink/10 bg-cream/90 backdrop-blur-sm px-5 sm:px-8 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <span className="text-ink-soft text-sm font-display font-600">{count} {count === 1 ? 'skill' : 'skills'} picked</span>
          <motion.button
            whileHover={count ? { scale: 1.04 } : {}} whileTap={count ? { scale: 0.96 } : {}}
            onClick={() => count && onStart([...picked])}
            disabled={!count}
            className="px-8 py-3.5 bg-gradient-to-r from-coral to-grape rounded-full font-display font-700 text-white text-lg shadow-lg shadow-grape/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Start drilling →
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}
