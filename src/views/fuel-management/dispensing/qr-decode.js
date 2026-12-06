// Decode QR dari frame kamera lewat jsQR (src/vendor/jsqr, Apache-2.0). Dipakai bila BarcodeDetector tidak ada (iPhone Safari).
// jsQR dimuat dengan dynamic import supaya tidak membebani halaman lain. Tanpa React agar bisa dites dengan node --test.
let jsqrPromise = null;

export const loadJsQr = () => {
  if (!jsqrPromise) {
    jsqrPromise = import('../../../vendor/jsqr/jsQR').then((m) => {
      const fn = [m?.default?.default, m?.default, m].find((x) => typeof x === 'function');
      if (!fn) throw new Error('jsQR gagal dimuat');
      return fn;
    });
    jsqrPromise.catch(() => {
      jsqrPromise = null;
    });
  }
  return jsqrPromise;
};

// imageData: { data: Uint8ClampedArray RGBA, width, height }. Kembalian teks QR atau null.
export const decodeQrImageData = async (imageData) => {
  if (!imageData?.data || !imageData.width || !imageData.height) return null;
  const jsQR = await loadJsQr();
  const res = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
  return res?.data || null;
};

// Ambil satu frame dari <video> ke canvas (sisi terpanjang dibatasi agar ringan di HP).
export const frameToImageData = (video, canvas, maxSide = 640) => {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;
  const scale = Math.min(1, maxSide / Math.max(vw, vh));
  const w = Math.round(vw * scale);
  const h = Math.round(vh * scale);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(video, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
};
