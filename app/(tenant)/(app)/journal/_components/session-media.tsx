'use client'

import { Camera, ImageUp, LoaderCircle, Trash2, Video } from '@/components/icons'
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  deleteJournalMedia,
  journalMediaContent,
  listJournalMedia,
  uploadJournalMedia,
  type JournalMedia,
} from '@/app/(tenant)/_api/journal-api'
import { Button } from '@/components/ui/button'
import { toast } from '@/lib/toast'

const fa = (value: number) => value.toLocaleString('fa-IR')

const sizeLabel = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${fa(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`
  return `${fa(Number((bytes / (1024 * 1024)).toFixed(1)))} مگابایت`
}

/**
 * Photos and videos attached to one journal session. Bytes are encrypted at rest by the API and
 * fetched through an authorized endpoint, so each attachment gets a short-lived local object URL.
 */
export function SessionMedia({ sessionId }: { sessionId: string }) {
  const [items, setItems] = useState<JournalMedia[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [caption, setCaption] = useState('')
  const [removingId, setRemovingId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const loadUrls = useCallback(async (media: JournalMedia[]) => {
    const entries = await Promise.all(
      media.map(async (item) => {
        try {
          const blob = await journalMediaContent(item.id)
          return [item.id, URL.createObjectURL(blob)] as const
        } catch {
          return [item.id, ''] as const
        }
      }),
    )
    return Object.fromEntries(entries.filter(([, url]) => url))
  }, [])

  useEffect(() => {
    let cancelled = false
    let created: Record<string, string> = {}

    void (async () => {
      try {
        const media = await listJournalMedia(sessionId)
        if (cancelled) return
        setItems(media)
        created = await loadUrls(media)
        if (!cancelled) setUrls(created)
      } catch {
        // Attachments are optional; a failed list must not break the journal page.
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      Object.values(created).forEach((url) => URL.revokeObjectURL(url))
    }
  }, [sessionId, loadUrls])

  const upload = async (file: File | null) => {
    if (!file) return

    setUploading(true)
    try {
      const created = await uploadJournalMedia(sessionId, file, caption)
      setItems((current) => [...current, created])
      setCaption('')
      if (inputRef.current) inputRef.current.value = ''

      try {
        const blob = await journalMediaContent(created.id)
        const url = URL.createObjectURL(blob)
        setUrls((current) => ({ ...current, [created.id]: url }))
      } catch {
        // The metadata row is still shown; the preview appears after a reload.
      }

      toast.success('پیوست ذخیره شد')
    } catch (error) {
      toast.error('بارگذاری پیوست ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setUploading(false)
    }
  }

  const remove = async (item: JournalMedia) => {
    setRemovingId(item.id)
    try {
      await deleteJournalMedia(item.id)
      setItems((current) => current.filter((row) => row.id !== item.id))
      setUrls((current) => {
        if (current[item.id]) URL.revokeObjectURL(current[item.id])
        const next = { ...current }
        delete next[item.id]
        return next
      })
      toast.success('پیوست حذف شد')
    } catch (error) {
      toast.error('حذف پیوست ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-dashed p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
          <Camera className="size-3.5" aria-hidden />
          عکس و ویدیوی جلسه
        </span>
        <span className="text-muted-foreground text-[11px]">
          {items.length > 0 ? `${fa(items.length)} پیوست، رمزنگاری‌شده` : 'پیوستی ندارد'}
        </span>
      </div>

      {loading ? (
        <div className="text-muted-foreground flex h-12 items-center gap-2 text-[11px]">
          <LoaderCircle className="size-3.5 animate-spin" />
          در حال بارگیری پیوست‌ها…
        </div>
      ) : items.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {items.map((item) => {
            const url = urls[item.id]
            const isVideo = item.kind === 1 || item.contentType.startsWith('video/')

            return (
              <li key={item.id} className="bg-muted/30 flex items-center gap-2 rounded-lg p-2">
                <div className="bg-muted flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg">
                  {url && !isVideo ? (
                    // Object URL for an authorized media response; next/image cannot optimize blobs.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={item.caption ?? 'پیوست جلسه'} className="size-full object-cover" />
                  ) : url && isVideo ? (
                    <video src={url} controls preload="metadata" className="size-full object-cover" />
                  ) : isVideo ? (
                    <Video className="text-muted-foreground size-5" aria-hidden />
                  ) : (
                    <Camera className="text-muted-foreground size-5" aria-hidden />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    {item.caption?.trim() || (isVideo ? 'ویدیو' : 'عکس')}
                  </p>
                  <p className="text-muted-foreground text-[11px]">{sizeLabel(item.sizeBytes)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void remove(item)}
                  disabled={removingId === item.id}
                  aria-label="حذف پیوست"
                  className="text-destructive hover:bg-destructive/10 rounded-lg p-1.5 disabled:opacity-50"
                >
                  {removingId === item.id ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground text-[11px] leading-5">
          می‌توانی از فرم حرکت یا حال جلسه عکس یا ویدیوی کوتاه پیوست کنی؛ فقط خودت و مربی‌ات آن را
          می‌بینید.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          maxLength={300}
          placeholder="توضیح کوتاه (اختیاری)"
          aria-label="توضیح پیوست"
          className="border-input bg-background focus-visible:ring-ring h-9 min-w-0 flex-1 rounded-lg border px-3 text-xs outline-none focus-visible:ring-2"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          id={`journal-media-${sessionId}`}
          onChange={(event) => void upload(event.target.files?.[0] ?? null)}
        />
        <Button asChild size="sm" variant="outline" disabled={uploading}>
          <label htmlFor={`journal-media-${sessionId}`} className="cursor-pointer">
            {uploading ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <ImageUp className="size-4" />
            )}
            {uploading ? 'در حال بارگذاری…' : 'افزودن عکس یا ویدیو'}
          </label>
        </Button>
      </div>
    </div>
  )
}
