import { useState, useRef, useLayoutEffect } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from 'framer-motion'
import { TILE_COLORS, shuffle, blendTagsForLevels } from '../lib/data'
import { Prompt, ScorePill, ActionButton, Confetti } from './shared'

const WORD_BANK = [
  { word: 'cat', sounds: ['c', 'a', 't'], tags: ['short-a'] },
  { word: 'bat', sounds: ['b', 'a', 't'], tags: ['short-a'] },
  { word: 'map', sounds: ['m', 'a', 'p'], tags: ['short-a'] },
  { word: 'ran', sounds: ['r', 'a', 'n'], tags: ['short-a'] },
  { word: 'sad', sounds: ['s', 'a', 'd'], tags: ['short-a'] },
  { word: 'bag', sounds: ['b', 'a', 'g'], tags: ['short-a'] },
  { word: 'ham', sounds: ['h', 'a', 'm'], tags: ['short-a'] },
  { word: 'tap', sounds: ['t', 'a', 'p'], tags: ['short-a'] },
  { word: 'pig', sounds: ['p', 'i', 'g'], tags: ['short-i'] },
  { word: 'sit', sounds: ['s', 'i', 't'], tags: ['short-i'] },
  { word: 'win', sounds: ['w', 'i', 'n'], tags: ['short-i'] },
  { word: 'lip', sounds: ['l', 'i', 'p'], tags: ['short-i'] },
  { word: 'dig', sounds: ['d', 'i', 'g'], tags: ['short-i'] },
  { word: 'fin', sounds: ['f', 'i', 'n'], tags: ['short-i'] },
  { word: 'dog', sounds: ['d', 'o', 'g'], tags: ['short-o'] },
  { word: 'pot', sounds: ['p', 'o', 't'], tags: ['short-o'] },
  { word: 'hop', sounds: ['h', 'o', 'p'], tags: ['short-o'] },
  { word: 'mop', sounds: ['m', 'o', 'p'], tags: ['short-o'] },
  { word: 'top', sounds: ['t', 'o', 'p'], tags: ['short-o'] },
  { word: 'bug', sounds: ['b', 'u', 'g'], tags: ['short-u'] },
  { word: 'sun', sounds: ['s', 'u', 'n'], tags: ['short-u'] },
  { word: 'cup', sounds: ['c', 'u', 'p'], tags: ['short-u'] },
  { word: 'run', sounds: ['r', 'u', 'n'], tags: ['short-u'] },
  { word: 'mud', sounds: ['m', 'u', 'd'], tags: ['short-u'] },
  { word: 'bed', sounds: ['b', 'e', 'd'], tags: ['short-e'] },
  { word: 'pen', sounds: ['p', 'e', 'n'], tags: ['short-e'] },
  { word: 'red', sounds: ['r', 'e', 'd'], tags: ['short-e'] },
  { word: 'net', sounds: ['n', 'e', 't'], tags: ['short-e'] },
  { word: 'leg', sounds: ['l', 'e', 'g'], tags: ['short-e'] },
  // digraphs
  { word: 'ship', sounds: ['sh', 'i', 'p'], tags: ['sh'] },
  { word: 'shop', sounds: ['sh', 'o', 'p'], tags: ['sh'] },
  { word: 'fish', sounds: ['f', 'i', 'sh'], tags: ['sh'] },
  { word: 'cash', sounds: ['c', 'a', 'sh'], tags: ['sh'] },
  { word: 'chip', sounds: ['ch', 'i', 'p'], tags: ['ch'] },
  { word: 'chat', sounds: ['ch', 'a', 't'], tags: ['ch'] },
  { word: 'chin', sounds: ['ch', 'i', 'n'], tags: ['ch'] },
  { word: 'much', sounds: ['m', 'u', 'ch'], tags: ['ch'] },
  { word: 'thin', sounds: ['th', 'i', 'n'], tags: ['th'] },
  { word: 'that', sounds: ['th', 'a', 't'], tags: ['th'] },
  { word: 'bath', sounds: ['b', 'a', 'th'], tags: ['th'] },
  { word: 'duck', sounds: ['d', 'u', 'ck'], tags: ['ck'] },
  { word: 'back', sounds: ['b', 'a', 'ck'], tags: ['ck'] },
  { word: 'sick', sounds: ['s', 'i', 'ck'], tags: ['ck'] },
  { word: 'rock', sounds: ['r', 'o', 'ck'], tags: ['ck'] },
  { word: 'ring', sounds: ['r', 'i', 'ng'], tags: ['ng'] },
  { word: 'sing', sounds: ['s', 'i', 'ng'], tags: ['ng'] },
  { word: 'long', sounds: ['l', 'o', 'ng'], tags: ['ng'] },
  { word: 'whip', sounds: ['wh', 'i', 'p'], tags: ['wh'] },
  { word: 'when', sounds: ['wh', 'e', 'n'], tags: ['wh'] },
  // l-blends
  { word: 'clap', sounds: ['c', 'l', 'a', 'p'], tags: ['l-blend'] },
  { word: 'flag', sounds: ['f', 'l', 'a', 'g'], tags: ['l-blend'] },
  { word: 'slip', sounds: ['s', 'l', 'i', 'p'], tags: ['l-blend'] },
  { word: 'plan', sounds: ['p', 'l', 'a', 'n'], tags: ['l-blend'] },
  { word: 'glad', sounds: ['g', 'l', 'a', 'd'], tags: ['l-blend'] },
  { word: 'sled', sounds: ['s', 'l', 'e', 'd'], tags: ['l-blend'] },
  // r-blends
  { word: 'crab', sounds: ['c', 'r', 'a', 'b'], tags: ['r-blend'] },
  { word: 'drum', sounds: ['d', 'r', 'u', 'm'], tags: ['r-blend'] },
  { word: 'frog', sounds: ['f', 'r', 'o', 'g'], tags: ['r-blend'] },
  { word: 'grab', sounds: ['g', 'r', 'a', 'b'], tags: ['r-blend'] },
  { word: 'trip', sounds: ['t', 'r', 'i', 'p'], tags: ['r-blend'] },
  { word: 'drop', sounds: ['d', 'r', 'o', 'p'], tags: ['r-blend'] },
  // s-blends
  { word: 'stop', sounds: ['s', 't', 'o', 'p'], tags: ['s-blend'] },
  { word: 'spot', sounds: ['s', 'p', 'o', 't'], tags: ['s-blend'] },
  { word: 'step', sounds: ['s', 't', 'e', 'p'], tags: ['s-blend'] },
  { word: 'snap', sounds: ['s', 'n', 'a', 'p'], tags: ['s-blend'] },
  { word: 'spin', sounds: ['s', 'p', 'i', 'n'], tags: ['s-blend'] },
  { word: 'skip', sounds: ['s', 'k', 'i', 'p'], tags: ['s-blend'] },
  // final blends
  { word: 'hand', sounds: ['h', 'a', 'n', 'd'], tags: ['final-blend'] },
  { word: 'lamp', sounds: ['l', 'a', 'm', 'p'], tags: ['final-blend'] },
  { word: 'nest', sounds: ['n', 'e', 's', 't'], tags: ['final-blend'] },
  { word: 'jump', sounds: ['j', 'u', 'm', 'p'], tags: ['final-blend'] },
  { word: 'milk', sounds: ['m', 'i', 'l', 'k'], tags: ['final-blend'] },
  { word: 'belt', sounds: ['b', 'e', 'l', 't'], tags: ['final-blend'] },
  // ng / nk
  { word: 'ring', sounds: ['r', 'i', 'ng'], tags: ['ng'] },
  { word: 'sing', sounds: ['s', 'i', 'ng'], tags: ['ng'] },
  { word: 'long', sounds: ['l', 'o', 'ng'], tags: ['ng'] },
  { word: 'pink', sounds: ['p', 'i', 'nk'], tags: ['nk'] },
  { word: 'bank', sounds: ['b', 'a', 'nk'], tags: ['nk'] },
  { word: 'sunk', sounds: ['s', 'u', 'nk'], tags: ['nk'] },
  // magic-e
  { word: 'cake', sounds: ['c', 'a', 'k', 'e'], tags: ['magic-e'] },
  { word: 'bike', sounds: ['b', 'i', 'k', 'e'], tags: ['magic-e'] },
  { word: 'rope', sounds: ['r', 'o', 'p', 'e'], tags: ['magic-e'] },
  { word: 'cube', sounds: ['c', 'u', 'b', 'e'], tags: ['magic-e'] },
  { word: 'five', sounds: ['f', 'i', 'v', 'e'], tags: ['magic-e'] },
  { word: 'home', sounds: ['h', 'o', 'm', 'e'], tags: ['magic-e'] },
  // vowel teams
  { word: 'rain', sounds: ['r', 'ai', 'n'], tags: ['vowel-team'] },
  { word: 'boat', sounds: ['b', 'oa', 't'], tags: ['vowel-team'] },
  { word: 'feet', sounds: ['f', 'ee', 't'], tags: ['vowel-team'] },
  { word: 'seed', sounds: ['s', 'ee', 'd'], tags: ['vowel-team'] },
  { word: 'team', sounds: ['t', 'ea', 'm'], tags: ['vowel-team'] },
  { word: 'snow', sounds: ['s', 'n', 'ow'], tags: ['vowel-team-2'] },
  { word: 'coin', sounds: ['c', 'oi', 'n'], tags: ['vowel-team-2'] },
  { word: 'boil', sounds: ['b', 'oi', 'l'], tags: ['vowel-team-2'] },
  // r-controlled
  { word: 'car', sounds: ['c', 'ar'], tags: ['r-controlled'] },
  { word: 'star', sounds: ['s', 't', 'ar'], tags: ['r-controlled'] },
  { word: 'bird', sounds: ['b', 'ir', 'd'], tags: ['r-controlled'] },
  { word: 'fork', sounds: ['f', 'or', 'k'], tags: ['r-controlled'] },
  { word: 'corn', sounds: ['c', 'or', 'n'], tags: ['r-controlled'] },
  { word: 'turn', sounds: ['t', 'ur', 'n'], tags: ['r-controlled'] },
  { word: 'farm', sounds: ['f', 'ar', 'm'], tags: ['r-controlled'] },
  { word: 'dark', sounds: ['d', 'ar', 'k'], tags: ['r-controlled'] },
  { word: 'fern', sounds: ['f', 'er', 'n'], tags: ['r-controlled'] },
  { word: 'girl', sounds: ['g', 'ir', 'l'], tags: ['r-controlled'] },
  { word: 'surf', sounds: ['s', 'ur', 'f'], tags: ['r-controlled'] },
  // more final blends
  { word: 'mask', sounds: ['m', 'a', 's', 'k'], tags: ['final-blend'] },
  { word: 'fist', sounds: ['f', 'i', 's', 't'], tags: ['final-blend'] },
  { word: 'camp', sounds: ['c', 'a', 'm', 'p'], tags: ['final-blend'] },
  { word: 'gift', sounds: ['g', 'i', 'f', 't'], tags: ['final-blend'] },
  { word: 'vest', sounds: ['v', 'e', 's', 't'], tags: ['final-blend'] },
  // more magic-e
  { word: 'name', sounds: ['n', 'a', 'm', 'e'], tags: ['magic-e'] },
  { word: 'kite', sounds: ['k', 'i', 't', 'e'], tags: ['magic-e'] },
  { word: 'bone', sounds: ['b', 'o', 'n', 'e'], tags: ['magic-e'] },
  { word: 'mule', sounds: ['m', 'u', 'l', 'e'], tags: ['magic-e'] },
  { word: 'gate', sounds: ['g', 'a', 't', 'e'], tags: ['magic-e'] },
  { word: 'note', sounds: ['n', 'o', 't', 'e'], tags: ['magic-e'] },
  // more vowel teams
  { word: 'pay', sounds: ['p', 'ay'], tags: ['vowel-team'] },
  { word: 'play', sounds: ['p', 'l', 'ay'], tags: ['vowel-team'] },
  { word: 'read', sounds: ['r', 'ea', 'd'], tags: ['vowel-team'] },
  { word: 'meat', sounds: ['m', 'ea', 't'], tags: ['vowel-team'] },
  { word: 'goat', sounds: ['g', 'oa', 't'], tags: ['vowel-team'] },
  { word: 'tree', sounds: ['t', 'r', 'ee'], tags: ['vowel-team'] },
  // more vowel teams 2
  { word: 'cow', sounds: ['c', 'ow'], tags: ['vowel-team-2'] },
  { word: 'town', sounds: ['t', 'ow', 'n'], tags: ['vowel-team-2'] },
  { word: 'moon', sounds: ['m', 'oo', 'n'], tags: ['vowel-team-2'] },
  { word: 'boot', sounds: ['b', 'oo', 't'], tags: ['vowel-team-2'] },
  { word: 'toy', sounds: ['t', 'oy'], tags: ['vowel-team-2'] },
  { word: 'joy', sounds: ['j', 'oy'], tags: ['vowel-team-2'] },
]

const PHONEME_GROUPS = [
  {
    title: 'Short Vowels', accent: 'from-coral to-blush',
    items: [
      { tag: 'short-a', label: 'a', ex: 'cat' }, { tag: 'short-e', label: 'e', ex: 'bed' },
      { tag: 'short-i', label: 'i', ex: 'pig' }, { tag: 'short-o', label: 'o', ex: 'dog' },
      { tag: 'short-u', label: 'u', ex: 'sun' },
    ],
  },
  {
    title: 'Digraphs', accent: 'from-sky to-ocean',
    items: [
      { tag: 'sh', label: 'sh', ex: 'ship' }, { tag: 'ch', label: 'ch', ex: 'chip' },
      { tag: 'th', label: 'th', ex: 'thin' }, { tag: 'ck', label: 'ck', ex: 'duck' },
      { tag: 'ng', label: 'ng', ex: 'ring' }, { tag: 'wh', label: 'wh', ex: 'whip' },
    ],
  },
  {
    title: 'Blends', accent: 'from-grape to-ocean',
    items: [
      { tag: 'l-blend', label: 'l-blends', ex: 'flag' }, { tag: 'r-blend', label: 'r-blends', ex: 'frog' },
      { tag: 's-blend', label: 's-blends', ex: 'stop' }, { tag: 'final-blend', label: 'endings', ex: 'hand' },
    ],
  },
  {
    title: 'Endings', accent: 'from-mint to-sky',
    items: [
      { tag: 'ng', label: 'ng', ex: 'ring' }, { tag: 'nk', label: 'nk', ex: 'pink' },
    ],
  },
  {
    title: 'Magic-e & Teams', accent: 'from-grape to-blush',
    items: [
      { tag: 'magic-e', label: 'a–e', ex: 'cake' },
      { tag: 'vowel-team', label: 'ai ee oa', ex: 'rain' },
      { tag: 'vowel-team-2', label: 'ow oi', ex: 'snow' },
    ],
  },
  {
    title: 'R-Controlled', accent: 'from-tangerine to-coral',
    items: [
      { tag: 'r-controlled', label: 'ar or ir', ex: 'car' },
    ],
  },
]

const wordsForTags = (tags) => (tags.length === 0 ? [] : WORD_BANK.filter(w => w.tags.some(t => tags.includes(t))))

export default function BlendingDrills({ levels }) {
  const [mode, setMode] = useState('setup')
  const [selected, setSelected] = useState(() => blendTagsForLevels(levels))
  const [queue, setQueue] = useState([])
  const [queueIndex, setQueueIndex] = useState(0)
  const [score, setScore] = useState(0)

  const matchCount = wordsForTags(selected).length

  const toggleTag = (tag) => setSelected(prev => (prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]))

  const startDrill = () => {
    const words = shuffle(wordsForTags(selected))
    if (!words.length) return
    setQueue(words); setQueueIndex(0); setScore(0); setMode('drill')
  }

  if (mode === 'setup') {
    return (
      <SetupScreen groups={PHONEME_GROUPS} selected={selected} toggleTag={toggleTag}
        matchCount={matchCount} onStart={startDrill} onClear={() => setSelected([])} />
    )
  }
  return (
    <Drill queue={queue} queueIndex={queueIndex} setQueueIndex={setQueueIndex} setQueue={setQueue}
      score={score} setScore={setScore} onChangeSounds={() => setMode('setup')} />
  )
}

function SetupScreen({ groups, selected, toggleTag, matchCount, onStart, onClear }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="flex-1 flex flex-col items-center px-4 py-6 sm:py-8 overflow-y-auto">
      <div className="text-center mb-6 max-w-md">
        <h3 className="font-display text-2xl sm:text-3xl font-700 text-ink mb-1">Pick the sounds to practice</h3>
        <p className="text-ink-soft text-sm font-600">These start at your student's level — tweak as you like.</p>
      </div>

      <div className="w-full max-w-2xl space-y-6">
        {groups.map(group => (
          <div key={group.title}>
            <h4 className="font-display font-700 text-sm uppercase tracking-wider text-ink-soft mb-3">{group.title}</h4>
            <div className="flex flex-wrap gap-2.5">
              {group.items.map(item => {
                const on = selected.includes(item.tag)
                return (
                  <motion.button
                    key={item.tag}
                    whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }}
                    onClick={() => toggleTag(item.tag)}
                    className={`relative px-4 py-3 rounded-2xl border-2 cursor-pointer transition-all flex flex-col items-center min-w-[72px]
                      ${on ? `bg-gradient-to-br ${group.accent} border-transparent shadow-lg` : 'bg-white border-ink/10 hover:border-ink/25'}`}
                  >
                    <span className={`font-display text-xl font-700 ${on ? 'text-white' : 'text-ink'}`}>{item.label}</span>
                    <span className={`text-xs font-display ${on ? 'text-white/80' : 'text-ink-soft'}`}>{item.ex}</span>
                    {on && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white flex items-center justify-center text-ink text-xs font-700 shadow border border-ink/10">✓</motion.span>
                    )}
                  </motion.button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="sticky bottom-0 mt-8 w-full max-w-2xl flex items-center justify-between gap-4 bg-cream/85 backdrop-blur-sm py-4">
        <button onClick={onClear} disabled={selected.length === 0}
          className="text-ink-soft text-sm hover:text-ink transition-colors cursor-pointer font-display font-600 disabled:opacity-30">
          Clear all
        </button>
        <div className="flex items-center gap-4">
          <span className="text-ink-soft text-sm font-display font-600">{matchCount} {matchCount === 1 ? 'word' : 'words'}</span>
          <ActionButton onClick={onStart} disabled={selected.length === 0}>Start Drill →</ActionButton>
        </div>
      </div>
    </motion.div>
  )
}

// One sound tile — assembles into the word left-to-right as the slider moves
function Tile({ sound, color, spreadX, packedX, start, end, progress, blended }) {
  const x = useTransform(progress, [start, end], [spreadX, packedX], { clamp: true })
  return (
    <motion.div
      style={{ x }}
      animate={{ scale: blended ? 1.08 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      className={`absolute w-16 h-20 sm:w-20 sm:h-24 rounded-2xl ${color}
        flex items-center justify-center shadow-lg ${blended ? 'ring-4 ring-sunny/50' : ''}`}
    >
      <span className="font-display text-3xl sm:text-4xl font-700 text-white drop-shadow-md">{sound}</span>
    </motion.div>
  )
}

const TRACK_H = 64, THUMB = 52, PAD = 6

function Drill({ queue, queueIndex, setQueueIndex, setQueue, score, setScore, onChangeSounds }) {
  const [blended, setBlended] = useState(false)
  const [confetti, setConfetti] = useState(false)
  const [trackWidth, setTrackWidth] = useState(320)
  const trackRef = useRef(null)

  const thumbX = useMotionValue(0)
  const maxX = Math.max(trackWidth - THUMB - PAD * 2, 1)
  const progress = useTransform(thumbX, [0, maxX], [0, 1], { clamp: true })
  const fillWidth = useTransform(thumbX, [0, maxX], [THUMB + PAD * 2, trackWidth])
  const labelOpacity = useTransform(progress, [0, 0.4], [1, 0])

  const currentWord = queue[queueIndex]
  const n = currentWord?.sounds.length || 0
  const spreadGap = Math.min(118, 360 / Math.max(n, 1))
  const packGap = Math.min(72, 240 / Math.max(n, 1))

  useLayoutEffect(() => {
    const measure = () => { if (trackRef.current) setTrackWidth(trackRef.current.offsetWidth) }
    measure(); window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const finalize = () => {
    if (blended) return
    animate(thumbX, maxX, { type: 'spring', stiffness: 300, damping: 26 })
    setBlended(true); setConfetti(true); setScore(s => s + 1)
    setTimeout(() => setConfetti(false), 2000)
  }
  const handleDrag = () => { if (!blended && thumbX.get() >= maxX - 2) finalize() }
  const handleDragEnd = () => {
    if (blended) return
    if (thumbX.get() / maxX >= 0.82) finalize()
    else animate(thumbX, 0, { type: 'spring', stiffness: 300, damping: 30 })
  }
  const nextWord = () => {
    let ni = queueIndex + 1, nq = queue
    if (ni >= queue.length) { nq = shuffle(queue); ni = 0; setQueue(nq) }
    setQueueIndex(ni); setBlended(false); setConfetti(false); thumbX.set(0)
  }

  if (!currentWord) return null

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 relative select-none">
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6">
        <button onClick={onChangeSounds}
          className="flex items-center gap-1.5 bg-white rounded-full px-3.5 py-2 border border-ink/10 shadow-sm
            text-ink-soft hover:text-ink transition-colors cursor-pointer text-sm font-display font-700">
          <span>⚙</span> Sounds
        </button>
      </div>
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6"><ScorePill value={score} /></div>

      <Prompt tone={blended ? 'done' : 'go'}>
        {blended ? 'You blended it! 🎉' : 'Slide left → right to blend the sounds'}
      </Prompt>

      <div className="relative flex items-center justify-center h-32 sm:h-40 mb-8 w-full max-w-lg">
        {currentWord.sounds.map((sound, i) => {
          // Spread is centred; the word packs toward the RIGHTMOST tile's spot so
          // every tile slides rightward (left → right) as the slider moves right.
          const rightAnchor = ((n - 1) / 2) * spreadGap
          return (
            <Tile
              key={`${queueIndex}-${i}`}
              sound={sound}
              color={TILE_COLORS[i % TILE_COLORS.length]}
              spreadX={(i - (n - 1) / 2) * spreadGap}
              packedX={rightAnchor - (n - 1 - i) * packGap}
              start={i / n}
              end={(i + 1) / n}
              progress={progress}
              blended={blended}
            />
          )
        })}
      </div>

      {!blended && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mb-2">
          <div ref={trackRef} className="relative rounded-full bg-white border-2 border-ink/10 overflow-hidden shadow-sm" style={{ height: TRACK_H }}>
            <motion.div style={{ width: fillWidth }} className="absolute inset-y-0 left-0 bg-gradient-to-r from-coral/25 via-sky/25 to-grape/25" />
            <motion.div style={{ opacity: labelOpacity }} className="absolute inset-0 flex items-center justify-center pointer-events-none pl-12">
              <span className="font-display font-700 text-ink-soft text-sm sm:text-base">Slide to blend</span>
            </motion.div>
            <motion.div
              drag="x" dragConstraints={{ left: 0, right: maxX }} dragElastic={0.04} dragMomentum={false}
              onDrag={handleDrag} onDragEnd={handleDragEnd}
              style={{ x: thumbX, width: THUMB, height: THUMB, top: PAD, left: PAD }}
              animate={{ boxShadow: ['0 0 0 0 rgba(255,94,122,0.45)', '0 0 0 10px rgba(255,94,122,0)'] }}
              transition={{ boxShadow: { duration: 1.6, repeat: Infinity } }}
              whileTap={{ scale: 1.06 }}
              className="absolute rounded-full bg-gradient-to-br from-coral to-blush flex items-center justify-center cursor-grab active:cursor-grabbing shadow-lg touch-none"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-white">
                <path d="M8 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M14 6l4 6-4 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
              </svg>
            </motion.div>
          </div>
        </motion.div>
      )}

      <AnimatePresence>
        {blended && (
          <motion.div initial={{ opacity: 0, scale: 0.5, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }} className="mb-8">
            <div className="bg-gradient-to-r from-coral via-sky to-grape p-[3px] rounded-2xl shadow-lg">
              <div className="bg-white rounded-2xl px-10 py-5">
                <span className="font-display text-4xl sm:text-5xl font-700 bg-gradient-to-r from-coral via-sky to-grape bg-clip-text text-transparent">
                  {currentWord.word}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {blended && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ delay: 0.3 }}>
            <ActionButton onClick={nextWord} gradient="from-sky to-ocean">Next Word →</ActionButton>
          </motion.div>
        )}
      </AnimatePresence>

      <Confetti show={confetti} count={20} />
    </div>
  )
}
