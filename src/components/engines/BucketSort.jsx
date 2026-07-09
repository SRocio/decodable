import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Confetti, Prompt, ScorePill, RoundComplete } from '../shared'

// Static color class maps (Tailwind needs literal class strings)
const COLOR = {
  coral: { soft: 'bg-coral/10 border-coral/50', text: 'text-coral', chip: 'bg-coral' },
  sky: { soft: 'bg-sky/10 border-sky/50', text: 'text-sky', chip: 'bg-sky' },
  grape: { soft: 'bg-grape/10 border-grape/50', text: 'text-grape', chip: 'bg-grape' },
  mint: { soft: 'bg-mint/10 border-mint/50', text: 'text-mint', chip: 'bg-mint' },
  ocean: { soft: 'bg-ocean/10 border-ocean/50', text: 'text-ocean', chip: 'bg-ocean' },
  tangerine: { soft: 'bg-tangerine/10 border-tangerine/50', text: 'text-tangerine', chip: 'bg-tangerine' },
  blush: { soft: 'bg-blush/10 border-blush/50', text: 'text-blush', chip: 'bg-blush' },
}

function pointFromEvent(e, info) {
  if (e && typeof e.clientX === 'number') return { x: e.clientX, y: e.clientY }
  if (e && e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
  return { x: info.point.x - window.scrollX, y: info.point.y - window.scrollY }
}

function buildRound(makeRound) {
  const r = makeRound()
  return {
    buckets: r.buckets,
    items: r.items.map((it, i) => ({ ...it, id: `i${i}_${Math.random().toString(36).slice(2, 6)}` })),
  }
}

/**
 * Generic drag-into-bucket sorting game with fresh rounds.
 * @param prompt     instruction text
 * @param makeRound  () => ({ buckets:[{key,label,hint,color}], items:[{text,bucket}] })
 * @param columns    grid columns for buckets
 */
export default function BucketSort({ prompt, makeRound, columns }) {
  const [round, setRound] = useState(() => buildRound(makeRound))
  const [placed, setPlaced] = useState({})
  const [score, setScore] = useState(0)
  const [misses, setMisses] = useState(0)
  const [fx, setFx] = useState(null)
  const [confetti, setConfetti] = useState(false)

  const { buckets, items } = round
  const remaining = items.filter(it => !placed[it.id])
  const done = remaining.length === 0

  const flash = (key, type) => {
    setFx({ key, type })
    setTimeout(() => setFx(f => (f && f.key === key ? null : f)), 450)
  }

  const handleDrop = (item, e, info) => {
    const p = pointFromEvent(e, info)
    const bucketEl = [...document.querySelectorAll('[data-bucket]')].find(el => {
      const r = el.getBoundingClientRect()
      return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
    })
    const key = bucketEl?.dataset.bucket
    if (!key) return
    if (key === item.bucket) {
      setPlaced(prev => ({ ...prev, [item.id]: key }))
      setScore(s => s + 1)
      flash(key, 'good')
      setConfetti(true)
      setTimeout(() => setConfetti(false), 900)
    } else {
      setMisses(m => m + 1)
      flash(key, 'bad')
    }
  }

  const replay = () => {
    setRound(buildRound(makeRound))
    setPlaced({}); setScore(0); setMisses(0)
  }

  const gridCols = columns || (buckets.length <= 3 ? buckets.length : 3)

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-5 relative select-none overflow-hidden">
      <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-10">
        <ScorePill value={score} />
      </div>

      <Prompt>{prompt}</Prompt>

      <div className="w-full max-w-3xl grid gap-3 mb-5" style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}>
        {buckets.map(b => {
          const c = COLOR[b.color] || COLOR.sky
          const active = fx && fx.key === b.key
          const chips = items.filter(it => placed[it.id] === b.key)
          return (
            <motion.div
              key={b.key}
              data-bucket={b.key}
              animate={active ? (fx.type === 'good' ? { scale: [1, 1.06, 1] } : { x: [0, -7, 7, -5, 5, 0] }) : { scale: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              className={`rounded-3xl border-2 border-dashed ${c.soft} p-3 min-h-[120px] flex flex-col
                ${active && fx.type === 'bad' ? 'ring-4 ring-red-400/40' : ''}`}
            >
              <div className="text-center mb-2 pointer-events-none">
                <div className={`font-display font-700 text-sm sm:text-base ${c.text}`}>{b.label}</div>
                {b.hint && <div className="text-[10px] sm:text-xs text-ink-soft/70 leading-tight">{b.hint}</div>}
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center content-start pointer-events-none">
                <AnimatePresence>
                  {chips.map(it => (
                    <motion.span
                      key={it.id}
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      className={`${c.chip} text-white font-display font-700 text-sm rounded-xl px-2.5 py-1 shadow`}
                    >
                      {it.text}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-3 justify-center max-w-2xl mt-auto pb-2">
        <AnimatePresence>
          {remaining.map(it => (
            <motion.div
              key={it.id}
              drag dragSnapToOrigin dragElastic={0.2}
              whileDrag={{ scale: 1.12, zIndex: 50, cursor: 'grabbing' }}
              onDragEnd={(e, info) => handleDrop(it, e, info)}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
              className="bg-white border-2 border-ink/10 rounded-2xl px-4 py-3 shadow-lg cursor-grab
                font-display font-700 text-lg sm:text-xl text-ink touch-none active:shadow-2xl"
            >
              {it.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <Confetti show={confetti} count={14} />
      <RoundComplete
        show={done}
        score={score}
        total={items.length}
        message={misses === 0 ? 'Perfect sort! 🌟' : 'Round complete!'}
        onReplay={replay}
      />
    </div>
  )
}
