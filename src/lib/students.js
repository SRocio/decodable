import { useState, useEffect, useCallback } from 'react'

const KEY = 'decodable.students.v1'
const AVATARS = ['🦊', '🐢', '🐬', '🦁', '🐧', '🦋', '🐙', '🦉', '🐝', '🦄', '🐠', '🦖']
const AVATAR_BG = ['bg-coral', 'bg-sky', 'bg-grape', 'bg-mint', 'bg-tangerine', 'bg-ocean']

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}
function save(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* ignore */ }
}

export function useStudents() {
  const [students, setStudents] = useState(load)

  useEffect(() => { save(students) }, [students])

  const addStudent = useCallback((name, level) => {
    const i = load().length
    const student = {
      id: `s_${Date.now()}`,
      name: name.trim() || 'New Student',
      level,
      avatar: AVATARS[i % AVATARS.length],
      bg: AVATAR_BG[i % AVATAR_BG.length],
      created: Date.now(),
    }
    setStudents(prev => [...prev, student])
    return student
  }, [])

  const updateStudent = useCallback((id, patch) => {
    setStudents(prev => prev.map(s => (s.id === id ? { ...s, ...patch } : s)))
  }, [])

  const removeStudent = useCallback((id) => {
    setStudents(prev => prev.filter(s => s.id !== id))
  }, [])

  return { students, addStudent, updateStudent, removeStudent }
}
