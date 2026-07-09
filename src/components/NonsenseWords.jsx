import FlashCards from './engines/FlashCards'
import { NONSENSE_WORDS, poolFor } from '../lib/data'

export default function NonsenseWords({ levels, weighted }) {
  const words = poolFor(NONSENSE_WORDS, levels, weighted).map(x => x.w)
  return <FlashCards prompt="Sound out each made-up word" words={words} badge="nonsense word" accent="from-grape via-ocean to-sky" />
}
