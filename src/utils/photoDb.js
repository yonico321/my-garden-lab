// Client-side Canvas image compression (max 1000px width, JPEG 0.75) + IndexedDB storage engine

const DB_NAME = 'garden_water_lab_photos_db';
const DB_VERSION = 1;
const STORE_NAME = 'plant_photos';

function openPhotoDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB אינו נתמך בדפדפן זה.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_plant', 'plantId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('שגיאה בפתיחת IndexedDB.'));
  });
}

export function compressImageFile(file, { maxWidth = 1000, quality = 0.75 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('נא לבחור קובץ תמונה תקין.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('שגיאה בקריאת קובץ התמונה.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('שגיאה בפענוח התמונה.'));
      img.onload = () => {
        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (targetWidth > maxWidth) {
          const ratio = maxWidth / targetWidth;
          targetWidth = maxWidth;
          targetHeight = Math.max(1, Math.round(targetHeight * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('שגיאה ביצירת Canvas לדחיסת תמונה.'));
          return;
        }

        // Fill dark background in case of transparent PNG conversion to JPEG
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const approxBytes = Math.round((dataUrl.length * 3) / 4);

        resolve({
          dataUrl,
          width: targetWidth,
          height: targetHeight,
          sizeBytes: approxBytes,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function getPhotosByPlant(plantId) {
  const db = await openPhotoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('by_plant');
    const req = index.getAll(plantId);
    req.onsuccess = () => {
      const list = Array.isArray(req.result) ? req.result : [];
      list.sort((a, b) => (b.takenAt || '').localeCompare(a.takenAt || ''));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getPhotoCountsByPlant() {
  try {
    const db = await openPhotoDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const counts = {};
        for (const item of req.result || []) {
          counts[item.plantId] = (counts[item.plantId] || 0) + 1;
        }
        resolve(counts);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}

export async function addCompressedPhoto({ plantId, file, caption = '', takenAt }) {
  const compressed = await compressImageFile(file, {
    maxWidth: 1000,
    quality: 0.75,
  });

  const record = {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    plantId,
    dataUrl: compressed.dataUrl,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.sizeBytes,
    caption: caption.trim(),
    takenAt: takenAt || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  };

  const db = await openPhotoDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return record;
}

export async function deletePhotoById(photoId) {
  const db = await openPhotoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(photoId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePhotosByPlantId(plantId) {
  try {
    const existing = await getPhotosByPlant(plantId);
    if (existing.length === 0) return;
    const db = await openPhotoDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const item of existing) {
        store.delete(item.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup errors if IndexedDB is unavailable
  }
}
