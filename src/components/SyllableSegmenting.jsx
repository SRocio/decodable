import { useMemo, useState, Fragment } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SYLLABLE_WORDS, poolFor, shuffle, speak, TILE_COLORS } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti, SpeakButton } from './shared'

// Build cut positions from syllable parts
function cutPositions(parts) {
  const cuts = []
  let pos = 0
  for (let i = 0; i < parts.length - 1; i++) {
    pos += parts[i].length
    cuts.push(pos)
  }
  return cuts
}

const RULES = [
  {
    title: 'Every syllable needs a vowel',
    detail: 'Count the vowels (a, e, i, o, u) — that tells you roughly how many syllables.',
    example: '"rabbit" → a, i → 2 syllables',
  },
  {
    title: 'Split between two consonants',
    detail: 'When two consonants sit between vowels (VC/CV), divide between them.',
    example: 'rab·bit, nap·kin, bas·ket',
  },
  {
    title: 'Keep blends & digraphs together',
    detail: 'Don\'t split ch, sh, th, ck, or blends like tr, bl, str — they stick together.',
    example: 'rock·et (not roc·ket), a·gree (not ag·ree)',
  },
  {
    title: 'One consonant? Try open first',
    detail: 'If only one consonant is between vowels, try putting it with the next syllable (V/CV) to make the first syllable open (long vowel).',
    example: 'ro·bot, mu·sic, tu·lip',
  },
  {
    title: 'Doesn\'t sound right? Try closed',
    detail: 'If the open split sounds wrong, move the consonant back (VC/V) to close the first syllable (short vowel).',
    example: 'rob·in, cam·el, vis·it',
  },
  {
    title: 'Consonant-le gets the consonant',
    detail: 'If the word ends in consonant + le, that consonant goes with the -le to make the last syllable.',
    example: 'ta·ble, pur·ple, sim·ple',
  },
]

function RulesPanel({ open, onToggle }) {
  return (
    <>
      {/* Toggle button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onToggle}
        className="absolute top-3 left-3 sm:top-4 sm:left-5 z-20 flex items-center gap-1.5
          bg-white border border-ink/10 rounded-full px-3 py-1.5 shadow-sm
          text-ink-soft hover:text-ink cursor-pointer font-display font-700 text-sm transition-colors"
      >
        <span className="text-base">📖</span>
        <span className="hidden sm:inline">Rules</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-xs">
          ▼
        </motion.span>
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="absolute top-14 left-3 sm:left-5 z-20 w-[300px] sm:w-[340px] max-h-[calc(100%-80px)]
              overflow-y-auto bg-white rounded-2xl border border-ink/10 shadow-xl"
          >
            <div className="p-4 sm:p-5">
              <h3 className="font-display font-700 text-ink text-base mb-4 flex items-center gap-2">
                <span>✂️</span> Syllable Division Rules
              </h3>
              <ol className="space-y-4">
                {RULES.map((rule, i) => (
                  <li key={i} className="relative pl-7">
                    <span className="absolute left-0 top-0.5 w-5 h-5 rounded-full bg-gradient-to-br from-grape to-ocean
                      flex items-center justify-center text-white text-xs font-700 font-display shadow-sm">
                      {i + 1}
                    </span>
                    <div className="font-display font-700 text-ink text-sm leading-snug mb-0.5">
                      {rule.title}
                    </div>
                    <div className="text-ink-soft text-xs font-body leading-relaxed mb-1">
                      {rule.detail}
                    </div>
                    <div className="text-grape font-display font-600 text-xs bg-grape/8 rounded-lg px-2 py-1 inline-block">
                      {rule.example}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop to close on tap outside */}
      {open && (
        <div className="absolute inset-0 z-10" onClick={onToggle} />
      )}
    </>
  )
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u'])

export default function SyllableSegmenting({ levels, weighted }) {
  const queue = useMemo(() => {
    const pool = poolFor(SYLLABLE_WORDS, levels, weighted).filter(w => w.parts.length >= 2)
    const seen = new Set()
    const unique = pool.filter(w => { if (seen.has(w.word)) return false; seen.add(w.word); return true })
    return shuffle(unique)
  }, [levels, weighted])

  const [idx, setIdx] = useState(0)
  const [cuts, setCuts] = useState([])
  const [vowelMarks, setVowelMarks] = useState(new Set())
  const [solved, setSolved] = useState(false)
  const [wrong, setWrong] = useState(false)
  const [hintShown, setHintShown] = useState(false)
  const [score, setScore] = useState(0)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [vowelMode, setVowelMode] = useState(false)

  const current = queue[idx % queue.length]
  const letters = current.word.split('')
  const target = cutPositions(current.parts)

  const toggleCut = (pos) => {
    if (solved || vowelMode) return
    setWrong(false)
    setCuts(c => (c.includes(pos) ? c.filter(x => x !== pos) : [...c, pos]))
  }

  const toggleVowel = (i) => {
    if (solved) return
    setVowelMarks(prev => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i); else next.add(i)
      return next
    })
  }

  const check = () => {
    const a = [...cuts].sort((x, y) => x - y).join(',')
    const b = [...target].sort((x, y) => x - y).join(',')
    if (a === b) {
      setSolved(true)
      setScore(s => s + 1)
      setTimeout(() => speak(current.word), 150)
    } else {
      setWrong(true)
      setHintShown(true)
      setTimeout(() => setWrong(false), 500)
    }
  }

  const next = () => {
    setIdx(i => i + 1)
    setCuts([])
    setVowelMarks(new Set())
    setSolved(false)
    setWrong(false)
    setHintShown(false)
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative select-none overflow-hidden">
      <RulesPanel open={rulesOpen} onToggle={() => setRulesOpen(o => !o)} />

      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10">
        <ScorePill icon="✂️" value={score} />
      </div>

      <Prompt>
        {solved
          ? `${current.parts.length} syllable${current.parts.length > 1 ? 's' : ''}!`
          : vowelMode
            ? 'Tap the vowels to mark them with v'
            : 'Tap between the letters to split the syllables'}
      </Prompt>

      {/* Hear the word */}
      <div className="mb-6 flex items-center gap-3">
        <SpeakButton text={current.word} />
        <span className="font-display text-3xl sm:text-4xl font-700 text-ink">{current.word}</span>
      </div>

      {/* Vowel toggle */}
      <div className="mb-3 flex justify-center">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setVowelMode(v => !v)}
          className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 border shadow-sm
            cursor-pointer font-display font-700 text-sm transition-all
            ${vowelMode
              ? 'bg-grape text-white border-grape shadow-grape/30'
              : 'bg-white text-ink-soft border-ink/10 hover:text-ink'}`}
        >
          <span className="text-base font-800">v</span>
          <span>{vowelMode ? 'Marking vowels' : 'Mark vowels'}</span>
        </motion.button>
      </div>

      {/* Letter tiles with cuttable gaps */}
      <div className="h-40 flex items-center justify-center mb-4">
        {!solved ? (
          <motion.div
            animate={wrong ? { x: [0, -8, 8, -6, 6, 0] } : {}}
            transition={{ duration: 0.5 }}
            className="flex items-center"
          >
            {letters.map((l, i) => {
              const isMarkedVowel = vowelMarks.has(i)
              const isActualVowel = VOWELS.has(l.toLowerCase())
              return (
                <Fragment key={i}>
                  <div className="flex flex-col items-center">
                    <button
                      onClick={() => vowelMode && toggleVowel(i)}
                      className={`w-12 h-16 sm:w-14 sm:h-20 rounded-xl border-2 shadow-md
                        flex items-center justify-center font-display text-2xl sm:text-3xl font-700 transition-all
                        ${vowelMode ? 'cursor-pointer' : 'cursor-default'}
                        ${isMarkedVowel
                          ? 'bg-grape/10 border-grape/50 text-grape'
                          : 'bg-white border-ink/10 text-ink'}
                        ${vowelMode && isActualVowel && !isMarkedVowel ? 'hover:border-grape/30' : ''}`}
                    >
                      {l}
                    </button>
                    <div className="h-5 flex items-center justify-center">
                      <AnimatePresence>
                        {isMarkedVowel && (
                          <motion.span
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            className="font-display font-800 text-grape text-xs"
                          >
                            v
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  {i < letters.length - 1 && (
                    <button
                      onClick={() => toggleCut(i + 1)}
                      className={`h-20 flex items-center justify-center group
                        ${vowelMode ? 'pointer-events-none' : 'cursor-pointer'}`}
                      style={{ width: cuts.includes(i + 1) ? 28 : 14, transition: 'width 0.2s' }}
                      aria-label="cut here"
                    >
                      {cuts.includes(i + 1) ? (
                        <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
                          className="w-1.5 h-14 rounded-full bg-gradient-to-b from-coral to-grape" />
                      ) : (
                        <div className={`w-0.5 h-10 rounded-full border-l-2 border-dashed
                          ${vowelMode ? 'border-ink/10' : 'border-ink/20 group-hover:border-grape/60'}`} />
                      )}
                    </button>
                  )}
                </Fragment>
              )
            })}
          </motion.div>
        ) : (
          <motion.div className="flex gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {current.parts.map((p, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, y: 20 }} animate={{ scale: 1, y: [20, -8, 0] }}
                transition={{ delay: i * 0.15, type: 'spring', stiffness: 300 }}
                className={`px-5 py-4 rounded-2xl ${TILE_COLORS[i % TILE_COLORS.length]} text-white
                  font-display text-2xl sm:text-3xl font-700 shadow-lg`}
              >
                {p}
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      {/* Hint */}
      {hintShown && !solved && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="text-ink-soft font-display font-600 text-sm mb-3">
          Hint: this word has {current.parts.length} syllable{current.parts.length > 1 ? 's' : ''}
        </motion.p>
      )}

      {/* Action buttons */}
      <div className="h-14 flex items-center gap-3">
        {!solved ? (
          <ActionButton onClick={check} disabled={cuts.length === 0}>Split it!</ActionButton>
        ) : (
          <ActionButton onClick={next} gradient="from-mint to-sky">Next word →</ActionButton>
        )}
      </div>

      <Confetti show={solved} count={16} />
    </div>
  )
}
