import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SYLLABLE_WORDS, poolFor, shuffle, speak, TILE_COLORS } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti, SpeakButton } from './shared'

const CHOICES = [1, 2, 3, 4]

export default function SyllableClapping({ levels, weighted }) {
  const queue = useMemo(() => {
    const pool = poolFor(SYLLABLE_WORDS, levels, weighted)
    const seen = new Set()
    const unique = pool.filter(w => { if (seen.has(w.word)) return false; seen.add(w.word); return true })
    return shuffle(unique)
  }, [levels, weighted])
  const [idx, setIdx] = useState(0)
  const [score, setScore] = useState(0)
  const [solved, setSolved] = useState(false)
  const [wrong, setWrong] = useState(null)

  const current = queue[idx % queue.length]
  const answer = current.parts.length

  const choose = (n) => {
    if (solved) return
    if (n === answer) { setSolved(true); setScore(s => s + 1); setTimeout(() => speak(current.word), 150) }
    else { setWrong(n); setTimeout(() => setWrong(w => (w === n ? null : w)), 500) }
  }
  const next = () => { setIdx(i => i + 1); setSolved(false); setWrong(null) }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative select-none overflow-hidden">
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10"><ScorePill icon="👏" value={score} /></div>

      <Prompt>{solved ? `Yes! ${answer} ${answer === 1 ? 'beat' : 'beats'} 🎉` : 'Clap the word out loud — how many beats?'}</Prompt>

      {/* The word + hear it */}
      <div className="flex items-center gap-3 mb-3">
        <span className="font-display text-4xl sm:text-5xl font-700 text-ink">{current.word}</span>
        <SpeakButton text={current.word} />
      </div>

      {/* clapping-hands encouragement */}
      {!solved && (
        <motion.div
          animate={{ rotate: [-8, 8, -8], scale: [1, 1.12, 1] }}
          transition={{ duration: 0.8, repeat: Infinity }}
          className="text-5xl mb-8"
        >
          👏
        </motion.div>
      )}

      {/* revealed syllable beats */}
      <AnimatePresence>
        {solved && (
          <motion.div className="flex gap-3 mb-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {current.parts.map((p, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, y: 20 }} animate={{ scale: 1, y: [20, -10, 0] }}
                transition={{ delay: i * 0.18, type: 'spring', stiffness: 320 }}
                onAnimationStart={() => i === 0 && null}
                className={`px-5 py-4 rounded-2xl ${TILE_COLORS[i % TILE_COLORS.length]} text-white
                  font-display text-2xl sm:text-3xl font-700 shadow-lg`}
              >
                {p}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* number choices / next */}
      <div className="min-h-[72px] flex items-center">
        <AnimatePresence mode="wait">
          {solved ? (
            <motion.div key="next" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <ActionButton onClick={next} gradient="from-mint to-sky">Next word →</ActionButton>
            </motion.div>
          ) : (
            <motion.div key="choices" className="flex gap-3" exit={{ opacity: 0 }}>
              {CHOICES.map(n => (
                <motion.button
                  key={n}
                  onClick={() => choose(n)}
                  animate={wrong === n ? { x: [0, -6, 6, -5, 5, 0] } : {}}
                  whileHover={{ scale: 1.1, y: -3 }} whileTap={{ scale: 0.9 }}
                  className={`w-16 h-16 sm:w-18 sm:h-18 rounded-2xl font-display text-3xl font-700 shadow-md cursor-pointer
                    border-2 ${wrong === n ? 'bg-red-100 border-red-400 text-red-500' : 'bg-white border-ink/10 text-ink hover:border-coral/50'}`}
                >
                  {n}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Confetti show={solved} count={16} />
    </div>
  )
}
