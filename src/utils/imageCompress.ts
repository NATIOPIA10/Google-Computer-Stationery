export async function compressImageFile(
  file: File,
  maxBytes = 220000
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid or unsupported image format.'));
    el.src = dataUrl;
  });

  const attemptEncode = (maxDim: number, quality: number): string => {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  };

  let result = attemptEncode(1200, 0.78);
  if (result.length > maxBytes) {
    result = attemptEncode(960, 0.68);
  }
  if (result.length > maxBytes) {
    result = attemptEncode(760, 0.55);
  }
  if (result.length > 290000) {
    throw new Error('Image is too large even after compression. Please choose a smaller photo.');
  }
  return result;
}
