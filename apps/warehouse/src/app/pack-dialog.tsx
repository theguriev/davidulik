import { Camera, ScanBarcode } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { usePhotoPack, useScanPack } from '@/api/queries'
import type { Position } from '@/api/types'
import { errorText } from '@/domain/errors'
import { openPackNumbers, packProgress } from '@/domain/invoices'
import { t } from '@/i18n'
import { cn } from '@/lib/cn'
import { Button } from '@/ui/button'
import { Field } from '@/ui/field'
import { InlineBanner } from '@/ui/inline-banner'
import { Modal } from '@/ui/overlays'
import { Spinner } from '@/ui/spinner'
import { downscalePhoto } from './photo'
import { useScanner } from './use-scanner'

/// «Вікно вибору» — how a pack of the position gets closed:
///
///   choice ─┬─ scan    the camera reads the barcode; the service finds the
///           │          pack by it and closes it — no picking by hand
///           └─ photo   for a pack whose code cannot be read: a photo and the
///                      pack's number
///
/// `position` is the live one from the invoice query, so the counter in the
/// subtitle moves as packs close.
export const PackDialog = ({
  invoiceId,
  position,
  onClose,
}: {
  invoiceId: string
  position: Position | null
  onClose: () => void
}) =>
  // Keyed by the position: opening it for another row starts from the choice.
  position ? (
    <PackFlow key={position.id} invoiceId={invoiceId} position={position} onClose={onClose} />
  ) : null

type Step = 'choice' | 'scan' | 'photo'

function PackFlow({
  invoiceId,
  position,
  onClose,
}: {
  invoiceId: string
  position: Position
  onClose: () => void
}) {
  const [step, setStep] = useState<Step>('choice')
  const { closed, total } = packProgress([position])
  const title =
    step === 'scan' ? t.pack.scanTitle : step === 'photo' ? t.pack.photoTitle : t.pack.choiceTitle

  return (
    <Modal
      open
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={title}
      description={t.pack.subtitle(position.name, closed, total)}
    >
      {step === 'choice' ? (
        <>
          <div className="flex flex-col gap-2.5">
            <ChoiceButton primary icon={<ScanBarcode />} onClick={() => setStep('scan')}>
              {t.pack.scan}
            </ChoiceButton>
            <ChoiceButton icon={<Camera />} onClick={() => setStep('photo')}>
              {t.pack.photo}
            </ChoiceButton>
          </div>
          <Button variant="quiet" onClick={onClose}>
            {t.app.cancel}
          </Button>
        </>
      ) : step === 'scan' ? (
        <ScanStep invoiceId={invoiceId} onBack={() => setStep('choice')} onClose={onClose} />
      ) : (
        <PhotoStep position={position} onBack={() => setStep('choice')} onClose={onClose} />
      )}
    </Modal>
  )
}

const ChoiceButton = ({
  primary = false,
  icon,
  onClick,
  children,
}: {
  primary?: boolean
  icon: React.ReactNode
  onClick: () => void
  children: React.ReactNode
}) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      'flex h-16 items-center gap-3.5 rounded-[14px] px-5 text-left text-body font-semibold transition-[filter] hover:brightness-[0.97] active:brightness-95',
      '[&_svg]:size-6 [&_svg]:stroke-[1.75]',
      primary
        ? 'bg-accent text-ink'
        : 'bg-surface-2 text-text shadow-[inset_0_0_0_1px_var(--surface-3)]',
    )}
  >
    <span aria-hidden="true">{icon}</span>
    {children}
  </button>
)

/// The same code read again within this window is the camera still looking at
/// the pack that was just closed, not a second pack.
const SAME_CODE_MS = 3000

function ScanStep({
  invoiceId,
  onBack,
  onClose,
}: {
  invoiceId: string
  onBack: () => void
  onClose: () => void
}) {
  const scan = useScanPack(invoiceId)
  const videoRef = useRef<HTMLVideoElement>(null)
  const last = useRef<{ code: string; at: number } | null>(null)
  const [manual, setManual] = useState('')

  const submit = (raw: string, fromCamera: boolean) => {
    const code = raw.trim()
    if (code === '' || scan.isPending) return
    const now = Date.now()
    if (fromCamera && last.current?.code === code && now - last.current.at < SAME_CODE_MS) return
    last.current = { code, at: now }
    scan.mutate(code, { onSuccess: () => setManual('') })
  }

  const camera = useScanner(videoRef, (code) => submit(code, true))
  const cameraOff = camera === 'denied' || camera === 'unavailable'

  const onManual = (event: FormEvent) => {
    event.preventDefault()
    submit(manual, false)
  }

  return (
    <>
      <div
        role="img"
        aria-label={t.pack.viewfinder}
        className="relative flex h-[260px] items-center justify-center overflow-hidden rounded-[16px] bg-surface-2"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className={cn('absolute inset-0 size-full object-cover', cameraOff && 'hidden')}
        />
        {camera === 'starting' ? (
          <span role="status" className="relative flex items-center gap-2 text-caption text-muted">
            <Spinner className="size-4" />
            {t.pack.cameraStarting}
          </span>
        ) : null}
        {camera === 'scanning' ? (
          <div aria-hidden="true" className="relative h-[150px] w-[240px]">
            <span className="absolute top-0 left-0 size-8 rounded-tl-[12px] border-t-[3px] border-l-[3px] border-white" />
            <span className="absolute top-0 right-0 size-8 rounded-tr-[12px] border-t-[3px] border-r-[3px] border-white" />
            <span className="absolute bottom-0 left-0 size-8 rounded-bl-[12px] border-b-[3px] border-l-[3px] border-white" />
            <span className="absolute right-0 bottom-0 size-8 rounded-br-[12px] border-r-[3px] border-b-[3px] border-white" />
            <span className="absolute top-1/2 right-5 left-5 h-0.5 animate-[scan-line_1.6s_ease-in-out_infinite_alternate] rounded-full bg-accent" />
          </div>
        ) : null}
        {cameraOff ? (
          <p className="relative max-w-[300px] px-4 text-center text-caption text-text-2">
            {camera === 'denied' ? t.pack.cameraDenied : t.pack.cameraUnavailable}
          </p>
        ) : null}
      </div>

      {scan.isPending ? (
        <InlineBanner kind="info" message={t.pack.checking} />
      ) : scan.isError ? (
        <InlineBanner kind="error" message={errorText(scan.error)} />
      ) : scan.isSuccess ? (
        <InlineBanner
          kind="done"
          message={t.pack.closed(scan.data.closed.positionName, scan.data.closed.packNumber)}
        />
      ) : (
        <p className="text-center text-callout text-pretty text-text-2">{t.pack.scanHint}</p>
      )}

      <form onSubmit={onManual} className="flex items-end gap-2" noValidate>
        <Field
          label={t.pack.manualLabel}
          value={manual}
          onChange={(event) => setManual(event.target.value)}
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
          className="min-w-0 flex-1"
        />
        <Button
          type="submit"
          variant="secondary"
          large
          disabled={manual.trim() === ''}
          busy={scan.isPending}
        >
          {t.pack.manualSubmit}
        </Button>
      </form>

      <div className="flex items-center justify-between gap-2">
        <Button variant="quiet" className="-ml-3.5" onClick={onBack}>
          {t.app.back}
        </Button>
        <Button variant="quiet" className="-mr-3.5" onClick={onClose}>
          {scan.isSuccess ? t.app.done : t.app.cancel}
        </Button>
      </div>
    </>
  )
}

function PhotoStep({
  position,
  onBack,
  onClose,
}: {
  position: Position
  onBack: () => void
  onClose: () => void
}) {
  const photoPack = usePhotoPack(position.id)
  const open = openPackNumbers(position)
  const inputRef = useRef<HTMLInputElement>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [photoFailed, setPhotoFailed] = useState(false)
  // One pack left: there is nothing to choose, so the number is filled in.
  const [packNumber, setPackNumber] = useState(open.length === 1 ? String(open[0]) : '')

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setPhotoFailed(false)
    try {
      setPhoto(await downscalePhoto(file))
    } catch {
      setPhotoFailed(true)
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!photo || packNumber.trim() === '') return
    photoPack.mutate({ packNumber: packNumber.trim(), photo }, { onSuccess: onClose })
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="relative flex h-[260px] flex-col items-center justify-center gap-4 overflow-hidden rounded-[16px] bg-surface-2">
        {photo ? (
          <img
            src={photo}
            alt={t.pack.photoAlt}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <Camera aria-hidden="true" className="size-10 text-muted" strokeWidth={1.5} />
        )}
        <Button
          variant="secondary"
          className={cn(
            'relative [--button:var(--surface)]',
            photo && 'absolute bottom-3 shadow-e2',
          )}
          onClick={() => inputRef.current?.click()}
        >
          {photo ? t.pack.retakePhoto : t.pack.addPhoto}
        </Button>
        {/* `capture` opens the back camera straight away on a phone or tablet;
            a desktop falls back to the file picker. */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void onFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>

      {photoFailed ? <InlineBanner kind="error" message={t.pack.photoFailed} /> : null}

      <Field
        label={t.pack.packNumber}
        hint={open.length > 0 ? t.pack.packNumberHint(open) : undefined}
        value={packNumber}
        onChange={(event) => setPackNumber(event.target.value)}
        inputMode="numeric"
        autoComplete="off"
      />

      {photoPack.isError ? (
        <InlineBanner kind="error" message={errorText(photoPack.error)} />
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center">
          <Button variant="quiet" className="-ml-3.5" onClick={onBack}>
            {t.app.back}
          </Button>
          <Button variant="quiet" onClick={onClose}>
            {t.app.cancel}
          </Button>
        </div>
        <Button
          type="submit"
          variant="primary"
          className="min-w-[132px]"
          disabled={!photo || packNumber.trim() === ''}
          busy={photoPack.isPending}
        >
          {photoPack.isPending ? t.pack.adding : t.pack.add}
        </Button>
      </div>
    </form>
  )
}
