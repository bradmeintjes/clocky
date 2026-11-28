import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { ClockyDB } from './db'
import { ulid } from './ulid'

describe('ClockyDB', () => {
  it('stores entries and finds them by project in start order', async () => {
    const db = new ClockyDB('test-' + ulid())
    const projectId = ulid()
    const base = { projectId, task: '', description: '', tagIds: [], breaks: [], tz: 'UTC', attachmentIds: [], updatedAt: 0 }
    await db.entries.bulkAdd([
      { ...base, id: ulid(), start: 2000, end: 3000 },
      { ...base, id: ulid(), start: 1000, end: 1500 },
      { ...base, id: ulid(), projectId: 'other', start: 500, end: 900 },
    ])
    const rows = await db.entries
      .where('[projectId+start]')
      .between([projectId, Dexie.minKey], [projectId, Dexie.maxKey])
      .toArray()
    expect(rows.map((r) => r.start)).toEqual([1000, 2000])
    db.close()
  })
})

describe('v3 upgrade', () => {
  it('moves projects from the old palette to the muted one and marks them for sync', async () => {
    const name = 'test-' + ulid()
    const old = new Dexie(name)
    old.version(2).stores({ projects: 'id, updatedAt' })
    await old.table('projects').bulkAdd([
      { id: 'a', name: 'A', color: '#E5484D', updatedAt: 1 },
      { id: 'b', name: 'B', color: '#123456', updatedAt: 1 },
    ])
    old.close()
    const db = new ClockyDB(name)
    const a = await db.projects.get('a')
    const b = await db.projects.get('b')
    expect(a?.color).toBe('#B85C6A')
    expect(a?.dirty).toBe(1)
    expect(a!.updatedAt).toBeGreaterThan(1)
    expect(b).toMatchObject({ color: '#123456', updatedAt: 1 })
    expect(b?.dirty).toBeUndefined()
    db.close()
  })
})
