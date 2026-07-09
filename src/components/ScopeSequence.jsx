import { useState } from 'react'
import { motion } from 'framer-motion'
import { SCOPE_GROUPS, skillByLevel } from '../lib/data'

const FILL = {
  coral: 'bg-coral', sky: 'bg-sky', grape: 'bg-grape',
  mint: 'bg-mint', tangerine: 'bg-tangerine', ocean: 'bg-ocean', blush: 'bg-blush',
}
const TEXT = {
  coral: 'text-coral', sky: 'text-sky', grape: 'text-grape',
  mint: 'text-mint', tangerine: 'text-tangerine', ocean: 'text-ocean', blush: 'text-blush',
}

export default function ScopeSequence({ onSave, onCancel, initialName = '', initialLevel = 0, title = 'New Student', ctaLabel = 'Start learning →' }) {
  const [name, setName] = useState(initialName)
  const [lvl, setLvl] = useState(initialLevel)
  const current = skillByLevel(lvl)

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3 }}
      className="flex-1 flex flex-col"
    >
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-4 shrink-0">
        <motion.button
          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={onCancel}
          className="w-10 h-10 rounded-xl bg-white border border-ink/10 flex items-center justify-center
            text-ink-soft hover:text-ink shadow-sm cursor-pointer shrink-0"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.button>
        <h2 className="font-display text-xl font-700 text-ink">{title}</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-5 sm:px-8 pb-40">
        <div className="max-w-3xl mx-auto">
          {/* Name */}
          <div className="mb-7">
            <label className="block font-display font-700 text-ink-soft text-sm mb-2 uppercase tracking-wide">
              Student name
            </label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Maya"
              maxLength={24}
              className="w-full bg-white rounded-2xl border-2 border-ink/10 px-5 py-3.5 text-ink text-xl
                font-display font-700 outline-none focus:border-grape/60 placeholder:text-ink/25"
            />
          </div>

          {/* Scope & sequence */}
          <div className="mb-2">
            <h3 className="font-display text-2xl font-700 text-ink mb-1">Where are they now?</h3>
            <p className="text-ink-soft font-display font-600">
              Tap the last skill they've mastered — everything up to it stays in their drills.
            </p>
          </div>

          <div className="space-y-6 mt-6">
            {SCOPE_GROUPS.map(group => (
              <div key={group.name}>
                <h4 className={`font-display font-700 text-sm uppercase tracking-wider mb-3 ${TEXT[group.color]}`}>
                  {group.name}
                </h4>
                <div className="flex flex-wrap gap-2.5">
                  {group.skills.map(skill => {
                    const known = skill.lvl <= lvl
                    const selected = skill.lvl === lvl
                    return (
                      <motion.button
                        key={skill.id}
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setLvl(skill.lvl)}
                        animate={selected ? { scale: 1.04 } : { scale: 1 }}
                        className={`relative px-4 py-3 rounded-2xl border-2 cursor-pointer text-left min-w-[110px]
                          transition-colors duration-200
                          ${known
                            ? `${FILL[group.color]} border-transparent text-white shadow-md`
                            : 'bg-white border-ink/10 text-ink-soft'}
                          ${selected ? 'ring-4 ring-ink/15' : ''}`}
                      >
                        <div className="font-display font-700 text-base leading-tight">{skill.label}</div>
                        <div className={`text-xs font-display ${known ? 'text-white/80' : 'text-ink/40'}`}>{skill.ex}</div>
                        {selected && (
                          <span className="absolute -top-2 -right-2 bg-white text-ink rounded-full w-6 h-6 flex items-center justify-center text-xs font-900 shadow border border-ink/10">
                            📍
                          </span>
                        )}
                      </motion.button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky footer */}
      <div className="sticky bottom-0 border-t border-ink/10 bg-cream/90 backdrop-blur-sm px-5 sm:px-8 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <p className="text-ink-soft text-sm font-display font-600 hidden sm:block">
            Drills will cover up to <span className="text-ink font-700">{current?.label}</span>
          </p>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={() => onSave(name, lvl)}
            className="px-8 py-3.5 bg-gradient-to-r from-coral to-grape rounded-full font-display font-700 text-white
              text-lg shadow-lg shadow-grape/30 cursor-pointer ml-auto"
          >
            {ctaLabel}
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}
