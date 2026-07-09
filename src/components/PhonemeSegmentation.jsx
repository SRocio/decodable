import { useMemo, useState, Fragment } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SEGMENT_WORDS, poolFor, shuffle, speak, speakPhoneme, TILE_COLORS } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti } from './shared'

// true cut positions (number of letters to the left of each cut)
function validCuts(phonemes) {
  const cuts = []
  let acc = 0
  for (let i = 0; i < phonemes.length - 1; i++) { acc += phonemes[i].length; cuts.push(acc) }
  return cuts
}

export default function PhonemeSegmentation({ levels, weighted }) {
  const queue = useMemo(() => {
    const pool = poolFor(SEGMENT_WORDS, levels, weighted)
    const seen = new Set()
    const unique = pool.filter(w => { if (seen.has(w.word)) return false; seen.add(w.word); return true })
    return shuffle(unique)
  }, [levels, weighted])
  const [idx, setIdx] = useState(0)
  const [cuts, setCuts] = useState([])      // gap positions chosen
  const [solved, setSolved] = useState(false)
  const [wrong, setWrong] = useState(false)
  const [showCount, setShowCount] = useState(false)
  const [score, setScore] = useState(0)

  const current = queue[idx % queue.length]
  const letters = current.word.split('')
  const target = validCuts(current.phonemes)

  const toggle = (pos) => {
    if (solved) return
    setWrong(false)
    setCuts(c => (c.includes(pos) ? c.filter(x => x !== pos) : [...c, pos]))
  }

  const breakIt = () => {
    const a = [...cuts].sort((x, y) => x - y).join(',')
    const b = [...target].sort((x, y) => x - y).join(',')
    if (a === b) {
      setSolved(true); setScore(s => s + 1)
      current.phonemes.forEach((p, i) => setTimeout(() => speakPhoneme(p), 300 + i * 480))
    } else {
      setWrong(true); setShowCount(true)
      setTimeout(() => setWrong(false), 500)
    }
  }

  const next = () => { setIdx(i => i + 1); setCuts([]); setSolved(false); setWrong(false); setShowCount(false) }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative select-none overflow-hidden">
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10"><ScorePill icon="🔊" value={score} /></div>

      <Prompt>{solved ? `${current.phonemes.length} sounds!` : 'Tap between the letters to split each sound'}</Prompt>

      <div className="h-36 flex items-center justify-center mb-6">
        {!solved ? (
          <motion.div animate={wrong ? { x: [0, -8, 8, -6, 6, 0] } : {}} transition={{ duration: 0.5 }} className="flex items-center">
            {letters.map((l, i) => (
              <Fragment key={i}>
                <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-2xl bg-white border-2 border-ink/10 shadow-md
                  flex items-center justify-center font-display text-3xl sm:text-4xl font-700 text-ink">
                  {l}
                </div>
                {i < letters.length - 1 && (
                  <button
                    onClick={() => toggle(i + 1)}
                    className="h-24 flex items-center justify-center cursor-pointer group"
                    style={{ width: cuts.includes(i + 1) ? 26 : 14, transition: 'width 0.2s' }}
                    aria-label="cut here"
                  >
                    {cuts.includes(i + 1) ? (
                      <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
                        className="w-1.5 h-16 rounded-full bg-gradient-to-b from-coral to-grape" />
                    ) : (
                      <div className="w-0.5 h-12 rounded-full border-l-2 border-dashed border-ink/20 group-hover:border-grape/60" />
                    )}
                  </button>
                )}
              </Fragment>
            ))}
          </motion.div>
        ) : (
          <motion.div className="flex gap-2 sm:gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {current.phonemes.map((p, i) => (
              <motion.button
                key={i}
                initial={{ scale: 0, x: -20 }} animate={{ scale: 1, x: 0 }}
                transition={{ delay: i * 0.12, type: 'spring', stiffness: 300 }}
                onClick={() => speakPhoneme(p)}
                className={`w-14 h-20 sm:w-16 sm:h-24 rounded-2xl ${TILE_COLORS[i % TILE_COLORS.length]} text-white
                  flex items-center justify-center font-display text-3xl sm:text-4xl font-700 shadow-lg cursor-pointer`}
              >
                {p}
              </motion.button>
            ))}
          </motion.div>
        )}
      </div>

      <div className="h-14 flex items-center gap-3">
        {!solved ? (
          <>
            {showCount && !wrong && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-ink-soft font-display font-600 text-sm">
                Listen — it has {current.phonemes.length} sounds
              </motion.span>
            )}
            <ActionButton onClick={breakIt} disabled={cuts.length === 0}>Break it!</ActionButton>
          </>
        ) : (
          <ActionButton onClick={next} gradient="from-mint to-sky">Next word →</ActionButton>
        )}
      </div>

      <Confetti show={solved} count={16} />
    </div>
  )
}
