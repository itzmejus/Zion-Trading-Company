const MAX_SIDE = 1000

/** Shrinks a photo in the browser to a small JPEG, so it uploads quickly. */
export async function resizeImage(file: File): Promise<File> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()

    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Canvas is not available")
    context.fillStyle = "#fff" // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.8)
    )
    if (!blob) throw new Error("Could not convert the image")
    return new File([blob], "product.jpg", { type: "image/jpeg" })
  } finally {
    URL.revokeObjectURL(url)
  }
}
