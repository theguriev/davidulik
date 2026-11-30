import { useEffect, useRef, useState, type RefObject } from 'react'

/// The camera as a barcode scanner: opens the back camera into the given
/// <video>, looks for a code a few times a second and reports each one it
/// reads. The browser's own BarcodeDetector where there is one (Chrome,
/// Android); the wasm ponyfill everywhere else (Safari on an iPad).
///
/// Cameras work only in a secure context — https or localhost.

export type ScannerState = 'starting' | 'scanning' | 'denied' | 'unavailable'

const FORMATS = ['ean_13', 'ean_8', 'code_128', 'code_39', 'itf', 'upc_a', 'qr_code'] as const

type Detector = Readonly<{
  detect: (source: HTMLVideoElement) => Promise<readonly Readonly<{ rawValue: string }>[]>
}>
type DetectorClass = new (options: { formats: string[] }) => Detector

const loadDetector = async (): Promise<Detector> => {
  const native = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector
  const Class: DetectorClass =
    native ?? ((await import('barcode-detector/ponyfill')).BarcodeDetector as DetectorClass)
  return new Class({ formats: [...FORMATS] })
}

const SCAN_EVERY_MS = 220

export const useScanner = (
  videoRef: RefObject<HTMLVideoElement | null>,
  onCode: (code: string) => void,
): ScannerState => {
  const [state, setState] = useState<ScannerState>('starting')
  // The latest callback, without restarting the camera when it changes.
  const onCodeRef = useRef(onCode)
  useEffect(() => {
    onCodeRef.current = onCode
  })

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined

    const run = async (): Promise<void> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState('unavailable')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
      } catch (error) {
        const denied =
          error instanceof DOMException &&
          (error.name === 'NotAllowedError' || error.name === 'SecurityError')
        if (!stopped) setState(denied ? 'denied' : 'unavailable')
        return
      }
      const video = videoRef.current
      if (stopped || !video) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      video.srcObject = stream
      await video.play().catch(() => undefined)

      let detector: Detector
      try {
        detector = await loadDetector()
      } catch {
        // The picture stays; codes are typed by hand.
        if (!stopped) setState('unavailable')
        return
      }
      if (stopped) return
      setState('scanning')

      const tick = async (): Promise<void> => {
        if (stopped) return
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          const found = await detector.detect(video).catch(() => [])
          const code = found[0]?.rawValue
          if (code && !stopped) onCodeRef.current(code)
        }
        timer = setTimeout(() => void tick(), SCAN_EVERY_MS)
      }
      void tick()
    }

    void run()
    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [videoRef])

  return state
}
