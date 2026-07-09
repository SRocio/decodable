import { useMemo, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SEGMENT_WORDS, poolFor, shuffle, sample, speak, speakPhoneme } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti, SpeakButton } from './shared'

/* All consonant & short-vowel phonemes for building distractors */
const ALL_PHONEMES = 'b c d f g h j k l m n p r s t v w y z a e i o u'.split(' ')

function pickDistractors(answer, count) {
  const pool = ALL_PHONEMES.filter(p => p !== answer)
  return sample(pool, count)
}

export default function FirstLastSound({ levels, weighted }) {
  const queue = useMemo(() => {
    const pool = poolFor(SEGMENT_WORDS, levels, weighted)
    const seen = new Set()
    const unique = pool.filter(w => {
      if (seen.has(w.word)) return false
      seen.add(w.word)
      return true
    })
    // Alternate first/last, tag each item
    return shuffle(unique).map((w, i) => ({
      ...w,
      mode: i % 2 === 0 ? 'first' : 'last',
    }))
  }, [levels, weighted])

  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState(null)
  const [correct, setCorrect] = useState(false)
  const [wrong, setWrong] = useState(false)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)

  const current = queue[idx % queue.length]
  const answer = current.mode === 'first'
    ? current.phonemes[0]
    : current.phonemes[current.phonemes.length - 1]

  // Build choices: answer + 3 distractors, shuffled — stable per word
  const choices = useMemo(() => {
    const distractors = pickDistractors(answer, 3)
    return shuffle([answer, ...distractors])
  }, [idx]) // eslint-disable-line react-hooks/exhaustive-deps

  const handlePick = useCallback((phoneme) => {
    if (picked !== null) return
    setPicked(phoneme)
    if (phoneme === answer) {
      setCorrect(true)
      setScore(s => s + 1)
      setStreak(s => s + 1)
      setTimeout(() => speakPhoneme(phoneme), 150)
    } else {
      setWrong(true)
      setStreak(0)
      // Briefly show wrong, then highlight correct
      setTimeout(() => {
        setWrong(false)
        speakPhoneme(answer)
      }, 600)
    }
  }, [picked, answer])

  const next = () => {
    setIdx(i => i + 1)
    setPicked(null)
    setCorrect(false)
    setWrong(false)
  }

  const modeLabel = current.mode === 'first' ? 'FIRST' : 'LAST'
  const modeColor = current.mode === 'first' ? 'text-coral' : 'text-ocean'
  const modeGradient = current.mode === 'first'
    ? 'from-coral to-blush'
    : 'from-ocean to-sky'

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative select-none overflow-hidden">
      {/* Score */}
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10 flex items-center gap-2">
        {streak >= 3 && (
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            className="bg-sunny text-ink rounded-full px-2.5 py-1 font-display font-700 text-xs shadow-sm"
          >
            🔥 {streak}
          </motion.div>
        )}
        <ScorePill icon="👂" value={score} />
      </div>

      <Prompt>
        {picked !== null && correct
          ? '🎉 That\'s it!'
          : picked !== null && !wrong
            ? `The ${current.mode} sound is /${answer}/`
            : <>What's the <span className={modeColor}>{modeLabel}</span> sound?</>}
      </Prompt>

      {/* Word display */}
      <div className="mb-8 flex items-center gap-3">
        <SpeakButton text={current.word} />
        <div className="relative">
          <span className="font-display text-4xl sm:text-5xl font-700 text-ink">{current.word}</span>
          {/* Underline the target position */}
          <motion.div
            layoutId="indicator"
            className={`absolute -bottom-1.5 h-1 rounded-full bg-gradient-to-r ${modeGradient}`}
            style={{
              left: current.mode === 'first' ? 0 : 'auto',
              right: current.mode === 'last' ? 0 : 'auto',
              width: '28%',
            }}
          />
        </div>
      </div>

      {/* Choice grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-8 w-full max-w-xs">
        {choices.map((phoneme, i) => {
          const isAnswer = phoneme === answer
          const isPicked = phoneme === picked
          const showCorrect = picked !== null && isAnswer
          const showWrong = isPicked && !isAnswer && wrong

          let bg = 'bg-white border-ink/10 hover:border-ink/25'
          let textColor = 'text-ink'
          if (showCorrect) { bg = 'bg-mint/20 border-mint'; textColor = 'text-mint' }
          if (showWrong) { bg = 'bg-coral/15 border-coral'; textColor = 'text-coral' }
          if (isPicked && isAnswer) { bg = 'bg-mint/20 border-mint'; textColor = 'text-mint' }

          return (
            <motion.button
              key={phoneme}
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: showWrong ? [1, 0.95, 1.02, 1] : showCorrect ? [1, 1.08, 1] : 1,
              }}
              transition={{ delay: i * 0.06, duration: 0.3 }}
              onClick={() => handlePick(phoneme)}
              disabled={picked !== null}
              className={`relative h-20 sm:h-24 rounded-2xl border-2 shadow-md
                flex flex-col items-center justify-center gap-1
                font-display font-700 transition-all cursor-pointer
                disabled:cursor-default ${bg} ${textColor}`}
            >
              <span className="text-3xl sm:text-4xl">/{phoneme}/</span>
              {showCorrect && (
                <motion.span
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-mint text-white
                    flex items-center justify-center text-sm shadow-md"
                >
                  ✓
                </motion.span>
              )}
              {showWrong && (
                <motion.span
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-coral text-white
                    flex items-center justify-center text-sm shadow-md"
                >
                  ✗
                </motion.span>
              )}
            </motion.button>
          )
        })}
      </div>

      {/* Next button */}
      <div className="h-14 flex items-center">
        <AnimatePresence>
          {picked !== null && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <ActionButton onClick={next} gradient="from-mint to-sky">Next word →</ActionButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Confetti show={correct} count={12} />
    </div>
  )
}
