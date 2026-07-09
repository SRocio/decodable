import BucketSort from './engines/BucketSort'
import { MORPHEME_TYPES, MORPHEME_ITEMS, sample } from '../lib/data'

export default function MorphemeSorting() {
  const makeRound = () => {
    const buckets = MORPHEME_TYPES.map(t => ({ key: t.key, label: t.label, hint: t.hint, color: t.color }))
    const items = MORPHEME_TYPES.flatMap(t =>
      sample(MORPHEME_ITEMS.filter(i => i.type === t.key), 4).map(i => ({ text: i.text, bucket: t.key }))
    )
    return { buckets, items }
  }
  return <BucketSort prompt="Sort each word part: prefix, root, or suffix" makeRound={makeRound} columns={3} />
}
