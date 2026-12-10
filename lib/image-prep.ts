"use client"

/**
 * Get a product photo ready for upload, in the admin's browser.
 *
 * Phone photos are often 5-12 MB, which is slow to send on mobile data. If the
 * browser can read the image we straighten it, shrink it to MAX_SIDE and re-save it
 * as a JPEG (usually a few hundred KB). The server tidies it up again either way,
 * so if the browser can't read the file we just send the original.
 */
const MAX_SIDE = 2000
const MIN_SIDE = 200
const SKIP_BELOW_BYTES = 1.5 * 1024 * 1024
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024

export class ImagePrepError extends Error {}

export type PreparedImage = { file: File; width: number; height: number; shrunk: boolean }

const isHeic = (file: File) => /\.(heic|heif)$/i.test(file.name) || /image\/hei[cf]/i.test(file.type)

export async function prepareProductImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith("image/") && !isHeic(file)) {
    throw new ImagePrepError("That isn't an image. Please choose a JPG, PNG or WebP photo.")
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  } catch {
    if (isHeic(file)) {
      throw new ImagePrepError("This browser can't open iPhone HEIC photos. Please export it as JPG, or upload from the phone itself.")
    }
    // Unknown to this browser; let the server try (it accepts more formats).
    if (file.size > MAX_UPLOAD_BYTES) throw new ImagePrepError("That photo is over 15 MB. Please choose a smaller one.")
    return { file, width: 0, height: 0, shrunk: false }
  }

  const { width, height } = bitmap
  if (Math.min(width, height) < MIN_SIDE) {
    bitmap.close()
    throw new ImagePrepError(`That photo is only ${width}×${height} pixels and would look blurry. Use one at least ${MIN_SIDE}px on each side.`)
  }

  const alreadyFine = file.type === "image/jpeg" && file.size <= SKIP_BELOW_BYTES && Math.max(width, height) <= MAX_SIDE
  if (alreadyFine) {
    bitmap.close()
    return { file, width, height, shrunk: false }
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    bitmap.close()
    return { file, width, height, shrunk: false }
  }
  ctx.fillStyle = "#ffffff" // transparent areas become white, not black
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9))
  if (!blob || blob.size >= file.size) {
    if (file.size > MAX_UPLOAD_BYTES) throw new ImagePrepError("That photo is over 15 MB. Please choose a smaller one.")
    return { file, width, height, shrunk: false }
  }

  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg"
  return { file: new File([blob], name, { type: "image/jpeg" }), width: w, height: h, shrunk: true }
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
