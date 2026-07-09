import BucketSort from './engines/BucketSort'
import { SYLLABLE_TYPES, SYLLABLE_TYPE_ITEMS, sample } from '../lib/data'

export default function SyllableTypeSorting() {
  // Always show all 6 syllable types
  const makeRound = () => {
    const buckets = SYLLABLE_TYPES.map(t => ({ key: t.key, label: t.label, hint: t.hint, color: t.color }))
    const items = SYLLABLE_TYPES.flatMap(t => {
      const pool = SYLLABLE_TYPE_ITEMS.filter(it => it.type === t.key)
      return sample(pool, 2).map(it => ({ text: it.text, bucket: t.key }))
    })
    return { buckets, items }
  }

  return <BucketSort prompt="Sort each word or syllable into its type" makeRound={makeRound} columns={3} />
}
