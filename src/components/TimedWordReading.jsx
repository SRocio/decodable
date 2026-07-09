import FlashCards from './engines/FlashCards'
import { FLUENCY_WORDS, poolFor } from '../lib/data'

export default function TimedWordReading({ levels, weighted }) {
  const words = poolFor(FLUENCY_WORDS, levels, weighted).map(x => x.w)
  return <FlashCards prompt="Read each word, then mark it" words={words} timed accent="from-coral via-sunny to-mint" />
}
