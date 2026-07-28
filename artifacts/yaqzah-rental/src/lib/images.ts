/**
 * Convert any File/Blob to a compressed Base64 data URL.
 *
 * - format 'jpeg'  → JPEG (default): white background fill prevents transparent
 *                    PNG areas from turning black; smaller file size.
 * - format 'png'   → PNG: preserves full alpha transparency.
 *                    Use this for stamps / logos that need a transparent background.
 *
 * The internal Blob URL is created only to load the image onto a canvas and is
 * revoked immediately — it never reaches React state or the DOM.
 * The returned data URL is self-contained: works in editor, print, PDF, and
 * archived records.
 */
export function fileToBase64(
  file: File,
  maxWidth = 900,
  quality = 0.82,
  format: 'jpeg' | 'png' = 'jpeg',
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const tempUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(tempUrl); // freed immediately, never stored

      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('canvas unavailable')); return; }

      if (format === 'jpeg') {
        // Fill white so any transparent areas in the source become white, not black.
        // JPEG has no alpha channel; without this fill, the browser renders
        // transparent pixels as black on the canvas.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      // For PNG we draw directly — canvas starts fully transparent, preserving alpha.

      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl =
        format === 'png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', quality);

      resolve(dataUrl);
    };

    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      reject(new Error('image load failed'));
    };

    img.src = tempUrl;
  });
}
