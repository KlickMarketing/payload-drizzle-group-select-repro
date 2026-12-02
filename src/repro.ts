import fs from 'fs'
import { getPayload } from 'payload'

import config from './payload.config'
import { sqlLog } from './sql-log'

fs.rmSync('repro.db', { force: true })

const payload = await getPayload({ config })

await payload.create({
  collection: 'posts',
  data: { slug: 'hello', meta: { tags: [{ name: 'a' }, { name: 'b' }] } },
})

async function show(label: string, select: Record<string, true>) {
  sqlLog.queries = []
  sqlLog.enabled = true
  const result = await payload.find({ collection: 'posts', select, pagination: false })
  sqlLog.enabled = false
  console.log(`\n=== select: ${label} ===`)
  for (const q of sqlLog.queries) console.log(q)
  console.log('-> joins posts_meta_tags:', sqlLog.queries.some((q) => q.includes('posts_meta_tags')))
  console.log('-> doc:', JSON.stringify(result.docs[0]))
}

await show('{ slug: true }', { slug: true })
await show('{ slug: true, meta: true }', { slug: true, meta: true })

process.exit(0)
