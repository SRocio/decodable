import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { VOWEL_WORDS, VOWEL_LETTERS, poolFor, shuffle, speak } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti } from './shared'

function patternName(letters) {
  const cv = letters.map(l => (VOWEL_LETTERS.includes(l) ? 'V' : 'C'))
  const s = cv.join('')
  const last = letters.length - 1
  if (letters[last] === 'e' && cv[last] === 'V' && cv[last - 1] === 'C' && cv[last - 2] === 'V')
    return { tag: cv.slice(0, -1).join('-') + '-e', name: 'Magic-e' }
  if (s.includes('VV')) return { tag: cv.join('-'), name: 'Vowel Team' }
  if (cv[last] === 'C') return { tag: cv.join('-'), name: 'Closed' }
  return { tag: cv.join('-'), name: 'Open' }
}

export default function VowelHighlighter({ levels, weighted }) {
  const queue = useMemo(() => {
    const pool = poolFor(VOWEL_WORDS, levels, weighted)
    const seen = new Set()
    const unique = pool.filter(w => { if (seen.has(w.word)) return false; seen.add(w.word); return true })
    return shuffle(unique)
  }, [levels, weighted])
  const [idx, setIdx] = useState(0)
  const [found, setFound] = useState([])
  const [wrong, setWrong] = useState(null)
  const [score, setScore] = useState(0)

  const current = queue[idx % queue.length]
  const letters = current.word.split('')
  const done = found.length === current.vowels.length

  const tap = (i) => {
    if (done || found.includes(i)) return
    if (current.vowels.includes(i)) {
      speak(letters[i])
      const nf = [...found, i]
      setFound(nf)
      if (nf.length === current.vowels.length) { setScore(s => s + 1); setTimeout(() => speak(current.word), 250) }
    } else { setWrong(i); setTimeout(() => setWrong(w => (w === i ? null : w)), 450) }
  }
  const next = () => { setIdx(n => n + 1); setFound([]); setWrong(null) }
  const pat = done ? patternName(letters) : null

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative select-none overflow-hidden">
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10"><ScorePill value={score} /></div>

      <Prompt>{done ? 'There it is!' : 'Tap the vowels in the word'}</Prompt>

      <div className="flex gap-2 sm:gap-3 mb-6">
        {letters.map((l, i) => {
          const isFound = found.includes(i)
          const isWrong = wrong === i
          return (
            <div key={i} className="flex flex-col items-center gap-2">
              <motion.button
                onClick={() => tap(i)}
                animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { scale: isFound ? 1.05 : 1 }}
                transition={{ duration: 0.4 }}
                className={`w-14 h-18 sm:w-16 sm:h-20 rounded-2xl flex items-center justify-center cursor-pointer
                  font-display text-3xl sm:text-4xl font-700 shadow-md border-2 transition-colors
                  ${isFound ? 'bg-grape border-transparent text-white' : 'bg-white border-ink/10 text-ink'}
                  ${isWrong ? 'border-red-400' : ''}`}
              >
                {l}
              </motion.button>
              <AnimatePresence>
                {done && (
                  <motion.span
                    initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className={`font-display font-700 text-lg ${VOWEL_LETTERS.includes(l) ? 'text-grape' : 'text-sky'}`}
                  >
                    {VOWEL_LETTERS.includes(l) ? 'V' : 'C'}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>

      <div className="h-16 flex items-center">
        <AnimatePresence>
          {done && pat && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: letters.length * 0.06 + 0.1, type: 'spring', stiffness: 300 }}
              className="text-center"
            >
              <span className="font-display font-700 text-xl text-ink">{pat.name}</span>
              <span className="ml-2 font-display font-700 text-grape tracking-widest">{pat.tag}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 h-12 flex items-center">
        {done && <ActionButton onClick={next} gradient="from-grape to-ocean">Next word →</ActionButton>}
      </div>

      <Confetti show={done} count={14} />
    </div>
  )
}
