import { createData, deleteData, readBlob, readData } from '@/core/http-service'

/** One encrypted photo or video attached to a workout journal entry. */
export interface JournalMedia {
  id: string
  sessionId: string
  kind: number
  contentType: string
  sizeBytes: number
  createdAt: string
  caption?: string | null
}

export const JOURNAL_MEDIA_KIND = { Image: 0, Video: 1 } as const

const BASE = 'journal/media'

export const uploadJournalMedia = (sessionId: string, file: File, caption?: string) => {
  const form = new FormData()
  form.append('File', file)
  form.append('SessionId', sessionId)
  if (caption?.trim()) form.append('Caption', caption.trim())

  return createData<FormData, JournalMedia>(BASE, form, undefined as never)
}

/** Attachments of the caller, optionally narrowed to one session. */
export const listJournalMedia = (sessionId?: string) =>
  readData<JournalMedia[]>(
    `${BASE}${sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''}`,
  )

/** Decrypted bytes; the API authorizes the caller before decrypting. */
export const journalMediaContent = (id: string) =>
  readBlob(`${BASE}/${encodeURIComponent(id)}/content`)

export const deleteJournalMedia = (id: string) =>
  deleteData(`${BASE}/${encodeURIComponent(id)}`)
