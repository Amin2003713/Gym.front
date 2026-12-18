'use client'

import { Loader2, QrCode, RefreshCw } from 'lucide-react'
import QRCode from 'qrcode'
import { useCallback, useEffect, useState } from 'react'

import { getGymPass, refreshGymPass } from '@/app/(tenant)/_api/training-api'
import type { GymPass } from '@/app/(tenant)/_model/training.types'
import { Button } from '@/components/ui/button'
import { toast } from '@/lib/toast'

const dateFmt = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' })

/**
 * The member's gym pass: a QR code generated locally from the pass code the API issued. The pass
 * rotates on demand; the image never leaves the browser.
 */
export function GymPassCard() {
  const [pass, setPass] = useState<GymPass | null>(null)
  const [image, setImage] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const renderQr = useCallback(async (code: string) => {
    const styles = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null
    const dark = styles?.getPropertyValue('--foreground').trim() || '#1B1A1B'
    const light = styles?.getPropertyValue('--card').trim() || '#FBF9F5'

    return QRCode.toDataURL(code, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark, light },
    })
  }, [])

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const loaded = await getGymPass()

        if (cancelled) return

        setPass(loaded)
        setImage(await renderQr(loaded.code))
      } catch (error) {
        if (!cancelled)
          toast.error('دریافت گذر باشگاه ناموفق بود', {
            description: error instanceof Error ? error.message : undefined,
          })
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [renderQr])

  const refresh = async () => {
    setRefreshing(true)

    try {
      const updated = await refreshGymPass()
      setPass(updated)
      setImage(await renderQr(updated.code))
      toast.success('کد گذر تازه شد')
    } catch (error) {
      toast.error('تازه‌سازی گذر ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <section className="bg-card space-y-3 rounded-2xl border p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <QrCode className="text-primary size-4" aria-hidden />
            گذر باشگاه
          </h2>
          <p className="text-muted-foreground mt-0.5 text-[11px] leading-5">
            این کد را در ورودی باشگاه نشان بده. کد فقط برای شناسایی توست؛ آن را با دیگران به اشتراک
            نگذار.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing || loading}>
          <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
          کد جدید
        </Button>
      </div>

      {loading ? (
        <div className="text-muted-foreground flex h-40 items-center justify-center gap-2 text-xs">
          <Loader2 className="size-4 animate-spin" />
          در حال ساخت کد…
        </div>
      ) : pass && image ? (
        <div className="flex flex-col items-center gap-3 py-2">
          {/* Data URL generated locally from the pass code. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={`کد گذر ${pass.code}`}
            className="border-input bg-card size-52 rounded-xl border p-2"
          />
          <p className="font-mono text-sm font-bold tracking-widest" dir="ltr">
            <bdi>{pass.code}</bdi>
          </p>
          <p className="text-muted-foreground text-[11px]">
            اعتبار تا {dateFmt.format(new Date(pass.expiresAtUtc))}
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground py-6 text-center text-xs">
          گذر باشگاه در دسترس نیست. بعداً دوباره سر بزن.
        </p>
      )}
    </section>
  )
}
