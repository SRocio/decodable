import BucketSort from './engines/BucketSort'
import { RHYME_FAMILIES, sample, atLevels } from '../lib/data'

const COLORS = ['coral', 'sky', 'grape']

export default function RhymeSorting({ levels }) {
  const makeRound = () => {
    const fams = sample(atLevels(RHYME_FAMILIES, levels), 3)
    const buckets = fams.map((f, i) => ({ key: f.key, label: f.label, hint: `like "${f.words[0]}"`, color: COLORS[i % COLORS.length] }))
    const items = fams.flatMap(f => sample(f.words, 4).map(w => ({ text: w, bucket: f.key })))
    return { buckets, items }
  }
  return <BucketSort prompt="Drag each word to the family it rhymes with" makeRound={makeRound} />
}
