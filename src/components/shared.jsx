import { motion, AnimatePresence } from 'framer-motion'
import { TILE_COLORS, speak } from '../lib/data'

// Burst of confetti from center
export function Confetti({ show, count = 22 }) {
  return (
    <AnimatePresence>
      {show && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
          {Array.from({ length: count }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ left: '50%', top: '45%', scale: 0, opacity: 1 }}
              animate={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                scale: [0, 1.4, 0],
                opacity: [1, 1, 0],
                rotate: Math.random() * 720,
              }}
              transition={{ duration: 1 + Math.random() * 0.6, delay: Math.random() * 0.2, ease: 'easeOut' }}
              className={`absolute w-3 h-3 rounded-sm ${TILE_COLORS[i % TILE_COLORS.length]}`}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  )
}

// Instruction / prompt line at top of a tool
export function Prompt({ children, tone = 'go' }) {
  return (
    <motion.p
      key={tone}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-ink-soft text-lg sm:text-xl mb-6 font-display font-700 text-center px-4"
    >
      {children}
    </motion.p>
  )
}

// Score / progress pill
export function ScorePill({ icon = '⭐', value }) {
  return (
    <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 border border-ink/10 shadow-sm">
      <span className="text-lg">{icon}</span>
      <span className="font-display font-700 text-ink tabular-nums">{value}</span>
    </div>
  )
}

// Round speaker button (Web Speech API)
export function SpeakButton({ text, size = 'md', label, onClick }) {
  const dim = size === 'lg' ? 'w-20 h-20 text-3xl' : 'w-12 h-12 text-xl'
  return (
    <motion.button
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      animate={size === 'lg' ? { scale: [1, 1.05, 1] } : {}}
      transition={size === 'lg' ? { duration: 1.8, repeat: Infinity } : {}}
      onClick={onClick || (() => speak(text))}
      className={`${dim} rounded-full bg-gradient-to-br from-sky to-ocean flex items-center justify-center
        shadow-lg shadow-sky/40 cursor-pointer text-white shrink-0`}
      aria-label={label || 'Say it'}
    >
      🔊
    </motion.button>
  )
}

// Rounded gradient action button
export function ActionButton({ children, onClick, gradient = 'from-coral to-blush', disabled, className = '' }) {
  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.05 }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      onClick={onClick}
      disabled={disabled}
      className={`px-7 py-3 bg-gradient-to-r ${gradient} rounded-full font-display font-700 text-white
        text-lg shadow-lg cursor-pointer hover:shadow-xl transition-shadow
        disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none ${className}`}
    >
      {children}
    </motion.button>
  )
}

// Full celebration overlay when a round is finished
export function RoundComplete({ show, score, total, onReplay, message = 'Round complete!' }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-40 flex items-center justify-center bg-cream/70 backdrop-blur-sm px-6"
        >
          <motion.div
            initial={{ scale: 0.7, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="bg-white border-2 border-ink/5 rounded-[2rem] p-8 sm:p-10 text-center max-w-sm w-full shadow-2xl"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1, rotate: [0, -12, 12, 0] }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 260 }}
              className="text-6xl mb-4"
            >
              🎉
            </motion.div>
            <h3 className="font-display text-2xl font-800 text-ink mb-1">{message}</h3>
            {typeof score === 'number' && (
              <p className="text-ink-soft mb-6 font-display font-600">
                You got <span className="text-grape font-800">{score}</span>
                {typeof total === 'number' && <> of {total}</>}!
              </p>
            )}
            <ActionButton onClick={onReplay} gradient="from-sky to-ocean">Play again →</ActionButton>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
