/// A phone camera's photo is 3–12 MB; the proof of a closed pack needs to be
/// readable, not printable. Downsized to 1280 px on the long side and saved as
/// JPEG — a couple of hundred kilobytes, well under the service's limit.

const MAX_SIDE = 1280
const QUALITY = 0.72

export const downscalePhoto = async (file: Blob): Promise<string> => {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('2d canvas is unavailable')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', QUALITY)
  } finally {
    bitmap.close()
  }
}
