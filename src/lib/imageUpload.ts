/**
 * Prepares image files picked on mobile (Samsung Android camera/gallery) or desktop
 * into PNG/JPEG/WEBP base64 data URLs under the 3 MB server upload limit.
 */
export async function prepareImageDataUrl(file: File): Promise<string> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const isNativeSupported =
    file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';

  // Small already-supported files (<= 1.8 MB) can pass straight through without canvas re-encoding
  if (isNativeSupported && file.size <= 1.8 * 1024 * 1024) {
    return rawDataUrl;
  }

  return compressViaCanvas(rawDataUrl, file.type === 'image/png' ? 'image/png' : 'image/jpeg');
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Surat faylini o‘qishda xatolik yuz berdi'));
    reader.readAsDataURL(file);
  });
}

function compressViaCanvas(
  srcDataUrl: string,
  targetMime: 'image/jpeg' | 'image/png'
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(srcDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      let out = canvas.toDataURL('image/jpeg', 0.86);
      if (targetMime === 'image/png') {
        const pngOut = canvas.toDataURL('image/png');
        // Approximate decoded size check (< 2.7 MB)
        if (pngOut.length * 0.75 < 2.7 * 1024 * 1024) {
          out = pngOut;
        }
      }
      resolve(out);
    };
    img.onerror = () => reject(new Error("Qo'llab-quvvatlanadigan PNG, JPEG yoki WEBP surat tanlang"));
    img.src = srcDataUrl;
  });
}
