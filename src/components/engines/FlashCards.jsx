import { useState, useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { shuffle } from '../../lib/data'
import { Prompt, ActionButton, SpeakButton } from '../shared'

/**
 * Flash one word at a time; kid marks "Got it" or "Review".
 * @param words  array of strings
 */
export default function FlashCards({ prompt, words, timed, badge, accent = 'from-coral via-sky to-grape' }) {
  const [seed, setSeed] = useState(0)
  const deck = useMemo(() => shuffle([...new Set(words)]).slice(0, 14), [words, seed])
  const [i, setI] = useState(0)
  const [got, setGot] = useState([])
  const [review, setReview] = useState([])
  const [elapsed, setElapsed] = useState(0)
  const startRef = useRef(Date.now())

  const done = i >= deck.length
  const current = deck[i]

  useEffect(() => {
    if (!timed || done) return
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 250)
    return () => clearInterval(t)
  }, [timed, done])

  const mark = (knew) => {
    if (knew) setGot(g => [...g, current]); else setReview(r => [...r, current])
    setI(n => n + 1)
  }
  const replay = () => {
    setI(0); setGot([]); setReview([]); setElapsed(0); startRef.current = Date.now(); setSeed(s => s + 1)
  }

  const mins = Math.floor(elapsed / 60)
  const secs = String(elapsed % 60).padStart(2, '0')

  if (done) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260 }} className="text-6xl mb-4">🏁</motion.div>
        <h3 className="font-display text-3xl font-700 text-ink mb-4">Nice reading!</h3>
        <div className="flex gap-4 mb-6">
          <div className="bg-mint/15 border border-mint/40 rounded-2xl px-6 py-4">
            <div className="text-3xl font-700 font-display text-mint-dark">{got.length}</div>
            <div className="text-xs text-ink-soft font-display font-600">Got it</div>
          </div>
          <div className="bg-sunny/20 border border-sunny/50 rounded-2xl px-6 py-4">
            <div className="text-3xl font-700 font-display text-sunny-dark">{review.length}</div>
            <div className="text-xs text-ink-soft font-display font-600">To review</div>
          </div>
          {timed && (
            <div className="bg-sky/15 border border-sky/40 rounded-2xl px-6 py-4">
              <div className="text-3xl font-700 font-display text-sky-dark tabular-nums">{mins}:{secs}</div>
              <div className="text-xs text-ink-soft font-display font-600">Time</div>
            </div>
          )}
        </div>
        {review.length > 0 && (
          <div className="mb-6 max-w-md">
            <div className="text-ink-soft text-sm font-display font-600 mb-2">Words to practice:</div>
            <div className="flex flex-wrap gap-2 justify-center">
              {review.map((w, k) => (
                <span key={k} className="bg-white border border-sunny/50 rounded-xl px-3 py-1.5 font-display font-700 text-ink">{w}</span>
              ))}
            </div>
          </div>
        )}
        <ActionButton onClick={replay} gradient="from-sky to-ocean">Play again →</ActionButton>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-6 relative select-none">
      <div className="w-full max-w-md flex items-center justify-between mb-6 px-1">
        <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 border border-ink/10 shadow-sm">
          <span className="font-display font-700 text-ink tabular-nums text-sm">{i + 1} / {deck.length}</span>
        </div>
        {timed && (
          <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 border border-ink/10 shadow-sm">
            <span>⏱</span>
            <span className="font-display font-700 text-ink tabular-nums">{mins}:{secs}</span>
          </div>
        )}
      </div>

      <Prompt>{prompt}</Prompt>

      <div className="flex-1 flex items-center justify-center w-full" style={{ perspective: 1000 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 60, rotateY: 25 }}
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            exit={{ opacity: 0, x: -60, rotateY: -25 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          >
            <div className={`bg-gradient-to-br ${accent} p-[4px] rounded-[2rem] shadow-2xl`}>
              <div className="bg-white rounded-[1.7rem] px-10 sm:px-16 py-12 sm:py-16 flex flex-col items-center min-w-[260px] sm:min-w-[340px]">
                {badge && <span className="mb-3 text-[11px] uppercase tracking-widest font-display font-700 text-ink-soft/70">{badge}</span>}
                <span className="font-display text-6xl sm:text-7xl font-700 text-ink tracking-wide">{current}</span>
                <div className="mt-5"><SpeakButton text={current} label="Sound it out" /></div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex gap-4 mt-6 mb-2">
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }} onClick={() => mark(false)}
          className="px-6 py-4 rounded-2xl bg-sunny/20 border-2 border-sunny/50 text-sunny-dark font-display font-700 text-lg cursor-pointer flex items-center gap-2"
        >
          🚩 Review
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }} onClick={() => mark(true)}
          className="px-6 py-4 rounded-2xl bg-mint/15 border-2 border-mint/50 text-mint-dark font-display font-700 text-lg cursor-pointer flex items-center gap-2"
        >
          ✓ Got it
        </motion.button>
      </div>
    </div>
  )
}
