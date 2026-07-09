import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

import { useStudents } from './lib/students'
import { skillByLevel, range } from './lib/data'

import BlendingDrills from './components/BlendingDrills'
import SyllableClapping from './components/SyllableClapping'
import MorphemeBuilder from './components/MorphemeBuilder'
import SyllableTypeSorting from './components/SyllableTypeSorting'
import SyllableSegmenting from './components/SyllableSegmenting'
import Dictation from './components/Dictation'
import ErrorAnalysis from './components/ErrorAnalysis'
import TimedWordReading from './components/TimedWordReading'
import NonsenseWords from './components/NonsenseWords'
import MorphemeSorting from './components/MorphemeSorting'

import StudentSelect from './components/StudentSelect'
import ScopeSequence from './components/ScopeSequence'
import LetsDrill from './components/LetsDrill'

const CATEGORIES = [
  {
    id: 'pa', name: 'Phonemic Awareness', tag: 'Listen & hear sounds', accent: 'text-coral', gradient: 'from-coral to-blush',
    tools: [
      { id: 'syllable-clap', label: 'Syllable Clapping', icon: '👏', desc: 'Clap words into beats' },
    ],
  },
  {
    id: 'phonics', name: 'Phonics & Decoding', tag: 'Connect letters to sounds', accent: 'text-sky', gradient: 'from-sky to-ocean',
    tools: [
      { id: 'blend', label: 'Blending Drills', icon: '🔤', desc: 'Slide sounds into words' },
      { id: 'syllable-type', label: 'Syllable Types', icon: '🗂️', desc: 'Sort the 6 syllable types' },
      { id: 'syllable-segment', label: 'Syllable Segmenting', icon: '✂️', desc: 'Cut words into syllables' },
    ],
  },
  {
    id: 'spelling', name: 'Encoding & Spelling', tag: 'Turn sounds back into print', accent: 'text-grape', gradient: 'from-grape to-blush',
    tools: [
      { id: 'dictation', label: 'Dictation', icon: '🎧', desc: 'Hear it, then spell it' },
      { id: 'error', label: 'Error Analysis', icon: '🔍', desc: 'Find & fix the mistake' },
    ],
  },
  {
    id: 'fluency', name: 'Fluency', tag: 'Read smoothly & quickly', accent: 'text-tangerine', gradient: 'from-tangerine to-sunny',
    tools: [
      { id: 'timed', label: 'Timed Reading', icon: '⚡', desc: 'Flash & tap words' },
      { id: 'nonsense', label: 'Nonsense Words', icon: '👾', desc: 'Decode made-up words' },
    ],
  },
  {
    id: 'morphology', name: 'Morphology', tag: 'Build meaning from word parts', accent: 'text-mint', gradient: 'from-mint to-teal-500',
    tools: [
      { id: 'morpheme', label: 'Morpheme Sorting', icon: '🧩', desc: 'Prefix · root · suffix' },
      { id: 'morpheme-build', label: 'Word Building', icon: '🏗️', desc: 'Combine parts into real words' },
    ],
  },
]

const ALL_TOOLS = CATEGORIES.flatMap(c => c.tools.map(t => ({ ...t, category: c.name, accent: c.accent, gradient: c.gradient })))

const TOOL_COMPONENTS = {
  'blend': BlendingDrills, 'syllable-clap': SyllableClapping,
  'syllable-segment': SyllableSegmenting, 'syllable-type': SyllableTypeSorting,
  'dictation': Dictation, 'error': ErrorAnalysis, 'timed': TimedWordReading,
  'nonsense': NonsenseWords, 'morpheme': MorphemeSorting, 'morpheme-build': MorphemeBuilder,
}

export default function App() {
  const { students, addStudent, updateStudent, removeStudent } = useStudents()
  const [session, setSession] = useState(null) // { name, levels, avatar, bg, subtitle, weighted, isDrill }
  const [stage, setStage] = useState('select') // select | create | drill
  const [editing, setEditing] = useState(null) // student being edited
  const [tool, setTool] = useState(null)

  const startStudent = (s) => {
    const skill = skillByLevel(s.level)
    // Advanced students (level 14+) only get words from their tier onward,
    // so they aren't stuck reading "cat" and "pig" in every activity.
    const floor = s.level >= 22 ? 14 : s.level >= 14 ? 7 : 0
    setSession({ name: s.name, levels: range(floor, s.level), avatar: s.avatar, bg: s.bg, subtitle: skill ? skill.label : 'Starting out', weighted: true })
  }

  let screen
  if (session && tool) {
    screen = <ToolScreen key={tool} toolId={tool} session={session} onBack={() => setTool(null)} />
  } else if (session) {
    screen = <Home key="home" session={session} onSelect={setTool} onExit={() => { setSession(null); setStage('select') }} />
  } else if (editing) {
    screen = (
      <ScopeSequence key="edit" title={`Edit ${editing.name || 'Student'}`} ctaLabel="Save changes"
        initialName={editing.name} initialLevel={editing.level}
        onCancel={() => setEditing(null)}
        onSave={(name, lvl) => { updateStudent(editing.id, { name, level: lvl }); setEditing(null) }} />
    )
  } else if (stage === 'create') {
    screen = (
      <ScopeSequence key="create" onCancel={() => setStage('select')}
        onSave={(name, lvl) => { const s = addStudent(name, lvl); setStage('select'); startStudent(s) }} />
    )
  } else if (stage === 'drill') {
    screen = (
      <LetsDrill key="drill" onCancel={() => setStage('select')}
        onStart={(levels) => { setStage('select'); setSession({ name: 'Quick Drill', levels, avatar: '🎯', bg: 'bg-grape', subtitle: `${levels.length} ${levels.length === 1 ? 'skill' : 'skills'}`, weighted: false, isDrill: true }) }} />
    )
  } else {
    screen = (
      <StudentSelect key="select" students={students}
        onPick={startStudent} onCreate={() => setStage('create')} onDrill={() => setStage('drill')}
        onEdit={setEditing} onRemove={removeStudent} />
    )
  }

  return (
    <div className="min-h-dvh flex flex-col relative overflow-hidden">
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-15%] left-[-8%] w-[460px] h-[460px] rounded-full bg-coral/15 blur-[110px] animate-blob" />
        <div className="absolute top-[35%] right-[-10%] w-[420px] h-[420px] rounded-full bg-sky/15 blur-[110px] animate-blob-delay" />
        <div className="absolute bottom-[-12%] left-[28%] w-[440px] h-[440px] rounded-full bg-grape/12 blur-[110px] animate-blob-delay-2" />
      </div>
      <AnimatePresence mode="wait">{screen}</AnimatePresence>
    </div>
  )
}

function Home({ session, onSelect, onExit }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 sm:py-8"
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between mb-7">
        <button onClick={onExit} className="flex items-center gap-2 text-ink-soft hover:text-ink font-display font-700 cursor-pointer">
          <span className="text-lg">←</span> Home
        </button>
        <div className="flex items-center gap-3 bg-white rounded-full pl-2 pr-4 py-1.5 border border-ink/10 shadow-sm">
          <div className={`w-9 h-9 rounded-full ${session.bg} flex items-center justify-center text-xl`}>{session.avatar}</div>
          <div className="leading-tight">
            <div className="font-display font-700 text-ink text-sm">{session.name}</div>
            <div className="text-[11px] text-ink-soft font-display font-600">{session.subtitle}</div>
          </div>
        </div>
      </div>

      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="max-w-5xl mx-auto font-display text-3xl sm:text-4xl font-700 text-ink mb-7">
        {session.isDrill ? 'Quick Drill' : `Hi ${session.name}!`} <span className="text-ink-soft">Pick an activity</span> 🎈
      </motion.h1>

      <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {ALL_TOOLS.map((tool, i) => (
          <motion.button
            key={tool.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 + i * 0.035 }}
            whileHover={{ scale: 1.04, y: -5 }} whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(tool.id)}
            className="group relative rounded-[1.5rem] p-4 sm:p-5 bg-white border-2 border-ink/5
              cursor-pointer text-left overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300"
          >
            <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br ${tool.gradient}
              flex items-center justify-center text-3xl sm:text-4xl mb-3 shadow-lg`}>
              {tool.icon}
            </div>
            <h3 className="font-display text-base sm:text-lg font-700 text-ink leading-tight mb-0.5">{tool.label}</h3>
            <p className="text-ink-soft text-xs sm:text-sm leading-snug font-600">{tool.desc}</p>
            <span className={`mt-2 inline-block text-[10px] sm:text-xs font-display font-700 ${tool.accent}`}>{tool.category}</span>
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}

function ToolScreen({ toolId, session, onBack }) {
  const tool = ALL_TOOLS.find(t => t.id === toolId)
  const Component = TOOL_COMPONENTS[toolId]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3 }}
      className="flex-1 flex flex-col min-h-dvh"
    >
      <div className="flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-ink/10 shrink-0 bg-white/60">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onBack}
          className="w-10 h-10 rounded-xl bg-white border border-ink/10 flex items-center justify-center text-ink-soft hover:text-ink shadow-sm cursor-pointer shrink-0">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.button>
        <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${tool.gradient} flex items-center justify-center text-lg shrink-0`}>{tool.icon}</div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base sm:text-lg font-700 text-ink leading-tight truncate">{tool.label}</h2>
          <p className={`text-xs font-display font-600 ${tool.accent} truncate`}>{tool.category}</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-cream rounded-full pl-1.5 pr-3 py-1 border border-ink/10">
          <div className={`w-7 h-7 rounded-full ${session.bg} flex items-center justify-center text-base`}>{session.avatar}</div>
          <span className="text-xs font-display font-700 text-ink-soft">{session.subtitle}</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {Component && <Component levels={session.levels} weighted={session.weighted} />}
      </div>
    </motion.div>
  )
}
