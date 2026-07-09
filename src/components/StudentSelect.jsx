import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { skillByLevel, speak, listVoices, getVoiceURI, setVoiceURI } from '../lib/data'

function VoicePicker() {
  const [voices, setVoices] = useState(() => listVoices())
  const [uri, setUri] = useState(() => getVoiceURI())

  useEffect(() => {
    const update = () => setVoices(listVoices())
    update()
    const synth = window.speechSynthesis
    synth && synth.addEventListener('voiceschanged', update)
    return () => synth && synth.removeEventListener('voiceschanged', update)
  }, [])

  const change = (e) => {
    const val = e.target.value
    setUri(val)
    setVoiceURI(val)
    speak('Hi! This is my reading voice.')
  }

  if (!voices.length) return null
  return (
    <div className="mt-4 flex items-center justify-center gap-2">
      <span className="text-base">🔊</span>
      <select
        value={uri}
        onChange={change}
        className="bg-white border border-ink/15 rounded-full px-4 py-1.5 text-sm font-display font-600 text-ink
          shadow-sm cursor-pointer outline-none focus:border-grape/50 max-w-[260px]"
      >
        <option value="">Default voice</option>
        {voices.map(v => (
          <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>
        ))}
      </select>
    </div>
  )
}

export default function StudentSelect({ students, onPick, onCreate, onDrill, onEdit, onRemove }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="flex-1 flex flex-col items-center justify-center px-6 py-12"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <h1 className="font-display text-6xl sm:text-7xl font-700 tracking-tight mb-3">
          <span className="bg-gradient-to-r from-coral via-grape to-sky bg-clip-text text-transparent">
            Decodable
          </span>
        </h1>
        <p className="text-ink-soft text-lg sm:text-xl font-display font-600">
          Who's learning today?
        </p>
        <VoicePicker />
      </motion.div>

      {/* Quick Drill — pick any skills, no student needed */}
      <motion.button
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.03, y: -3 }} whileTap={{ scale: 0.98 }}
        onClick={onDrill}
        className="w-full max-w-2xl mb-5 rounded-[1.5rem] px-6 py-4 bg-gradient-to-r from-coral via-grape to-sky
          shadow-lg shadow-grape/25 cursor-pointer flex items-center justify-center gap-3"
      >
        <span className="text-3xl">🎯</span>
        <span className="text-left">
          <span className="block font-display font-700 text-white text-xl leading-tight">Let's Drill!</span>
          <span className="block text-white/85 text-sm font-display font-600">Pick any skills and practice just those</span>
        </span>
      </motion.button>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5 w-full max-w-2xl">
        {students.map((s, i) => {
          const skill = skillByLevel(s.level)
          return (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.05 * i, type: 'spring', stiffness: 300, damping: 22 }}
              className="relative group"
            >
              <motion.button
                whileHover={{ scale: 1.04, y: -4 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onPick(s)}
                className="w-full bg-white rounded-[1.75rem] p-5 border-2 border-ink/5 shadow-lg
                  hover:shadow-xl cursor-pointer flex flex-col items-center gap-2"
              >
                <div className={`w-20 h-20 rounded-full ${s.bg} flex items-center justify-center text-4xl shadow-md`}>
                  {s.avatar}
                </div>
                <div className="font-display font-700 text-ink text-lg leading-tight text-center">{s.name}</div>
                <div className="text-xs font-display font-600 text-ink-soft bg-cream rounded-full px-3 py-1">
                  {skill ? skill.label : 'Getting started'}
                </div>
              </motion.button>
              <button
                onClick={() => onEdit(s)}
                className="absolute -top-2 -left-2 w-7 h-7 rounded-full bg-white border border-ink/10 shadow
                  text-ink-soft hover:text-grape text-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Edit student"
              >
                ✏️
              </button>
              <button
                onClick={() => onRemove(s.id)}
                className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-white border border-ink/10 shadow
                  text-ink-soft hover:text-coral text-sm opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Remove student"
              >
                ✕
              </button>
            </motion.div>
          )
        })}

        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.05 * students.length, type: 'spring', stiffness: 300, damping: 22 }}
          whileHover={{ scale: 1.04, y: -4 }}
          whileTap={{ scale: 0.97 }}
          onClick={onCreate}
          className="bg-cream rounded-[1.75rem] p-5 border-2 border-dashed border-grape/40 cursor-pointer
            flex flex-col items-center justify-center gap-2 min-h-[164px] hover:border-grape/70 transition-colors"
        >
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-grape to-ocean flex items-center justify-center text-4xl text-white shadow-md">
            +
          </div>
          <div className="font-display font-700 text-ink">New Student</div>
        </motion.button>
      </div>
    </motion.div>
  )
}
