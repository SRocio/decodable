import { useMemo, useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ERROR_WORDS_V2, poolFor, shuffle, speak } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti, SpeakButton } from './shared'

export default function ErrorAnalysis({ levels, weighted }) {
  const queue = useMemo(() => {
    const pool = poolFor(ERROR_WORDS_V2, levels, weighted)
    const seen = new Set()
    const unique = pool.filter(w => { if (seen.has(w.correct)) return false; seen.add(w.correct); return true })
    return shuffle(unique)
  }, [levels, weighted])

  const [idx, setIdx] = useState(0)
  const [input, setInput] = useState('')
  const [phase, setPhase] = useState('fix') // fix | done
  const [checked, setChecked] = useState(null) // null | 'right' | 'wrong'
  const [attempts, setAttempts] = useState(0)
  const [score, setScore] = useState(0)
  const [confetti, setConfetti] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const inputRef = useRef(null)

  const current = queue[idx % queue.length]

  // Say the word on load
  useEffect(() => {
    const t = setTimeout(() => speak(current.correct), 400)
    return () => clearTimeout(t)
  }, [current.correct])

  // Initialize input with the wrong spelling
  useEffect(() => {
    setInput(current.wrong)
    setPhase('fix')
    setChecked(null)
    setAttempts(0)
    setShowHint(false)
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [idx, current.wrong])

  const check = () => {
    if (input.trim().toLowerCase() === current.correct.toLowerCase()) {
      setPhase('done')
      setChecked('right')
      setScore(s => s + 1)
      setConfetti(true)
      setTimeout(() => { setConfetti(false); speak(current.correct) }, 200)
    } else {
      setChecked('wrong')
      setAttempts(a => a + 1)
      setTimeout(() => setChecked(null), 600)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (phase === 'done') { setIdx(i => i + 1) }
      else check()
    }
  }

  const next = () => setIdx(i => i + 1)

  // Build diff highlighting between wrong and correct
  const wrongLetters = current.wrong.split('')

  const diffIndices = useMemo(() => {
    const indices = new Set()
    const w = current.wrong
    const c = current.correct
    if (w.length === c.length) {
      for (let i = 0; i < w.length; i++) {
        if (w[i] !== c[i]) indices.add(i)
      }
    } else {
      const minLen = Math.min(w.length, c.length)
      let prefix = 0
      while (prefix < minLen && w[prefix] === c[prefix]) prefix++
      let suffix = 0
      while (suffix < minLen - prefix && w[w.length - 1 - suffix] === c[c.length - 1 - suffix]) suffix++
      for (let i = prefix; i < w.length - suffix; i++) indices.add(i)
    }
    return indices
  }, [current])

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative select-none overflow-hidden">
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10"><ScorePill value={score} /></div>

      <Prompt>
        {phase === 'done'
          ? 'Fixed it! 🎉'
          : 'Listen to the word — then fix the spelling'}
      </Prompt>

      {/* Hear the word */}
      <div className="mb-6 flex flex-col items-center gap-2">
        <SpeakButton text={current.correct} size="lg" label="Hear the word" onClick={() => speak(current.correct)} />
        <span className="text-ink-soft/70 text-xs font-display font-600">tap to hear the word</span>
      </div>

      {/* Show the wrong spelling — no highlights unless hint is active */}
      <div className="mb-2 flex gap-1 sm:gap-1.5 justify-center">
        {wrongLetters.map((l, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className={`inline-flex items-center justify-center w-10 h-12 sm:w-12 sm:h-14 rounded-xl
              font-display text-xl sm:text-2xl font-700 border-2
              ${showHint && diffIndices.has(i)
                ? 'bg-coral/15 border-coral/40 text-coral'
                : 'bg-white border-ink/10 text-ink'}`}
          >
            {l}
          </motion.span>
        ))}
      </div>

      {/* Hint button + hint text */}
      <div className="mb-5 h-8 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {showHint ? (
            <motion.div key="hint-text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-0.5">
              <span className="text-ink-soft/70 text-xs font-display font-600">
                {current.hint || 'Fix the spelling error'}
              </span>
              {current.correct.length !== current.wrong.length && (
                <span className="text-ink-soft/50 text-[10px] font-display font-600">
                  correct word has {current.correct.length} letters
                </span>
              )}
            </motion.div>
          ) : (
            <motion.button
              key="hint-btn"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowHint(true)}
              className="flex items-center gap-1.5 rounded-full px-3 py-1 border border-ink/10 bg-white
                text-ink-soft hover:text-ink cursor-pointer font-display font-700 text-xs shadow-sm transition-colors"
            >
              <span>💡</span> Hint
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Input to type the correct spelling */}
      <motion.div
        animate={checked === 'wrong' ? { x: [0, -8, 8, -6, 6, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="w-full max-w-xs mb-5"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => { setInput(e.target.value); setChecked(null) }}
          onKeyDown={handleKey}
          disabled={phase === 'done'}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          className={`w-full text-center font-display text-2xl sm:text-3xl font-700 py-3 px-4
            rounded-2xl border-2 outline-none transition-all shadow-md
            ${phase === 'done'
              ? 'bg-mint/10 border-mint text-mint'
              : checked === 'wrong'
                ? 'bg-coral/10 border-coral text-coral'
                : 'bg-white border-ink/15 text-ink focus:border-grape/50 focus:shadow-grape/10'}`}
          placeholder="type correct spelling..."
        />
      </motion.div>

      {/* Action buttons */}
      <div className="h-14 flex items-center">
        <AnimatePresence mode="wait">
          {phase === 'done' ? (
            <motion.div key="next" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <ActionButton onClick={next} gradient="from-mint to-sky">Next word →</ActionButton>
            </motion.div>
          ) : (
            <motion.div key="check" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ActionButton onClick={check} disabled={!input.trim() || input === current.wrong}>Fix it!</ActionButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Confetti show={confetti} />
    </div>
  )
}
