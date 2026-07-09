import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MORPHEME_COMBOS, sample, shuffle } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti } from './shared'

const COLOR_MAP = {
  prefix: 'bg-coral text-white',
  root: 'bg-sky text-white',
  suffix: 'bg-grape text-white',
}

const COLOR_OUTLINE = {
  prefix: 'border-coral/40 bg-coral/10',
  root: 'border-sky/40 bg-sky/10',
  suffix: 'border-grape/40 bg-grape/10',
}

function buildRound() {
  const combos = sample(MORPHEME_COMBOS, Math.min(4, MORPHEME_COMBOS.length))
  const partSet = new Set()
  combos.forEach(c => {
    c.parts.forEach(p => partSet.add(p.text + '|' + p.type))
  })
  const allWords = new Set()
  combos.forEach(c => c.words.forEach(w => allWords.add(w)))

  const parts = [...partSet].map(p => {
    const [text, type] = p.split('|')
    return { text, type, id: `p_${text}_${type}` }
  })

  return { parts: shuffle(parts), allWords, combos }
}

export default function MorphemeBuilder() {
  const [roundData, setRoundData] = useState(() => buildRound())
  const [selected, setSelected] = useState([])
  const [found, setFound] = useState(new Set())
  const [wrong, setWrong] = useState(false)
  const [confetti, setConfetti] = useState(false)
  const [totalFound, setTotalFound] = useState(0)

  const allFound = found.size >= roundData.allWords.size

  const togglePart = (part) => {
    setWrong(false)
    setSelected(prev => {
      const existing = prev.findIndex(p => p.id === part.id)
      if (existing >= 0) return prev.filter(p => p.id !== part.id)
      return [...prev, part]
    })
  }

  const checkWord = () => {
    const word = selected.map(p => p.text).join('')
    if (roundData.allWords.has(word) && !found.has(word)) {
      setFound(prev => new Set([...prev, word]))
      setSelected([])
      setConfetti(true)
      setTotalFound(t => t + 1)
      setTimeout(() => setConfetti(false), 900)
    } else {
      setWrong(true)
      setTimeout(() => setWrong(false), 500)
    }
  }

  const clearSelection = () => {
    setSelected([])
    setWrong(false)
  }

  const newRound = () => {
    setRoundData(buildRound())
    setSelected([])
    setFound(new Set())
    setWrong(false)
  }

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-6 relative select-none overflow-hidden">
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10">
        <ScorePill icon="🏗️" value={`${found.size}/${roundData.allWords.size}`} />
      </div>

      <Prompt>
        {allFound
          ? '🌟 You found them all!'
          : 'Tap morphemes to build real words'}
      </Prompt>

      {/* Build area */}
      <motion.div
        animate={wrong ? { x: [0, -8, 8, -6, 6, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="flex items-center gap-1 mb-3 min-h-[56px] px-4 py-2 rounded-2xl border-2 border-dashed border-ink/15 bg-white/60"
      >
        {selected.length === 0 ? (
          <span className="text-ink-soft/50 font-display font-600 text-sm px-4">tap parts below...</span>
        ) : (
          selected.map((p, i) => (
            <motion.button
              key={p.id + i}
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => togglePart(p)}
              className={`${COLOR_MAP[p.type]} font-display font-700 text-lg sm:text-xl
                rounded-xl px-3 py-2 shadow cursor-pointer`}
            >
              {p.text}
            </motion.button>
          ))
        )}
      </motion.div>

      {/* Action buttons */}
      <div className="flex gap-3 mb-6 h-12 items-center">
        {!allFound && selected.length > 0 && (
          <>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={clearSelection}
              className="rounded-full px-4 py-2 border border-ink/15 bg-white text-ink-soft
                font-display font-700 text-sm shadow-sm cursor-pointer hover:text-ink"
            >
              Clear
            </motion.button>
            <ActionButton onClick={checkWord}>Check word</ActionButton>
          </>
        )}
        {allFound && (
          <ActionButton onClick={newRound} gradient="from-mint to-sky">New round →</ActionButton>
        )}
      </div>

      {/* Morpheme parts to tap */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2.5 justify-center max-w-xl">
          {roundData.parts.map(p => {
            const isSelected = selected.some(s => s.id === p.id)
            return (
              <motion.button
                key={p.id}
                whileHover={{ scale: 1.06, y: -2 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => togglePart(p)}
                className={`rounded-2xl px-4 py-3 border-2 font-display font-700 text-lg sm:text-xl
                  shadow-md cursor-pointer transition-all touch-none
                  ${isSelected
                    ? `${COLOR_MAP[p.type]} border-transparent`
                    : `${COLOR_OUTLINE[p.type]} border-2 text-ink`}`}
              >
                {p.text}
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Found words */}
      {found.size > 0 && (
        <div className="w-full max-w-md">
          <div className="text-ink-soft font-display font-700 text-xs mb-2 text-center">
            Words found:
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <AnimatePresence>
              {[...found].map(w => (
                <motion.span
                  key={w}
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="bg-mint/15 border border-mint/30 text-mint font-display font-700
                    text-sm rounded-xl px-3 py-1.5 shadow-sm"
                >
                  ✓ {w}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      <Confetti show={confetti} count={14} />
    </div>
  )
}
