import { useMemo, useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import TileBuilder from './engines/TileBuilder'
import { DICTATION_WORDS, poolFor, shuffle, speak } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti, SpeakButton } from './shared'

export default function Dictation({ levels, weighted }) {
  const queue = useMemo(() => {
    const pool = poolFor(DICTATION_WORDS, levels, weighted)
    const seen = new Set()
    const unique = pool.filter(w => { if (seen.has(w.word)) return false; seen.add(w.word); return true })
    return shuffle(unique)
  }, [levels, weighted])
  const [idx, setIdx] = useState(0)
  const [score, setScore] = useState(0)
  const [hardMode, setHardMode] = useState(false)
  const current = queue[idx % queue.length]

  // say the word automatically when it changes
  useEffect(() => {
    const t = setTimeout(() => speak(current.word), 400)
    return () => clearTimeout(t)
  }, [current.word, idx])

  if (hardMode) {
    return (
      <HardDictation
        key={`${current.word}-${idx}`}
        word={current.word}
        score={score}
        onCorrect={() => { setScore(s => s + 1); setIdx(i => i + 1) }}
        onToggle={() => setHardMode(false)}
      />
    )
  }

  return (
    <div className="flex-1 flex flex-col relative">
      {/* Hard mode toggle */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-5 z-20">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setHardMode(true)}
          className="flex items-center gap-1.5 bg-white border border-ink/10 rounded-full px-3 py-1.5 shadow-sm
            text-ink-soft hover:text-ink cursor-pointer font-display font-700 text-sm transition-colors"
        >
          <span className="text-base">⌨️</span>
          <span className="hidden sm:inline">Hard Mode</span>
        </motion.button>
      </div>

      <TileBuilder
        key={`${current.word}-${idx}`}
        prompt="Listen, then spell the word"
        target={current.word}
        speakText={current.word}
        onSpeak={() => speak(current.word)}
        score={score}
        onNext={() => { setScore(s => s + 1); setIdx(i => i + 1) }}
      />
    </div>
  )
}

function HardDictation({ word, score, onCorrect, onToggle }) {
  const [input, setInput] = useState('')
  const [checked, setChecked] = useState(null) // null | 'right' | 'wrong'
  const [confetti, setConfetti] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const check = () => {
    if (!input.trim()) return
    if (input.trim().toLowerCase() === word.toLowerCase()) {
      setChecked('right')
      setConfetti(true)
      setTimeout(() => { setConfetti(false); speak(word) }, 200)
    } else {
      setChecked('wrong')
      setAttempts(a => a + 1)
      setTimeout(() => setChecked(null), 600)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (checked === 'right') onCorrect()
      else check()
    }
  }

  // Build letter-by-letter feedback for wrong attempts
  const letterFeedback = checked === 'wrong' && input.trim().length > 0
    ? input.trim().toLowerCase().split('').map((ch, i) => ({
      char: ch,
      correct: i < word.length && ch === word[i].toLowerCase(),
    }))
    : null

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative select-none overflow-hidden">
      {/* Toggle back to easy */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-5 z-20">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onToggle}
          className="flex items-center gap-1.5 bg-grape text-white border border-grape rounded-full px-3 py-1.5 shadow-sm
            shadow-grape/30 cursor-pointer font-display font-700 text-sm transition-colors"
        >
          <span className="text-base">⌨️</span>
          <span className="hidden sm:inline">Hard Mode</span>
        </motion.button>
      </div>

      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10">
        <ScorePill icon="🔥" value={score} />
      </div>

      <Prompt>
        {checked === 'right' ? '🎉 Perfect spelling!' : 'Listen, then type the word'}
      </Prompt>

      {/* Hear the word */}
      <div className="mb-8 flex flex-col items-center gap-2">
        <SpeakButton text={word} size="lg" label="Hear the word" onClick={() => speak(word)} />
        <span className="text-ink-soft/70 text-xs font-display font-600">tap to hear again</span>
      </div>

      {/* Text input */}
      <motion.div
        animate={checked === 'wrong' ? { x: [0, -8, 8, -6, 6, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="w-full max-w-xs mb-6"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => { setInput(e.target.value); setChecked(null) }}
          onKeyDown={handleKey}
          disabled={checked === 'right'}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          className={`w-full text-center font-display text-3xl sm:text-4xl font-700 py-4 px-4
            rounded-2xl border-2 outline-none transition-all shadow-md
            ${checked === 'right'
              ? 'bg-mint/10 border-mint text-mint'
              : checked === 'wrong'
                ? 'bg-coral/10 border-coral text-coral'
                : 'bg-white border-ink/15 text-ink focus:border-grape/50 focus:shadow-grape/10'}`}
          placeholder="type here..."
        />
      </motion.div>

      {/* Letter-by-letter feedback on wrong attempts */}
      <AnimatePresence>
        {letterFeedback && checked === 'wrong' && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex gap-1 mb-4"
          >
            {letterFeedback.map((l, i) => (
              <span key={i} className={`font-display font-700 text-lg ${l.correct ? 'text-mint' : 'text-coral'}`}>
                {l.char}
              </span>
            ))}
            {input.trim().length < word.length && (
              <span className="text-ink-soft/40 font-display font-700 text-lg">
                {'_'.repeat(word.length - input.trim().length)}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hint after 2 failed attempts */}
      {attempts >= 2 && checked !== 'right' && (
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="text-ink-soft font-display font-600 text-sm mb-3"
        >
          Hint: {word.length} letters, starts with "{word[0]}"
        </motion.p>
      )}

      {/* Action */}
      <div className="h-14 flex items-center">
        <AnimatePresence mode="wait">
          {checked === 'right' ? (
            <motion.div key="next" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <ActionButton onClick={onCorrect} gradient="from-mint to-sky">Next word →</ActionButton>
            </motion.div>
          ) : (
            <motion.div key="check" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ActionButton onClick={check} disabled={!input.trim()}>Check it!</ActionButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Confetti show={confetti} />
    </div>
  )
}
