import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { shuffle, TILE_COLORS } from '../../lib/data'
import { Confetti, Prompt, ScorePill, ActionButton, SpeakButton } from '../shared'

const EXTRA = ['b', 'm', 's', 't', 'p', 'd', 'g', 'n', 'r', 'l', 'k', 'f']

function pointFromEvent(e, info) {
  if (e && typeof e.clientX === 'number') return { x: e.clientX, y: e.clientY }
  if (e && e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
  return { x: info.point.x - window.scrollX, y: info.point.y - window.scrollY }
}

function buildPool(word) {
  const chars = word.split('')
  const distractors = shuffle(EXTRA.filter(c => !chars.includes(c))).slice(0, Math.min(3, 7 - chars.length))
  return shuffle([...chars, ...distractors]).map((char, i) => ({ id: `t${i}`, char }))
}

/**
 * Build a target word from letter tiles by tap or drag.
 * Remount per word via key in parent.
 */
export default function TileBuilder({ prompt, target, hint, speakText, onSpeak, onNext, score, total }) {
  const pool0 = useMemo(() => buildPool(target), [target])
  const [pool, setPool] = useState(pool0)
  const [slots, setSlots] = useState(() => target.split('').map(() => null))
  const [checked, setChecked] = useState(null)
  const [confetti, setConfetti] = useState(false)

  const filled = slots.every(s => s)

  const placeInSlot = (tile, slotIdx) => {
    if (slots[slotIdx]) return
    setSlots(prev => prev.map((s, i) => (i === slotIdx ? tile : s)))
    setPool(prev => prev.filter(t => t.id !== tile.id))
    setChecked(null)
  }
  const tapPlace = (tile) => {
    const idx = slots.findIndex(s => !s)
    if (idx >= 0) placeInSlot(tile, idx)
  }
  const removeFromSlot = (slotIdx) => {
    const tile = slots[slotIdx]
    if (!tile) return
    setSlots(prev => prev.map((s, i) => (i === slotIdx ? null : s)))
    setPool(prev => [...prev, tile])
    setChecked(null)
  }
  const handleDrop = (tile, e, info) => {
    const p = pointFromEvent(e, info)
    const slotEl = [...document.querySelectorAll('[data-slot]')].find(el => {
      const r = el.getBoundingClientRect()
      return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
    })
    if (slotEl) placeInSlot(tile, Number(slotEl.dataset.slot))
  }
  const check = () => {
    if (slots.map(s => s.char).join('') === target) {
      setChecked('right'); setConfetti(true); setTimeout(() => setConfetti(false), 1100)
    } else setChecked('wrong')
  }

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-5 relative select-none overflow-hidden">
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10">
        <ScorePill value={`${score}${total ? '/' + total : ''}`} />
      </div>

      <Prompt>{prompt}</Prompt>

      <div className="mb-5 h-24 flex items-center justify-center">
        {speakText ? (
          <SpeakButton text={speakText} size="lg" label="Hear the word" onClick={onSpeak} />
        ) : hint?.emoji ? (
          <motion.div key={target} initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260 }} className="text-6xl drop-shadow-lg">{hint.emoji}</motion.div>
        ) : null}
      </div>

      <div className="flex gap-2 sm:gap-3 mb-8">
        {slots.map((s, i) => {
          const wrong = checked === 'wrong' && s && s.char !== target[i]
          const right = checked === 'right'
          return (
            <motion.button
              key={i} data-slot={i} onClick={() => removeFromSlot(i)}
              animate={checked === 'wrong' ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              className={`w-14 h-16 sm:w-16 sm:h-20 rounded-2xl border-2 flex items-center justify-center
                font-display text-3xl sm:text-4xl font-700 transition-colors
                ${s ? 'border-transparent text-white' : 'border-dashed border-ink/20 bg-white text-ink'}
                ${s && !wrong && !right ? TILE_COLORS[i % TILE_COLORS.length] : ''}
                ${wrong ? 'bg-red-500' : ''} ${right ? 'bg-mint' : ''}`}
            >
              {s?.char}
            </motion.button>
          )
        })}
      </div>

      <div className="h-12 mb-4 flex items-center">
        <AnimatePresence mode="wait">
          {checked === 'right' ? (
            <motion.div key="next" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <ActionButton onClick={onNext} gradient="from-mint to-sky">Next →</ActionButton>
            </motion.div>
          ) : filled ? (
            <motion.div key="check" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <ActionButton onClick={check}>Check it!</ActionButton>
            </motion.div>
          ) : (
            <motion.span key="hint" className="text-ink-soft/80 text-sm font-display font-600">
              Tap or drag letters into the boxes
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap gap-2.5 justify-center max-w-xl mt-auto pb-2">
        <AnimatePresence>
          {pool.map(tile => (
            <motion.button
              key={tile.id}
              layout drag dragSnapToOrigin dragElastic={0.2}
              whileDrag={{ scale: 1.15, zIndex: 50 }}
              onDragEnd={(e, info) => handleDrop(tile, e, info)}
              onClick={() => tapPlace(tile)}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
              whileHover={{ y: -3 }}
              className="w-12 h-14 sm:w-14 sm:h-16 rounded-2xl bg-white border-2 border-ink/10 shadow-lg
                flex items-center justify-center font-display text-2xl sm:text-3xl font-700 text-ink
                cursor-grab touch-none active:cursor-grabbing"
            >
              {tile.char}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      <Confetti show={confetti} />
    </div>
  )
}
