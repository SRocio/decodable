// ============================================================
// Decodable — Orton-Gillingham data, scope & sequence, helpers
// ============================================================

export const TILE_COLORS = ['bg-coral', 'bg-sky', 'bg-grape', 'bg-ocean', 'bg-mint', 'bg-tangerine']

export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const sample = (arr, n) => shuffle(arr).slice(0, n)
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

// ---------- Robust speech engine ----------
// Chrome's SpeechSynthesis wedges after ~15s or a few dozen calls.
// We work around this by: (1) cancelling + re-creating every time,
// (2) running a periodic resume() keepalive while speaking,
// (3) setting a watchdog timer that force-resets if onend never fires,
// (4) fully resetting the engine every 20 utterances.

function loadVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.getVoices()
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  loadVoices()
  window.speechSynthesis.onvoiceschanged = loadVoices
  const wake = () => { try { window.speechSynthesis.resume() } catch { /* ignore */ } }
  window.addEventListener('pointerdown', wake)
  window.addEventListener('keydown', wake)
}

// ---- optional voice preference (chosen by the tutor) ----
const VOICE_KEY = 'decodable.voiceURI'
let _voiceURI = ''
try { _voiceURI = localStorage.getItem(VOICE_KEY) || '' } catch { /* ignore */ }

export function getVoiceURI() { return _voiceURI }
export function setVoiceURI(uri) {
  _voiceURI = uri || ''
  try { uri ? localStorage.setItem(VOICE_KEY, uri) : localStorage.removeItem(VOICE_KEY) } catch { /* ignore */ }
}
// Curated list of natural-sounding voices (substring matches on name).
// Excludes novelty, accessibility, and robotic voices.
const GOOD_VOICES = [
  'samantha', 'karen', 'daniel', 'moira', 'tessa', 'rishi',  // macOS / iOS
  'allison', 'ava', 'susan', 'tom', 'kate', 'oliver',        // macOS premium
  'zoe', 'nicky', 'aaron', 'nathan', 'jamie', 'fiona',       // macOS premium
  'google us english', 'google uk english',                     // Chrome
  'microsoft zira', 'microsoft david', 'microsoft mark',       // Windows
  'microsoft jenny', 'microsoft aria', 'microsoft guy',        // Windows 11
  'microsoft sonia', 'microsoft ryan',                          // Windows UK
]

export function listVoices() {
  const all = window.speechSynthesis?.getVoices?.() || []
  const en = all.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'))
  // Filter to known-good voices
  const good = en.filter(v => {
    const name = v.name.toLowerCase()
    return GOOD_VOICES.some(g => name.includes(g))
  })
  return good.length ? good : en.slice(0, 6) // fallback: first 6 English voices
}
function chosenVoice() {
  if (!_voiceURI) return null
  return (window.speechSynthesis?.getVoices?.() || []).find(v => v.voiceURI === _voiceURI) || null
}

const _utterRefs = []
let _keepalive = null
let _watchdog = null
let _utterCount = 0

function startKeepalive() {
  if (_keepalive) return
  _keepalive = setInterval(() => {
    try {
      const synth = window.speechSynthesis
      if (synth) { synth.resume(); synth.pause(); synth.resume() }
    } catch { /* ignore */ }
  }, 3000)
}
function stopKeepalive() {
  if (_keepalive) { clearInterval(_keepalive); _keepalive = null }
  if (_watchdog) { clearTimeout(_watchdog); _watchdog = null }
}

function resetEngine() {
  try {
    const synth = window.speechSynthesis
    if (synth) { synth.cancel(); synth.resume() }
  } catch { /* ignore */ }
  _utterCount = 0
}

export function speak(text, onStatus) {
  const synth = typeof window !== 'undefined' && window.speechSynthesis
  if (!synth) { onStatus?.('no-speech-api'); return }

  // Every 20 utterances, do a full engine reset to prevent Chrome wedge
  _utterCount++
  if (_utterCount >= 20) resetEngine()

  try {
    stopKeepalive()
    synth.cancel()

    // Small delay after cancel lets Chrome's engine fully reset
    setTimeout(() => {
      try {
        synth.resume()
        const u = new SpeechSynthesisUtterance(String(text))
        const v = chosenVoice()
        if (v) u.voice = v
        u.rate = 0.85
        u.pitch = 1.05

        const cleanup = () => { stopKeepalive() }

        u.onstart = () => { onStatus?.('speaking') }
        u.onend = () => { cleanup(); onStatus?.('done') }
        u.onerror = (e) => {
          cleanup()
          // On error, try once more after a full reset
          if (e?.error !== 'interrupted') {
            onStatus?.('error:' + (e?.error || 'unknown'))
          }
        }

        _utterRefs.push(u)
        if (_utterRefs.length > 4) _utterRefs.shift()

        startKeepalive()
        synth.speak(u)
        synth.resume()

        // Watchdog: if onend hasn't fired in 8s, force-reset and report done
        _watchdog = setTimeout(() => {
          try { synth.cancel() } catch { /* ignore */ }
          cleanup()
          onStatus?.('done')
        }, 8000)

      } catch { stopKeepalive(); onStatus?.('throw') }
    }, 50)
  } catch { stopKeepalive(); onStatus?.('throw') }
}

// ---------- Phoneme pronunciation for TTS ----------
// SpeechSynthesis reads single letters as names ("see", "ay", "em").
// Map them to approximate phoneme sounds for TTS.
const PHONEME_TTS = {
  b: 'buh', c: 'kuh', d: 'duh', f: 'fff', g: 'guh', h: 'huh',
  j: 'juh', k: 'kuh', l: 'lll', m: 'mmm', n: 'nnn', p: 'puh',
  q: 'kwuh', r: 'rrr', s: 'sss', t: 'tuh', v: 'vvv', w: 'wuh',
  x: 'ks', y: 'yuh', z: 'zzz',
  // vowels — short sounds
  a: 'aah', e: 'eh', i: 'ih', o: 'ahh', u: 'uh',
  // digraphs & combos are fine as-is (sh, ch, th, etc.)
}

export function speakPhoneme(phoneme, onStatus) {
  const text = PHONEME_TTS[phoneme] || phoneme
  speak(text, onStatus)
}

// ============================================================
// OG SCOPE & SEQUENCE  (ordered skills; lvl = global order index)
// ============================================================
export const SCOPE_GROUPS = [
  {
    name: 'Closed Syllables (CVC)', color: 'coral',
    skills: [
      { id: 'short-a', label: 'Short a', ex: 'cat', lvl: 0 },
      { id: 'short-i', label: 'Short i', ex: 'pig', lvl: 1 },
      { id: 'short-o', label: 'Short o', ex: 'dog', lvl: 2 },
      { id: 'short-u', label: 'Short u', ex: 'sun', lvl: 3 },
      { id: 'short-e', label: 'Short e', ex: 'bed', lvl: 4 },
    ],
  },
  {
    name: 'Digraphs', color: 'sky',
    skills: [
      { id: 'digraphs-1', label: 'th · sh · ch', ex: 'ship', lvl: 5 },
      { id: 'digraphs-2', label: 'ck · tch · wh · ph', ex: 'duck', lvl: 6 },
    ],
  },
  {
    name: 'Blends', color: 'grape',
    skills: [
      { id: 'blends-initial', label: 'Beginning Blends', ex: 'frog · stop', lvl: 7 },
      { id: 'blends-final', label: 'Ending Blends', ex: 'hand · lamp', lvl: 8 },
    ],
  },
  {
    name: 'Glued Sounds', color: 'mint',
    skills: [
      { id: 'ng-nk', label: '-ng · -nk', ex: 'ring · pink', lvl: 9 },
      { id: 'all-old', label: '-all · -old · -ind', ex: 'ball · cold', lvl: 10 },
    ],
  },
  {
    name: 'Multisyllable (Closed)', color: 'tangerine',
    skills: [{ id: 'closed-2syl', label: 'Two-Syllable Closed', ex: 'napkin · rabbit', lvl: 11 }],
  },
  {
    name: 'Open & Y', color: 'ocean',
    skills: [
      { id: 'open-syl', label: 'Open Syllable', ex: 'go · hi', lvl: 12 },
      { id: 'y-vowel', label: 'Y as a Vowel', ex: 'candy · my', lvl: 13 },
    ],
  },
  {
    name: 'Magic-e', color: 'grape',
    skills: [{ id: 'magic-e', label: 'Magic-e (VCe)', ex: 'cake · bike', lvl: 14 }],
  },
  {
    name: 'Vowel Teams', color: 'mint',
    skills: [
      { id: 'teams-1', label: 'ai · ay · ee · oa · ea', ex: 'rain · boat', lvl: 15 },
      { id: 'teams-2', label: 'ow · oo · oi · oy', ex: 'snow · coin', lvl: 16 },
    ],
  },
  {
    name: 'R-Controlled', color: 'tangerine',
    skills: [{ id: 'r-controlled', label: 'ar · or · er · ir · ur', ex: 'car · bird', lvl: 17 }],
  },
  {
    name: 'Suffixes & Prefixes', color: 'coral',
    skills: [
      { id: 'plurals', label: 'Plurals -s · -es', ex: 'cats · boxes', lvl: 18 },
      { id: 'ed-ing', label: '-ed · -ing', ex: 'jumped · running', lvl: 19 },
      { id: 'suffixes', label: 'Suffixes', ex: 'helpful · slowly', lvl: 20 },
      { id: 'prefixes', label: 'Prefixes', ex: 'redo · unzip', lvl: 21 },
    ],
  },
  {
    name: 'Advanced', color: 'blush',
    skills: [
      { id: 'cons-le', label: 'Consonant-le', ex: 'table · apple', lvl: 22 },
      { id: 'soft-cg', label: 'Soft c & g', ex: 'city · cage', lvl: 23 },
      { id: 'r-controlled-2', label: 'More R-Controlled', ex: 'work · dear', lvl: 24 },
    ],
  },
  {
    name: 'Multisyllable & Latin', color: 'ocean',
    skills: [
      { id: 'multi-3', label: 'Three-Syllable Words', ex: 'fantastic · remember', lvl: 25 },
      { id: 'latin-tion', label: '-tion · -sion', ex: 'action · vision', lvl: 26 },
      { id: 'latin-cial', label: '-cial · -tial · -tious', ex: 'special · cautious', lvl: 27 },
      { id: 'latin-ture', label: '-ture · -sure', ex: 'picture · treasure', lvl: 28 },
    ],
  },
]

export const ALL_SKILLS = SCOPE_GROUPS.flatMap(g => g.skills.map(s => ({ ...s, group: g.name, color: g.color })))
export const MAX_LEVEL = Math.max(...ALL_SKILLS.map(s => s.lvl))
export const skillByLevel = (lvl) => ALL_SKILLS.find(s => s.lvl === lvl)

export function atLevels(items, levels) {
  if (!levels || !levels.length) return items
  const set = new Set(levels)
  const f = items.filter(i => set.has(i.lvl ?? 0))
  return f.length ? f : items
}

// Filtered pool, optionally weighted so HIGHER levels appear more often.
// Returns unique items only — weighting is done by biased sampling, not duplication.
export function poolFor(items, levels, weighted) {
  const f = atLevels(items, levels)
  if (!weighted || !levels || levels.length < 2 || !f.length) return f
  return f // weighting now handled at sample time via sampleWeighted
}

// Weighted sample without duplicates: higher-level items are more likely to be picked
export function sampleWeighted(items, n, levels) {
  if (!items.length) return []
  if (!levels || levels.length < 2) return sample(items, n)
  const max = Math.max(...levels), min = Math.min(...levels)
  if (max === min) return sample(items, n)
  // Build weighted entries
  const weighted = items.map(it => ({
    item: it,
    weight: 1 + 3 * (((it.lvl ?? 0) - min) / (max - min)),
  }))
  const picked = []
  const remaining = [...weighted]
  const count = Math.min(n, remaining.length)
  for (let k = 0; k < count; k++) {
    const totalWeight = remaining.reduce((s, e) => s + e.weight, 0)
    let r = Math.random() * totalWeight
    let idx = 0
    for (let j = 0; j < remaining.length; j++) {
      r -= remaining[j].weight
      if (r <= 0) { idx = j; break }
    }
    picked.push(remaining[idx].item)
    remaining.splice(idx, 1)
  }
  return picked
}

const LEVEL_BLEND_TAGS = {
  0: ['short-a'], 1: ['short-i'], 2: ['short-o'], 3: ['short-u'], 4: ['short-e'],
  5: ['sh', 'ch', 'th'], 6: ['ck', 'wh'], 7: ['l-blend', 'r-blend', 's-blend'],
  8: ['final-blend'], 9: ['ng', 'nk'], 14: ['magic-e'],
  15: ['vowel-team'], 16: ['vowel-team-2'], 17: ['r-controlled'],
}
export function blendTagsForLevels(levels) {
  const set = new Set()
  ;(levels || []).forEach(l => (LEVEL_BLEND_TAGS[l] || []).forEach(t => set.add(t)))
  return set.size ? [...set] : ['short-a']
}

// helper to build a leveled list quickly from "word,word,word" strings
const lv = (lvl, words) => words.split(/\s+/).filter(Boolean).map(w => ({ w, lvl }))

// ============================================================
// CONTENT
// ============================================================

// ---- Syllable clapping (count beats) ----
export const SYLLABLE_WORDS = [
  { word: 'cat', parts: ['cat'], lvl: 0 }, { word: 'map', parts: ['map'], lvl: 0 },
  { word: 'pig', parts: ['pig'], lvl: 1 }, { word: 'dog', parts: ['dog'], lvl: 2 },
  { word: 'sun', parts: ['sun'], lvl: 3 }, { word: 'bed', parts: ['bed'], lvl: 4 },
  { word: 'ship', parts: ['ship'], lvl: 5 }, { word: 'frog', parts: ['frog'], lvl: 7 },
  { word: 'napkin', parts: ['nap', 'kin'], lvl: 11 }, { word: 'rabbit', parts: ['rab', 'bit'], lvl: 11 },
  { word: 'sunset', parts: ['sun', 'set'], lvl: 11 }, { word: 'magnet', parts: ['mag', 'net'], lvl: 11 },
  { word: 'kitten', parts: ['kit', 'ten'], lvl: 11 }, { word: 'basket', parts: ['bas', 'ket'], lvl: 11 },
  { word: 'pencil', parts: ['pen', 'cil'], lvl: 11 }, { word: 'picnic', parts: ['pic', 'nic'], lvl: 11 },
  { word: 'muffin', parts: ['muf', 'fin'], lvl: 11 }, { word: 'sandwich', parts: ['sand', 'wich'], lvl: 11 },
  { word: 'robot', parts: ['ro', 'bot'], lvl: 12 }, { word: 'tulip', parts: ['tu', 'lip'], lvl: 12 },
  { word: 'happy', parts: ['hap', 'py'], lvl: 13 }, { word: 'puppy', parts: ['pup', 'py'], lvl: 13 },
  { word: 'sunshine', parts: ['sun', 'shine'], lvl: 14 }, { word: 'cupcake', parts: ['cup', 'cake'], lvl: 14 },
  { word: 'rainbow', parts: ['rain', 'bow'], lvl: 15 }, { word: 'railroad', parts: ['rail', 'road'], lvl: 15 },
  { word: 'cowboy', parts: ['cow', 'boy'], lvl: 16 }, { word: 'garden', parts: ['gar', 'den'], lvl: 17 },
  { word: 'corner', parts: ['cor', 'ner'], lvl: 17 }, { word: 'winter', parts: ['win', 'ter'], lvl: 17 },
  { word: 'jumping', parts: ['jump', 'ing'], lvl: 19 }, { word: 'helpful', parts: ['help', 'ful'], lvl: 20 },
  { word: 'table', parts: ['ta', 'ble'], lvl: 22 }, { word: 'apple', parts: ['ap', 'ple'], lvl: 22 },
  { word: 'turtle', parts: ['tur', 'tle'], lvl: 22 }, { word: 'purple', parts: ['pur', 'ple'], lvl: 22 },
  { word: 'banana', parts: ['ba', 'na', 'na'], lvl: 25 }, { word: 'tomato', parts: ['to', 'ma', 'to'], lvl: 25 },
  { word: 'computer', parts: ['com', 'pu', 'ter'], lvl: 25 }, { word: 'dinosaur', parts: ['di', 'no', 'saur'], lvl: 25 },
  { word: 'fantastic', parts: ['fan', 'tas', 'tic'], lvl: 25 }, { word: 'important', parts: ['im', 'por', 'tant'], lvl: 25 },
  { word: 'remember', parts: ['re', 'mem', 'ber'], lvl: 25 }, { word: 'wonderful', parts: ['won', 'der', 'ful'], lvl: 25 },
  { word: 'elephant', parts: ['el', 'e', 'phant'], lvl: 25 }, { word: 'umbrella', parts: ['um', 'brel', 'la'], lvl: 25 },
  { word: 'hamburger', parts: ['ham', 'bur', 'ger'], lvl: 25 }, { word: 'kangaroo', parts: ['kan', 'ga', 'roo'], lvl: 25 },
  { word: 'library', parts: ['li', 'brar', 'y'], lvl: 25 }, { word: 'gigantic', parts: ['gi', 'gan', 'tic'], lvl: 25 },
  { word: 'action', parts: ['ac', 'tion'], lvl: 26 }, { word: 'vacation', parts: ['va', 'ca', 'tion'], lvl: 26 },
  { word: 'station', parts: ['sta', 'tion'], lvl: 26 }, { word: 'attention', parts: ['at', 'ten', 'tion'], lvl: 26 },
  { word: 'special', parts: ['spe', 'cial'], lvl: 27 }, { word: 'delicious', parts: ['de', 'li', 'cious'], lvl: 27 },
  { word: 'picture', parts: ['pic', 'ture'], lvl: 28 }, { word: 'adventure', parts: ['ad', 'ven', 'ture'], lvl: 28 },
  { word: 'treasure', parts: ['trea', 'sure'], lvl: 28 }, { word: 'furniture', parts: ['fur', 'ni', 'ture'], lvl: 28 },
  { word: 'temperature', parts: ['tem', 'per', 'a', 'ture'], lvl: 28 },
]

// ---- Phoneme segmentation (cut the word) ----
export const SEGMENT_WORDS = [
  { word: 'cat', phonemes: ['c', 'a', 't'], lvl: 0 }, { word: 'map', phonemes: ['m', 'a', 'p'], lvl: 0 },
  { word: 'bag', phonemes: ['b', 'a', 'g'], lvl: 0 }, { word: 'ham', phonemes: ['h', 'a', 'm'], lvl: 0 },
  { word: 'pig', phonemes: ['p', 'i', 'g'], lvl: 1 }, { word: 'lip', phonemes: ['l', 'i', 'p'], lvl: 1 },
  { word: 'win', phonemes: ['w', 'i', 'n'], lvl: 1 }, { word: 'dog', phonemes: ['d', 'o', 'g'], lvl: 2 },
  { word: 'pot', phonemes: ['p', 'o', 't'], lvl: 2 }, { word: 'mop', phonemes: ['m', 'o', 'p'], lvl: 2 },
  { word: 'sun', phonemes: ['s', 'u', 'n'], lvl: 3 }, { word: 'cup', phonemes: ['c', 'u', 'p'], lvl: 3 },
  { word: 'bug', phonemes: ['b', 'u', 'g'], lvl: 3 }, { word: 'bed', phonemes: ['b', 'e', 'd'], lvl: 4 },
  { word: 'net', phonemes: ['n', 'e', 't'], lvl: 4 }, { word: 'leg', phonemes: ['l', 'e', 'g'], lvl: 4 },
  { word: 'ship', phonemes: ['sh', 'i', 'p'], lvl: 5 }, { word: 'chin', phonemes: ['ch', 'i', 'n'], lvl: 5 },
  { word: 'fish', phonemes: ['f', 'i', 'sh'], lvl: 5 }, { word: 'bath', phonemes: ['b', 'a', 'th'], lvl: 5 },
  { word: 'chop', phonemes: ['ch', 'o', 'p'], lvl: 5 }, { word: 'duck', phonemes: ['d', 'u', 'ck'], lvl: 6 },
  { word: 'rock', phonemes: ['r', 'o', 'ck'], lvl: 6 }, { word: 'sick', phonemes: ['s', 'i', 'ck'], lvl: 6 },
  { word: 'frog', phonemes: ['f', 'r', 'o', 'g'], lvl: 7 }, { word: 'stop', phonemes: ['s', 't', 'o', 'p'], lvl: 7 },
  { word: 'flag', phonemes: ['f', 'l', 'a', 'g'], lvl: 7 }, { word: 'clap', phonemes: ['c', 'l', 'a', 'p'], lvl: 7 },
  { word: 'trip', phonemes: ['t', 'r', 'i', 'p'], lvl: 7 }, { word: 'hand', phonemes: ['h', 'a', 'n', 'd'], lvl: 8 },
  { word: 'lamp', phonemes: ['l', 'a', 'm', 'p'], lvl: 8 }, { word: 'desk', phonemes: ['d', 'e', 's', 'k'], lvl: 8 },
  { word: 'nest', phonemes: ['n', 'e', 's', 't'], lvl: 8 }, { word: 'milk', phonemes: ['m', 'i', 'l', 'k'], lvl: 8 },
  { word: 'ring', phonemes: ['r', 'i', 'ng'], lvl: 9 }, { word: 'pink', phonemes: ['p', 'i', 'nk'], lvl: 9 },
  { word: 'king', phonemes: ['k', 'i', 'ng'], lvl: 9 }, { word: 'bank', phonemes: ['b', 'a', 'nk'], lvl: 9 },
]

// ---- Rhyme families ----
export const RHYME_FAMILIES = [
  { key: 'at', label: '-at', words: ['cat', 'hat', 'bat', 'mat', 'rat', 'sat', 'fat', 'pat', 'flat', 'chat', 'that', 'brat'], lvl: 0 },
  { key: 'an', label: '-an', words: ['can', 'man', 'pan', 'fan', 'ran', 'van', 'ban', 'tan', 'plan', 'clan', 'scan', 'than'], lvl: 0 },
  { key: 'ap', label: '-ap', words: ['cap', 'map', 'nap', 'tap', 'lap', 'gap', 'clap', 'snap', 'trap', 'wrap', 'flap', 'strap'], lvl: 0 },
  { key: 'ad', label: '-ad', words: ['bad', 'dad', 'had', 'mad', 'sad', 'glad', 'pad', 'lad', 'add', 'brad', 'chad'], lvl: 0 },
  { key: 'am', label: '-am', words: ['ham', 'jam', 'ram', 'yam', 'dam', 'clam', 'slam', 'cram', 'tram', 'swam', 'spam'], lvl: 0 },
  { key: 'ag', label: '-ag', words: ['bag', 'rag', 'tag', 'wag', 'flag', 'drag', 'brag', 'snag', 'stag', 'shag', 'gag'], lvl: 0 },
  { key: 'ig', label: '-ig', words: ['pig', 'wig', 'dig', 'fig', 'big', 'jig', 'gig', 'rig', 'twig', 'swig'], lvl: 1 },
  { key: 'in', label: '-in', words: ['pin', 'win', 'bin', 'fin', 'tin', 'chin', 'grin', 'spin', 'thin', 'twin', 'shin', 'skin'], lvl: 1 },
  { key: 'it', label: '-it', words: ['sit', 'bit', 'fit', 'hit', 'kit', 'lit', 'pit', 'wit', 'grit', 'spit', 'slit', 'knit'], lvl: 1 },
  { key: 'ip', label: '-ip', words: ['lip', 'rip', 'sip', 'tip', 'zip', 'ship', 'dip', 'hip', 'nip', 'chip', 'clip', 'drip', 'flip', 'grip', 'skip', 'slip', 'snip', 'strip', 'trip', 'whip'], lvl: 1 },
  { key: 'ill', label: '-ill', words: ['hill', 'fill', 'bill', 'will', 'pill', 'mill', 'gill', 'drill', 'grill', 'skill', 'spill', 'still', 'chill', 'thrill'], lvl: 1 },
  { key: 'op', label: '-op', words: ['top', 'mop', 'hop', 'pop', 'cop', 'shop', 'drop', 'stop', 'crop', 'chop', 'flop', 'plop', 'prop', 'swap'], lvl: 2 },
  { key: 'og', label: '-og', words: ['dog', 'log', 'fog', 'jog', 'hog', 'frog', 'blog', 'clog', 'smog', 'slog', 'tog'], lvl: 2 },
  { key: 'ot', label: '-ot', words: ['pot', 'hot', 'cot', 'dot', 'got', 'shot', 'lot', 'not', 'rot', 'knot', 'plot', 'slot', 'spot', 'trot'], lvl: 2 },
  { key: 'ob', label: '-ob', words: ['job', 'rob', 'mob', 'bob', 'cob', 'sob', 'knob', 'glob', 'blob', 'snob', 'throb'], lvl: 2 },
  { key: 'un', label: '-un', words: ['sun', 'run', 'fun', 'bun', 'gun', 'spun', 'stun', 'nun', 'pun', 'done', 'won', 'ton'], lvl: 3 },
  { key: 'ug', label: '-ug', words: ['bug', 'rug', 'mug', 'hug', 'jug', 'tug', 'dug', 'pug', 'plug', 'slug', 'snug', 'drug', 'shrug'], lvl: 3 },
  { key: 'ut', label: '-ut', words: ['cut', 'but', 'hut', 'nut', 'gut', 'shut', 'put', 'rut', 'jut', 'strut', 'glut'], lvl: 3 },
  { key: 'ub', label: '-ub', words: ['tub', 'rub', 'hub', 'cub', 'pub', 'sub', 'club', 'grub', 'shrub', 'scrub', 'stub'], lvl: 3 },
  { key: 'ed', label: '-ed', words: ['bed', 'red', 'led', 'fed', 'wed', 'sled', 'shed', 'bred', 'fled', 'shred', 'spread', 'thread'], lvl: 4 },
  { key: 'en', label: '-en', words: ['hen', 'ten', 'pen', 'den', 'men', 'when', 'then', 'yen', 'wren', 'glen'], lvl: 4 },
  { key: 'et', label: '-et', words: ['net', 'jet', 'pet', 'wet', 'get', 'vet', 'bet', 'let', 'met', 'set', 'yet', 'fret'], lvl: 4 },
  { key: 'ell', label: '-ell', words: ['bell', 'fell', 'sell', 'tell', 'well', 'yell', 'cell', 'dwell', 'shell', 'smell', 'spell', 'swell'], lvl: 4 },
  { key: 'ack', label: '-ack', words: ['back', 'pack', 'rack', 'sack', 'tack', 'black', 'crack', 'jack', 'lack', 'quack', 'shack', 'snack', 'stack', 'track', 'whack'], lvl: 6 },
  { key: 'ick', label: '-ick', words: ['kick', 'lick', 'pick', 'sick', 'tick', 'brick', 'chick', 'click', 'flick', 'quick', 'slick', 'stick', 'thick', 'trick', 'wick'], lvl: 6 },
  { key: 'ock', label: '-ock', words: ['rock', 'lock', 'sock', 'dock', 'knock', 'block', 'clock', 'flock', 'mock', 'shock', 'stock', 'smock'], lvl: 6 },
  { key: 'ing', label: '-ing', words: ['ring', 'king', 'sing', 'wing', 'sting', 'bring', 'cling', 'fling', 'sling', 'spring', 'string', 'swing', 'thing', 'wring'], lvl: 9 },
  { key: 'ank', label: '-ank', words: ['bank', 'tank', 'rank', 'sank', 'thank', 'blank', 'crank', 'drank', 'frank', 'plank', 'prank', 'shank', 'spank', 'yank'], lvl: 9 },
  { key: 'unk', label: '-unk', words: ['junk', 'sunk', 'bunk', 'dunk', 'trunk', 'skunk', 'chunk', 'drunk', 'flunk', 'funk', 'hunk', 'plunk', 'punk', 'shrunk', 'spunk', 'stunk'], lvl: 9 },
  { key: 'ong', label: '-ong', words: ['long', 'song', 'gong', 'bong', 'dong', 'prong', 'strong', 'wrong', 'along', 'thong', 'tong'], lvl: 9 },
  { key: 'all', label: '-all', words: ['ball', 'call', 'fall', 'hall', 'tall', 'small', 'mall', 'wall', 'stall', 'crawl', 'shawl', 'drawl'], lvl: 10 },
  { key: 'old', label: '-old', words: ['cold', 'gold', 'hold', 'told', 'bold', 'fold', 'mold', 'sold', 'rolled', 'strolled', 'polled'], lvl: 10 },
  { key: 'ind', label: '-ind', words: ['kind', 'mind', 'find', 'wind', 'bind', 'blind', 'grind', 'behind', 'remind', 'unwind'], lvl: 10 },
  { key: 'ake', label: '-ake', words: ['cake', 'lake', 'rake', 'bake', 'wake', 'snake', 'brake', 'fake', 'flake', 'make', 'sake', 'shake', 'stake', 'take', 'quake'], lvl: 14 },
  { key: 'ine', label: '-ine', words: ['nine', 'pine', 'vine', 'line', 'mine', 'shine', 'dine', 'fine', 'wine', 'whine', 'spine', 'twine', 'divine', 'define'], lvl: 14 },
  { key: 'ime', label: '-ime', words: ['time', 'lime', 'dime', 'mime', 'chime', 'slime', 'crime', 'grime', 'prime', 'climb', 'rhyme'], lvl: 14 },
  { key: 'ate', label: '-ate', words: ['gate', 'late', 'fate', 'date', 'mate', 'plate', 'state', 'skate', 'crate', 'grate', 'rate', 'create'], lvl: 14 },
  { key: 'ide', label: '-ide', words: ['ride', 'hide', 'side', 'wide', 'slide', 'bride', 'glide', 'pride', 'stride', 'guide', 'tide', 'decide'], lvl: 14 },
  { key: 'ain', label: '-ain', words: ['rain', 'main', 'pain', 'chain', 'train', 'brain', 'gain', 'drain', 'grain', 'plain', 'spain', 'stain', 'strain', 'vain', 'explain'], lvl: 15 },
  { key: 'eep', label: '-eep', words: ['keep', 'deep', 'beep', 'jeep', 'sleep', 'sheep', 'creep', 'peep', 'seep', 'steep', 'sweep', 'weep'], lvl: 15 },
  { key: 'eat', label: '-eat', words: ['eat', 'meat', 'seat', 'heat', 'treat', 'wheat', 'beat', 'cheat', 'feat', 'neat', 'peat', 'pleat', 'repeat', 'defeat'], lvl: 15 },
  { key: 'oat', label: '-oat', words: ['boat', 'coat', 'goat', 'float', 'throat', 'moat', 'bloat', 'gloat'], lvl: 15 },
  { key: 'eed', label: '-eed', words: ['seed', 'feed', 'need', 'weed', 'bleed', 'breed', 'freed', 'greed', 'speed', 'steed', 'treed'], lvl: 15 },
  { key: 'ay', label: '-ay', words: ['day', 'may', 'pay', 'play', 'say', 'stay', 'way', 'clay', 'gray', 'pray', 'spray', 'sway', 'tray', 'delay', 'display'], lvl: 15 },
  { key: 'own', label: '-own', words: ['down', 'town', 'brown', 'crown', 'gown', 'frown', 'clown', 'drown', 'grown', 'shown', 'known', 'thrown'], lvl: 16 },
  { key: 'oil', label: '-oil', words: ['oil', 'boil', 'coil', 'soil', 'spoil', 'broil', 'foil', 'toil', 'roil', 'recoil'], lvl: 16 },
  { key: 'oon', label: '-oon', words: ['moon', 'soon', 'noon', 'spoon', 'balloon', 'cartoon', 'boon', 'croon', 'loon', 'swoon', 'bassoon', 'lagoon', 'maroon', 'platoon', 'raccoon'], lvl: 16 },
  { key: 'oy', label: '-oy', words: ['boy', 'toy', 'joy', 'coy', 'ploy', 'soy', 'enjoy', 'annoy', 'decoy', 'deploy', 'destroy', 'employ'], lvl: 16 },
  { key: 'ar', label: '-ar', words: ['car', 'jar', 'far', 'bar', 'star', 'scar', 'tar', 'char', 'guitar', 'cigar', 'radar', 'bazaar'], lvl: 17 },
  { key: 'orn', label: '-orn', words: ['corn', 'born', 'horn', 'torn', 'thorn', 'worn', 'scorn', 'sworn', 'forlorn', 'acorn', 'adorn', 'popcorn'], lvl: 17 },
  { key: 'ark', label: '-ark', words: ['bark', 'dark', 'mark', 'park', 'shark', 'spark', 'Clark', 'hark', 'lark', 'stark', 'embark', 'remark'], lvl: 17 },
  { key: 'irt', label: '-irt', words: ['dirt', 'shirt', 'skirt', 'flirt', 'squirt', 'alert', 'assert', 'concert', 'desert', 'expert'], lvl: 17 },
  { key: 'ight', label: '-ight', words: ['night', 'light', 'right', 'sight', 'bright', 'flight', 'fight', 'knight', 'might', 'slight', 'tight', 'fright', 'delight', 'tonight', 'midnight'], lvl: 24 },
  { key: 'tion', label: '-tion', words: ['nation', 'station', 'vacation', 'location', 'donation', 'creation', 'action', 'fiction', 'fraction', 'mention', 'section', 'motion', 'ocean', 'potion', 'caution'], lvl: 26 },
  { key: 'sion', label: '-sion', words: ['vision', 'mission', 'passion', 'tension', 'version', 'session', 'fusion', 'lesion', 'pension', 'mansion', 'explosion', 'decision', 'division', 'invasion', 'occasion'], lvl: 26 },
]

// ---- Syllable types ----
export const SYLLABLE_TYPES = [
  { key: 'closed', label: 'Closed', hint: 'short vowel, ends in consonant', color: 'coral' },
  { key: 'open', label: 'Open', hint: 'long vowel, ends in vowel', color: 'sky' },
  { key: 'magic-e', label: 'Magic-e', hint: 'vowel–consonant–e', color: 'grape' },
  { key: 'vowel-team', label: 'Vowel Team', hint: 'two vowels together', color: 'mint' },
  { key: 'r-controlled', label: 'R-Controlled', hint: 'vowel + r', color: 'tangerine' },
  { key: 'cons-le', label: 'Consonant-le', hint: 'ends in -le', color: 'blush' },
]
const styp = (type, lvl, words) => words.split(/\s+/).filter(Boolean).map(text => ({ text, type, lvl }))
export const SYLLABLE_TYPE_ITEMS = [
  ...styp('closed', 0, 'cat pin mud red box fish hot net rub map bag pig dog sun bed hen job cup lip sit mop bug leg ham top win pot rug jet'),
  ...styp('open', 12, 'go hi me so we flu he she no be my by cry fly shy try dry sky why sly'),
  ...styp('magic-e', 14, 'cake bike rope cute note game kite bone wave make time ride nose late home five name hope tube ripe fake joke zone'),
  ...styp('vowel-team', 15, 'rain boat feet team snow coin pie seed leaf road soap coat meat keep deep pain play tray day stay seat green tree week'),
  ...styp('r-controlled', 17, 'car bird fork her turn star corn dirt surf barn yard fern girl burn farm park dark sort hurt worm curl firm'),
  ...styp('cons-le', 22, 'ple tle ble dle gle kle fle zle cle table little apple candle purple simple bottle middle gentle jungle puzzle turtle'),
]

// ---- Vowel pattern highlighter ----
export const VOWEL_LETTERS = ['a', 'e', 'i', 'o', 'u']
export const VOWEL_WORDS = [
  { word: 'cat', vowels: [1], lvl: 0 }, { word: 'map', vowels: [1], lvl: 0 },
  { word: 'pig', vowels: [1], lvl: 1 }, { word: 'dog', vowels: [1], lvl: 2 },
  { word: 'sun', vowels: [1], lvl: 3 }, { word: 'bed', vowels: [1], lvl: 4 },
  { word: 'desk', vowels: [1], lvl: 8 }, { word: 'jump', vowels: [1], lvl: 8 },
  { word: 'cake', vowels: [1, 3], lvl: 14 }, { word: 'bike', vowels: [1, 3], lvl: 14 },
  { word: 'rope', vowels: [1, 3], lvl: 14 }, { word: 'note', vowels: [1, 3], lvl: 14 },
  { word: 'rain', vowels: [1, 2], lvl: 15 }, { word: 'boat', vowels: [1, 2], lvl: 15 },
  { word: 'feet', vowels: [1, 2], lvl: 15 }, { word: 'team', vowels: [1, 2], lvl: 15 },
  { word: 'car', vowels: [1], lvl: 17 }, { word: 'corn', vowels: [1], lvl: 17 },
  { word: 'bird', vowels: [1], lvl: 17 }, { word: 'fork', vowels: [1], lvl: 17 },
]

// ---- Dictation ----
export const DICTATION_WORDS = [
  ...lv(0, 'cat map bag ham ran sad tap pan').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(1, 'pig win sit lip rib fin dig kid').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(2, 'dog hop box mop top job log pot').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(3, 'sun mud cup run bug nut hut gum').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(4, 'bed hen jet net leg pen red web').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(5, 'ship chin fish dish shop chat bath path').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(6, 'duck back sick rock pick lock neck sock').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(7, 'frog stop flag clap plan grab trip swim').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(8, 'hand lamp desk nest jump milk belt gift').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(9, 'ring sing king pink bank sunk wing junk').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(10, 'ball call fall cold gold hold told kind').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(11, 'napkin rabbit sunset magnet basket kitten picnic muffin').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(14, 'cake bike rope game note kite bone cute').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(15, 'rain boat feet team seed leaf road soap').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(16, 'snow coin boil moon soon toy boy down').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(17, 'car corn bird fork her turn star farm').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(20, 'helpful slowly painless kindness sadness quickly hopeful careless darkness useful brightly thankful').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(21, 'redo unzip unlock repaint preheat dislike nonstop unfold return rewind undress misread').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(22, 'table apple little candle purple simple bottle middle gentle jungle puzzle turtle bubble').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(23, 'city cage space place prince fence dance change charge large stage manage').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(24, 'night light right bright flight search learn earth heard clear spear floor door court').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(25, 'fantastic important remember wonderful computer dinosaur elephant umbrella banana telephone yesterday beautiful calendar dangerous exercise hospital gigantic').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(26, 'action motion station nation fiction mention section fraction caption attention condition direction education invention position vacation decision').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(27, 'special social partial initial crucial cautious gracious spacious ambitious delicious nutritious official essential').map(x => ({ word: x.w, lvl: x.lvl })),
  ...lv(28, 'picture nature future capture culture mixture gesture lecture measure pleasure treasure creature furniture adventure temperature signature').map(x => ({ word: x.w, lvl: x.lvl })),
]

// ---- Error analysis (correct word + a one-letter misspelling) ----
// RULE: wrong must be same length as correct, differ at exactly one index
export const ERROR_WORDS = [
  // short a (lvl 0)
  { correct: 'cat', wrong: 'cot', index: 1, lvl: 0 },
  { correct: 'map', wrong: 'mop', index: 1, lvl: 0 },
  { correct: 'bag', wrong: 'big', index: 1, lvl: 0 },
  { correct: 'hat', wrong: 'hut', index: 1, lvl: 0 },
  { correct: 'ran', wrong: 'run', index: 1, lvl: 0 },
  { correct: 'tap', wrong: 'tip', index: 1, lvl: 0 },
  // short i (lvl 1)
  { correct: 'pig', wrong: 'pug', index: 1, lvl: 1 },
  { correct: 'sit', wrong: 'set', index: 1, lvl: 1 },
  { correct: 'win', wrong: 'wan', index: 1, lvl: 1 },
  { correct: 'lip', wrong: 'lap', index: 1, lvl: 1 },
  { correct: 'dig', wrong: 'dog', index: 1, lvl: 1 },
  // short o (lvl 2)
  { correct: 'dog', wrong: 'dig', index: 1, lvl: 2 },
  { correct: 'hop', wrong: 'hip', index: 1, lvl: 2 },
  { correct: 'pot', wrong: 'pat', index: 1, lvl: 2 },
  { correct: 'mop', wrong: 'map', index: 1, lvl: 2 },
  { correct: 'top', wrong: 'tap', index: 1, lvl: 2 },
  // short u (lvl 3)
  { correct: 'sun', wrong: 'sin', index: 1, lvl: 3 },
  { correct: 'cup', wrong: 'cap', index: 1, lvl: 3 },
  { correct: 'bug', wrong: 'bag', index: 1, lvl: 3 },
  { correct: 'run', wrong: 'ran', index: 1, lvl: 3 },
  { correct: 'mud', wrong: 'mad', index: 1, lvl: 3 },
  // short e (lvl 4)
  { correct: 'bed', wrong: 'bad', index: 1, lvl: 4 },
  { correct: 'net', wrong: 'nut', index: 1, lvl: 4 },
  { correct: 'pen', wrong: 'pan', index: 1, lvl: 4 },
  { correct: 'leg', wrong: 'log', index: 1, lvl: 4 },
  { correct: 'red', wrong: 'rod', index: 1, lvl: 4 },
  // digraphs (lvl 5-6)
  { correct: 'ship', wrong: 'shop', index: 2, lvl: 5 },
  { correct: 'fish', wrong: 'fash', index: 1, lvl: 5 },
  { correct: 'chin', wrong: 'chan', index: 2, lvl: 5 },
  { correct: 'bath', wrong: 'both', index: 1, lvl: 5 },
  { correct: 'duck', wrong: 'dock', index: 1, lvl: 6 },
  { correct: 'back', wrong: 'buck', index: 1, lvl: 6 },
  { correct: 'sick', wrong: 'sock', index: 1, lvl: 6 },
  // blends (lvl 7-8)
  { correct: 'frog', wrong: 'frag', index: 2, lvl: 7 },
  { correct: 'flag', wrong: 'flog', index: 2, lvl: 7 },
  { correct: 'stop', wrong: 'step', index: 2, lvl: 7 },
  { correct: 'clap', wrong: 'clip', index: 2, lvl: 7 },
  { correct: 'hand', wrong: 'hind', index: 1, lvl: 8 },
  { correct: 'lamp', wrong: 'limp', index: 1, lvl: 8 },
  { correct: 'desk', wrong: 'disk', index: 1, lvl: 8 },
  { correct: 'nest', wrong: 'nist', index: 1, lvl: 8 },
  // magic-e (lvl 14) — same length, one substitution only
  { correct: 'cake', wrong: 'coke', index: 1, lvl: 14 },
  { correct: 'bike', wrong: 'bake', index: 1, lvl: 14 },
  { correct: 'note', wrong: 'nate', index: 1, lvl: 14 },
  { correct: 'game', wrong: 'gome', index: 1, lvl: 14 },
  { correct: 'kite', wrong: 'kate', index: 1, lvl: 14 },
  { correct: 'rope', wrong: 'ripe', index: 1, lvl: 14 },
  // vowel teams (lvl 15)
  { correct: 'rain', wrong: 'ruin', index: 1, lvl: 15 },
  { correct: 'boat', wrong: 'beat', index: 1, lvl: 15 },
  { correct: 'feet', wrong: 'feat', index: 2, lvl: 15 },
  { correct: 'team', wrong: 'tram', index: 1, lvl: 15 },
  { correct: 'seed', wrong: 'sued', index: 1, lvl: 15 },
  // r-controlled (lvl 17)
  { correct: 'car', wrong: 'cor', index: 1, lvl: 17 },
  { correct: 'corn', wrong: 'carn', index: 1, lvl: 17 },
  { correct: 'bird', wrong: 'bard', index: 1, lvl: 17 },
  { correct: 'fork', wrong: 'fark', index: 1, lvl: 17 },
  { correct: 'turn', wrong: 'torn', index: 1, lvl: 17 },
  // advanced (lvl 22+)
  { correct: 'table', wrong: 'tuble', index: 1, lvl: 22 },
  { correct: 'apple', wrong: 'opple', index: 0, lvl: 22 },
  { correct: 'city', wrong: 'coty', index: 1, lvl: 23 },
  { correct: 'cage', wrong: 'cuge', index: 1, lvl: 23 },
  // latin (lvl 26+)
  { correct: 'action', wrong: 'oction', index: 0, lvl: 26 },
  { correct: 'nation', wrong: 'notion', index: 1, lvl: 26 },
  { correct: 'vision', wrong: 'vusion', index: 1, lvl: 26 },
  { correct: 'picture', wrong: 'pacture', index: 1, lvl: 28 },
  { correct: 'nature', wrong: 'niture', index: 1, lvl: 28 },
]

// ---- Error Analysis v2 — realistic student misspellings ----
// These mimic actual errors kids make: phonetic spellings, missing silent letters,
// vowel confusion, double-letter errors, digraph confusion, etc.
// correct = target word, wrong = how a student might spell it, hint = error type
export const ERROR_WORDS_V2 = [
  // short vowel confusion (lvl 0-4)
  { correct: 'cat', wrong: 'kat', hint: 'wrong letter for /k/', lvl: 0 },
  { correct: 'map', wrong: 'mape', hint: 'added an extra letter', lvl: 0 },
  { correct: 'bag', wrong: 'beg', hint: 'wrong vowel', lvl: 0 },
  { correct: 'hat', wrong: 'het', hint: 'wrong vowel', lvl: 0 },
  { correct: 'sad', wrong: 'sed', hint: 'wrong vowel', lvl: 0 },
  { correct: 'pig', wrong: 'peg', hint: 'wrong vowel', lvl: 1 },
  { correct: 'sit', wrong: 'set', hint: 'wrong vowel', lvl: 1 },
  { correct: 'win', wrong: 'wen', hint: 'wrong vowel', lvl: 1 },
  { correct: 'dig', wrong: 'dug', hint: 'wrong vowel', lvl: 1 },
  { correct: 'lip', wrong: 'lep', hint: 'wrong vowel', lvl: 1 },
  { correct: 'dog', wrong: 'dawg', hint: 'phonetic spelling', lvl: 2 },
  { correct: 'hop', wrong: 'hap', hint: 'wrong vowel', lvl: 2 },
  { correct: 'pot', wrong: 'pat', hint: 'wrong vowel', lvl: 2 },
  { correct: 'top', wrong: 'tope', hint: 'added an extra letter', lvl: 2 },
  { correct: 'sun', wrong: 'son', hint: 'wrong vowel', lvl: 3 },
  { correct: 'cup', wrong: 'kup', hint: 'wrong letter for /k/', lvl: 3 },
  { correct: 'bug', wrong: 'bog', hint: 'wrong vowel', lvl: 3 },
  { correct: 'run', wrong: 'ron', hint: 'wrong vowel', lvl: 3 },
  { correct: 'bed', wrong: 'bad', hint: 'wrong vowel', lvl: 4 },
  { correct: 'net', wrong: 'nit', hint: 'wrong vowel', lvl: 4 },
  { correct: 'pen', wrong: 'pin', hint: 'wrong vowel', lvl: 4 },
  // digraph errors (lvl 5-6)
  { correct: 'ship', wrong: 'shep', hint: 'wrong vowel', lvl: 5 },
  { correct: 'fish', wrong: 'fich', hint: 'wrong digraph', lvl: 5 },
  { correct: 'chin', wrong: 'shin', hint: 'wrong digraph', lvl: 5 },
  { correct: 'bath', wrong: 'baf', hint: 'phonetic spelling of /th/', lvl: 5 },
  { correct: 'that', wrong: 'dat', hint: 'phonetic spelling of /th/', lvl: 5 },
  { correct: 'much', wrong: 'mutch', hint: 'added extra letter', lvl: 5 },
  { correct: 'duck', wrong: 'duk', hint: 'missing letter', lvl: 6 },
  { correct: 'back', wrong: 'bak', hint: 'missing letter', lvl: 6 },
  { correct: 'sick', wrong: 'sik', hint: 'missing letter', lvl: 6 },
  { correct: 'catch', wrong: 'cach', hint: 'missing letter in /tch/', lvl: 6 },
  // blend errors (lvl 7-8)
  { correct: 'frog', wrong: 'fog', hint: 'missing blend letter', lvl: 7 },
  { correct: 'stop', wrong: 'sop', hint: 'missing blend letter', lvl: 7 },
  { correct: 'flag', wrong: 'fag', hint: 'missing blend letter', lvl: 7 },
  { correct: 'clap', wrong: 'klap', hint: 'wrong letter for /k/', lvl: 7 },
  { correct: 'desk', wrong: 'deks', hint: 'letters swapped', lvl: 8 },
  { correct: 'jump', wrong: 'jup', hint: 'missing letter', lvl: 8 },
  { correct: 'nest', wrong: 'neast', hint: 'added extra letter', lvl: 8 },
  // magic-e (lvl 14)
  { correct: 'cake', wrong: 'caik', hint: 'wrong way to spell long a', lvl: 14 },
  { correct: 'bike', wrong: 'biek', hint: 'wrong vowel pattern', lvl: 14 },
  { correct: 'note', wrong: 'noat', hint: 'wrong way to spell long o', lvl: 14 },
  { correct: 'game', wrong: 'gaim', hint: 'wrong way to spell long a', lvl: 14 },
  { correct: 'kite', wrong: 'kight', hint: 'wrong vowel pattern', lvl: 14 },
  { correct: 'rope', wrong: 'roap', hint: 'wrong way to spell long o', lvl: 14 },
  { correct: 'make', wrong: 'maik', hint: 'wrong vowel pattern', lvl: 14 },
  { correct: 'home', wrong: 'hoam', hint: 'wrong vowel pattern', lvl: 14 },
  // vowel teams (lvl 15)
  { correct: 'rain', wrong: 'rane', hint: 'wrong way to spell /ai/', lvl: 15 },
  { correct: 'boat', wrong: 'bote', hint: 'wrong way to spell /oa/', lvl: 15 },
  { correct: 'feet', wrong: 'fete', hint: 'wrong way to spell /ee/', lvl: 15 },
  { correct: 'team', wrong: 'teem', hint: 'wrong vowel team', lvl: 15 },
  { correct: 'seed', wrong: 'sead', hint: 'wrong vowel team', lvl: 15 },
  { correct: 'road', wrong: 'rode', hint: 'wrong way to spell /oa/', lvl: 15 },
  { correct: 'beach', wrong: 'beech', hint: 'wrong vowel team', lvl: 15 },
  { correct: 'train', wrong: 'trane', hint: 'wrong way to spell /ai/', lvl: 15 },
  // r-controlled (lvl 17)
  { correct: 'bird', wrong: 'berd', hint: 'wrong r-controlled vowel', lvl: 17 },
  { correct: 'turn', wrong: 'tern', hint: 'wrong r-controlled vowel', lvl: 17 },
  { correct: 'girl', wrong: 'gerl', hint: 'wrong r-controlled vowel', lvl: 17 },
  { correct: 'burn', wrong: 'bern', hint: 'wrong r-controlled vowel', lvl: 17 },
  { correct: 'first', wrong: 'ferst', hint: 'wrong r-controlled vowel', lvl: 17 },
  // double letter errors (lvl 22)
  { correct: 'apple', wrong: 'appel', hint: 'letters in wrong order', lvl: 22 },
  { correct: 'little', wrong: 'littel', hint: 'letters in wrong order', lvl: 22 },
  { correct: 'bottle', wrong: 'bottel', hint: 'letters in wrong order', lvl: 22 },
  { correct: 'middle', wrong: 'middel', hint: 'letters in wrong order', lvl: 22 },
  { correct: 'bubble', wrong: 'bubbel', hint: 'letters in wrong order', lvl: 22 },
  { correct: 'purple', wrong: 'perpel', hint: 'wrong vowel and letter order', lvl: 22 },
  { correct: 'simple', wrong: 'simpel', hint: 'letters in wrong order', lvl: 22 },
  // soft c/g (lvl 23)
  { correct: 'city', wrong: 'sity', hint: 'wrong letter for /s/', lvl: 23 },
  { correct: 'cage', wrong: 'kage', hint: 'wrong letter for /k/ sound', lvl: 23 },
  { correct: 'space', wrong: 'spase', hint: 'wrong letter for /s/', lvl: 23 },
  { correct: 'prince', wrong: 'prinse', hint: 'wrong ending', lvl: 23 },
  { correct: 'dance', wrong: 'danse', hint: 'wrong ending', lvl: 23 },
  { correct: 'fence', wrong: 'fense', hint: 'wrong ending', lvl: 23 },
  // advanced phonetic errors (lvl 25+)
  { correct: 'phone', wrong: 'fone', hint: 'phonetic spelling of /f/', lvl: 25 },
  { correct: 'elephant', wrong: 'elefant', hint: 'phonetic spelling of /f/', lvl: 25 },
  { correct: 'enough', wrong: 'enuf', hint: 'phonetic spelling', lvl: 25 },
  { correct: 'because', wrong: 'becuz', hint: 'phonetic spelling', lvl: 25 },
  { correct: 'beautiful', wrong: 'butiful', hint: 'phonetic spelling', lvl: 25 },
  { correct: 'said', wrong: 'sed', hint: 'phonetic spelling', lvl: 25 },
  { correct: 'friend', wrong: 'frend', hint: 'missing silent letter', lvl: 25 },
  { correct: 'people', wrong: 'peepel', hint: 'phonetic spelling', lvl: 25 },
  // latin suffixes (lvl 26+)
  { correct: 'action', wrong: 'acshun', hint: 'phonetic spelling of -tion', lvl: 26 },
  { correct: 'nation', wrong: 'nashun', hint: 'phonetic spelling of -tion', lvl: 26 },
  { correct: 'station', wrong: 'stashun', hint: 'phonetic spelling of -tion', lvl: 26 },
  { correct: 'motion', wrong: 'moshun', hint: 'phonetic spelling of -tion', lvl: 26 },
  { correct: 'fiction', wrong: 'ficshun', hint: 'phonetic spelling of -tion', lvl: 26 },
  { correct: 'special', wrong: 'speshul', hint: 'phonetic spelling', lvl: 27 },
  { correct: 'official', wrong: 'offishul', hint: 'phonetic spelling', lvl: 27 },
  { correct: 'essential', wrong: 'esenshul', hint: 'phonetic spelling', lvl: 27 },
  { correct: 'picture', wrong: 'pikcher', hint: 'phonetic spelling', lvl: 28 },
  { correct: 'nature', wrong: 'nacher', hint: 'phonetic spelling', lvl: 28 },
  { correct: 'creature', wrong: 'creecher', hint: 'phonetic spelling', lvl: 28 },
  { correct: 'adventure', wrong: 'adventcher', hint: 'phonetic spelling', lvl: 28 },
  { correct: 'temperature', wrong: 'tempracher', hint: 'phonetic spelling', lvl: 28 },
]

// ---- Fluency word reading (big bank, heavy on advanced) ----
export const FLUENCY_WORDS = [
  ...lv(0, 'cat man tap bag ham jam ran sad pan nap mat rag cab dad fan gas lap map van wax'),
  ...lv(1, 'pig win sit lip rib dig fin kid bit hit him zip fix mix rim tin wig dim'),
  ...lv(2, 'dog hop box mop top cot job log rod pot fox mob nod sob hot jog lot'),
  ...lv(3, 'sun mud cup run bug hut gum jug nut pup rug tub cut bun dug fun hum'),
  ...lv(4, 'bed hen jet net leg peg pen red ten web wet beg den fed get let men yes'),
  ...lv(5, 'ship chin fish dish shop chip chat much that then bath math path rich shed thin wish chop'),
  ...lv(6, 'duck back sick rock pick lock neck sock deck kick pack when whip which catch match itch'),
  ...lv(7, 'frog stop flag clap plan slip grab trip drum swim spin snap plug sled crab drop glad scan twin'),
  ...lv(8, 'hand lamp desk nest jump milk belt gift mask raft fist bump camp gulp held lift pond soft vest'),
  ...lv(9, 'ring sing king song long bang hang wing pink bank sunk wink junk tank honk rang link'),
  ...lv(10, 'ball call fall tall wall small cold gold hold told bold fold mild wild kind mind find most post'),
  ...lv(11, 'napkin rabbit sunset magnet basket kitten picnic muffin button ribbon contest insect problem sandwich traffic goblin helmet tablet'),
  ...lv(12, 'go hi me no so we she he flu hello robot tulip music open even begin baby lady tiny'),
  ...lv(13, 'candy my by fly sky try cry dry happy puppy sunny funny lucky penny party story body lily'),
  ...lv(14, 'cake bike rope cube five home game name kite bone cute lake time nose late ride wave joke vote hope made'),
  ...lv(15, 'rain boat feet seed team play tray sea eat read leaf meat road soap goat week keep tree green beach train paint coach treat'),
  ...lv(16, 'snow coin boil cow now how town down brown soil join toy boy joy moon soon food room zoo boot cool pool point enjoy crowd'),
  ...lv(17, 'car star bird fork corn her turn far jar arm card dark farm hard part born horn fern dirt girl burn hurt curl surf third storm sharp'),
  ...lv(18, 'cats dogs cups hats pigs beds boxes foxes wishes dishes buses kisses glasses benches brushes classes'),
  ...lv(19, 'jumped helped landed packed rested melted blended twisted running mixing jumping hunting standing printing stacking sanding'),
  ...lv(20, 'helpful slowly painless kindness sadness quickly hopeful careless darkness useful brightly fearless thankful softly restless gladness'),
  ...lv(21, 'redo unzip unlock repaint preheat mistrust dislike nonstop unfold return rewind undress misread unpack replay distrust'),
  ...lv(22, 'table apple little candle purple simple bottle middle gentle jungle puzzle turtle bubble cattle handle marble paddle saddle sample settle'),
  ...lv(23, 'city cage gem ice race face page huge cell cent gym germ nice rice mice place space large stage charge change fence dance prince'),
  ...lv(24, 'work word world worm year hear near fear clear spear learn earth heard search pearl your four pour court floor door night light right'),
  ...lv(25, 'fantastic important remember wonderful computer dinosaur elephant umbrella banana tomato hamburger kangaroo library telescope basketball understand suddenly energy family animal holiday yesterday beautiful calendar dangerous exercise favorite gigantic hospital magazine paragraph telephone'),
  ...lv(26, 'action motion station nation vision lotion fiction mention section fraction caption mission passion tension version friction addition attention condition direction education invention position question vacation decision division explosion television'),
  ...lv(27, 'special social racial facial partial initial spatial crucial cautious gracious spacious ambitious delicious nutritious official financial essential potential'),
  ...lv(28, 'picture nature future capture culture fixture gesture lecture mixture pasture posture texture venture measure pleasure treasure leisure closure exposure creature furniture adventure departure signature temperature'),
]

// ---- Nonsense (decodable pseudo) words ----
export const NONSENSE_WORDS = [
  ...lv(0, 'zat lan fap nax vag dap'),
  ...lv(1, 'bim pid rit vig mip lin'),
  ...lv(2, 'fop nob dod mox vot zop'),
  ...lv(3, 'lun gud vup mun jub rud'),
  ...lv(4, 'ked tem pem vel zen ret'),
  ...lv(5, 'shim chab thop shed chot thaz'),
  ...lv(6, 'wick muck dack pock tock fick'),
  ...lv(7, 'splem drant flisk crob plif sten'),
  ...lv(8, 'gromp blund tresk skant frelt clisp'),
  ...lv(9, 'zing plonk brank shink trunk glang'),
  ...lv(14, 'shabe froke plime stobe drine quke'),
  ...lv(15, 'gaim treen float blain spead roan'),
  ...lv(16, 'shoom proil clound stoy froon brout'),
  ...lv(17, 'sturn glar prorn blurd snar twirk'),
  ...lv(22, 'fluttle brankle stople gimble'),
  ...lv(25, 'blantastic fromminteg stupendish glomber'),
].filter(x => /^[a-z]+$/.test(x.w))

// ---- Morphology ----
export const MORPHEME_TYPES = [
  { key: 'prefix', label: 'Prefix', hint: 'comes before', color: 'coral' },
  { key: 'root', label: 'Root', hint: 'core meaning', color: 'sky' },
  { key: 'suffix', label: 'Suffix', hint: 'comes after', color: 'grape' },
]
const morph = (type, words) => words.split(/\s+/).filter(Boolean).map(text => ({ text, type }))
export const MORPHEME_ITEMS = [
  ...morph('prefix', 're un pre dis mis non de inter sub trans over under anti fore mid out semi super ultra bi'),
  ...morph('root', 'play help view port form jump struct spect dict tract act rupt scrib ject graph phon vis aud flex press vent mot cede duc sign rupt terr aqua'),
  ...morph('suffix', 'ing ful less ed ly ness ment able tion ous er est ive ity ence ance ize ish al ary ible ment ward dom ship hood'),
]

// Morpheme combination puzzles for the bonus round
// Each entry has a set of parts and the valid words that can be formed
export const MORPHEME_COMBOS = [
  {
    parts: [
      { text: 're', type: 'prefix' }, { text: 'un', type: 'prefix' },
      { text: 'play', type: 'root' },
      { text: 'ing', type: 'suffix' }, { text: 'ful', type: 'suffix' }, { text: 'ed', type: 'suffix' },
    ],
    words: new Set(['replay', 'replaying', 'replayed', 'playing', 'played', 'playful']),
  },
  {
    parts: [
      { text: 'un', type: 'prefix' }, { text: 're', type: 'prefix' },
      { text: 'help', type: 'root' },
      { text: 'ful', type: 'suffix' }, { text: 'less', type: 'suffix' }, { text: 'ing', type: 'suffix' }, { text: 'er', type: 'suffix' },
    ],
    words: new Set(['helpful', 'helpless', 'helping', 'helper', 'unhelpful']),
  },
  {
    parts: [
      { text: 'un', type: 'prefix' }, { text: 'dis', type: 'prefix' },
      { text: 'kind', type: 'root' },
      { text: 'ly', type: 'suffix' }, { text: 'ness', type: 'suffix' }, { text: 'er', type: 'suffix' },
    ],
    words: new Set(['unkind', 'unkindly', 'unkindness', 'kindly', 'kindness', 'kinder']),
  },
  {
    parts: [
      { text: 'dis', type: 'prefix' }, { text: 're', type: 'prefix' },
      { text: 'agree', type: 'root' },
      { text: 'ment', type: 'suffix' }, { text: 'able', type: 'suffix' }, { text: 'ed', type: 'suffix' },
    ],
    words: new Set(['disagree', 'disagreed', 'disagreement', 'agreed', 'agreement', 'agreeable']),
  },
  {
    parts: [
      { text: 'un', type: 'prefix' }, { text: 're', type: 'prefix' },
      { text: 'do', type: 'root' },
      { text: 'ing', type: 'suffix' }, { text: 'er', type: 'suffix' },
    ],
    words: new Set(['undo', 'undoing', 'redo', 'redoing', 'doing', 'doer']),
  },
  {
    parts: [
      { text: 'pre', type: 'prefix' }, { text: 'un', type: 'prefix' },
      { text: 'view', type: 'root' },
      { text: 'ed', type: 'suffix' }, { text: 'er', type: 'suffix' }, { text: 'ing', type: 'suffix' },
    ],
    words: new Set(['preview', 'previewed', 'previewing', 'viewed', 'viewer', 'viewing']),
  },
  {
    parts: [
      { text: 'mis', type: 'prefix' }, { text: 'un', type: 'prefix' },
      { text: 'trust', type: 'root' },
      { text: 'ed', type: 'suffix' }, { text: 'ing', type: 'suffix' }, { text: 'ful', type: 'suffix' },
    ],
    words: new Set(['mistrust', 'mistrusted', 'untrusted', 'trusted', 'trusting', 'trustful']),
  },
  {
    parts: [
      { text: 'un', type: 'prefix' }, { text: 'over', type: 'prefix' },
      { text: 'power', type: 'root' },
      { text: 'ful', type: 'suffix' }, { text: 'less', type: 'suffix' }, { text: 'ed', type: 'suffix' },
    ],
    words: new Set(['powerful', 'powerless', 'powered', 'overpower', 'overpowered']),
  },
  {
    parts: [
      { text: 'dis', type: 'prefix' }, { text: 're', type: 'prefix' },
      { text: 'connect', type: 'root' },
      { text: 'ed', type: 'suffix' }, { text: 'ing', type: 'suffix' }, { text: 'ion', type: 'suffix' },
    ],
    words: new Set(['disconnect', 'disconnected', 'reconnect', 'reconnected', 'connected', 'connecting', 'connection']),
  },
  {
    parts: [
      { text: 'un', type: 'prefix' }, { text: 're', type: 'prefix' },
      { text: 'build', type: 'root' },
      { text: 'ing', type: 'suffix' }, { text: 'er', type: 'suffix' },
    ],
    words: new Set(['rebuild', 'rebuilding', 'builder', 'building']),
  },
  {
    parts: [
      { text: 'un', type: 'prefix' },
      { text: 'break', type: 'root' },
      { text: 'able', type: 'suffix' }, { text: 'ing', type: 'suffix' }, { text: 'er', type: 'suffix' },
    ],
    words: new Set(['unbreakable', 'breakable', 'breaking', 'breaker']),
  },
  {
    parts: [
      { text: 'dis', type: 'prefix' }, { text: 'un', type: 'prefix' },
      { text: 'like', type: 'root' },
      { text: 'ly', type: 'suffix' }, { text: 'able', type: 'suffix' }, { text: 'ed', type: 'suffix' },
    ],
    words: new Set(['dislike', 'disliked', 'unlike', 'unlikely', 'likable', 'liked', 'likely', 'likeable']),
  },
]
