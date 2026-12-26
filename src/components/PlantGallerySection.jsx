import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Camera,
  Columns2,
  Rows2,
  Trash2,
  Check,
  Calendar,
  HardDrive,
  AlertTriangle,
  ArrowLeftRight,
} from 'lucide-react';
import {
  getPhotosByPlant,
  addCompressedPhoto,
  deletePhotoById,
} from '../utils/photoDb';
import { getLocalTodayIso, getDaysSinceDate } from '../utils/labCalculations';

export default function PlantGallerySection({
  plant,
  onPhotosChanged,
  onNotify,
}) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [dateInput, setDateInput] = useState(getLocalTodayIso);

  // Before & After Comparison mode
  const [compareMode, setCompareMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [stackMobile, setStackMobile] = useState(false);

  const fileInputRef = useRef(null);

  const loadPhotos = async () => {
    setLoading(true);
    try {
      const list = await getPhotosByPlant(plant.id);
      setPhotos(list);
      if (list.length >= 2 && selectedIds.length === 0) {
        // Default compare: oldest vs newest
        setSelectedIds([list[list.length - 1].id, list[0].id]);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'שגיאה בטעינת גלריית התמונות.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedIds([]);
    setCompareMode(false);
    loadPhotos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plant.id]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploading(true);
    try {
      const record = await addCompressedPhoto({
        plantId: plant.id,
        file,
        caption: captionInput,
        takenAt: dateInput || getLocalTodayIso(),
      });
      setCaptionInput('');
      await loadPhotos();
      if (onPhotosChanged) onPhotosChanged();
      const kb = Math.max(1, Math.round(record.sizeBytes / 1024));
      if (onNotify) {
        onNotify(`התמונה נדחסה (${kb}KB) ונשמרה ב-IndexedDB.`);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'שגיאה בדחיסה או שמירת התמונה.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeletePhoto = async (photoId) => {
    try {
      await deletePhotoById(photoId);
      setSelectedIds((prev) => prev.filter((id) => id !== photoId));
      await loadPhotos();
      if (onPhotosChanged) onPhotosChanged();
      if (onNotify) onNotify('התמונה נמחקה מהגלריה.');
    } catch {
      setErrorMsg('שגיאה במחיקת התמונה.');
    }
  };

  const toggleSelectForCompare = (photoId) => {
    setSelectedIds((prev) => {
      if (prev.includes(photoId)) {
        return prev.filter((id) => id !== photoId);
      }
      if (prev.length >= 2) {
        return [prev[1], photoId];
      }
      return [...prev, photoId];
    });
  };

  const toggleCompareMode = () => {
    if (!compareMode && photos.length >= 2 && selectedIds.length < 2) {
      setSelectedIds([photos[photos.length - 1].id, photos[0].id]);
    }
    setCompareMode((v) => !v);
  };

  const comparedPair = useMemo(() => {
    if (selectedIds.length !== 2) return null;
    const first = photos.find((p) => p.id === selectedIds[0]);
    const second = photos.find((p) => p.id === selectedIds[1]);
    if (!first || !second) return null;

    // Sort chronologically so "לפני" is earlier and "אחרי" is later
    const sorted = [first, second].sort((a, b) =>
      `${a.takenAt}_${a.createdAt}`.localeCompare(`${b.takenAt}_${b.createdAt}`)
    );
    const before = sorted[0];
    const after = sorted[1];
    const d1 = getDaysSinceDate(before.takenAt);
    const d2 = getDaysSinceDate(after.takenAt);
    const diffDays =
      d1 !== null && d2 !== null ? Math.abs(d1 - d2) : null;

    return { before, after, diffDays };
  }, [photos, selectedIds]);

  const totalKb = useMemo(() => {
    const bytes = photos.reduce((acc, p) => acc + (p.sizeBytes || 0), 0);
    return Math.round(bytes / 1024);
  }, [photos]);

  return (
    <div className="space-y-4 text-xs">
      {/* Upload & Compression Card */}
      <div className="rounded-2xl bg-slate-950/80 border border-zinc-800 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-zinc-100 text-sm">
              הוספת תמונת מעקב
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400 lab-num">
            <HardDrive className="w-3 h-3 text-emerald-400" />
            IndexedDB • {totalKb} KB
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-zinc-400 mb-1">תאריך צילום</label>
            <input
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100 lab-num focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">
              תיאור קצר (אופציונלי)
            </label>
            <input
              type="text"
              placeholder="למשל: פריצת לבלוב בהרכבה / צבע עלים"
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <label
          className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition cursor-pointer min-h-[46px] ${
            uploading
              ? 'bg-zinc-800 text-zinc-400 cursor-wait'
              : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 active:scale-[0.99]'
          }`}
        >
          <Camera className="w-4 h-4 stroke-[2.3]" />
          <span>{uploading ? 'דוחס ושומר תמונה...' : 'הוסף תמונה (מצלמה / גלריה)'}</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <p className="text-[11px] text-zinc-500 leading-snug">
          דחיסה אוטומטית בצד הלקוח (עד 1000px רוחב, JPEG 0.75) ושמירה ב-IndexedDB
          למניעת עומס על זיכרון הדפדפן.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-amber-400/10 border border-amber-400/35 p-3 text-amber-300"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Compare Mode Controls */}
      {photos.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/70 border border-zinc-800 p-3">
          <button
            type="button"
            onClick={toggleCompareMode}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition min-h-[38px] ${
              compareMode
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-zinc-900 text-emerald-400 border-emerald-500/35 hover:bg-zinc-800'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>
              {compareMode ? 'סגור השוואת לפני ואחרי' : 'השוואת לפני ואחרי'}
            </span>
          </button>

          {compareMode && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-zinc-400">
                נבחרו {selectedIds.length}/2
              </span>
              <button
                type="button"
                onClick={() => setStackMobile((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200"
                title="החלף תצוגה זו לצד זו / אחת מעל השנייה"
              >
                {stackMobile ? (
                  <>
                    <Columns2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>זו לצד זו</span>
                  </>
                ) : (
                  <>
                    <Rows2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>זו מעל זו</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* BEFORE & AFTER VIEWPORT */}
      {compareMode && (
        <div className="rounded-2xl bg-slate-950 border border-emerald-500/35 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-400 text-sm">
              השוואת התפתחות: לפני מול אחרי
            </span>
            {comparedPair?.diffDays !== null &&
              comparedPair?.diffDays !== undefined && (
                <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  הפרש: {comparedPair.diffDays} ימים
                </span>
              )}
          </div>

          {!comparedPair ? (
            <p className="text-zinc-400 py-4 text-center">
              בחר 2 תמונות מתוך הגלריה למטה כדי להציג אותן בהשוואה.
            </p>
          ) : (
            <div
              className={`grid gap-2.5 ${
                stackMobile ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {/* BEFORE */}
              <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-2.5 py-1.5 bg-zinc-900 border-b border-zinc-800">
                  <span className="rounded bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    לפני
                  </span>
                  <span className="text-[11px] font-bold text-zinc-200 lab-num">
                    {comparedPair.before.takenAt}
                  </span>
                </div>
                <img
                  src={comparedPair.before.dataUrl}
                  alt={`לפני - ${comparedPair.before.takenAt}`}
                  className="w-full aspect-square object-cover bg-slate-950"
                />
                {comparedPair.before.caption && (
                  <p className="p-2 text-[11px] text-zinc-300 truncate">
                    {comparedPair.before.caption}
                  </p>
                )}
              </div>

              {/* AFTER */}
              <div className="rounded-xl bg-zinc-900 border border-emerald-500/35 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-2.5 py-1.5 bg-zinc-900 border-b border-zinc-800">
                  <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    אחרי
                  </span>
                  <span className="text-[11px] font-bold text-zinc-100 lab-num">
                    {comparedPair.after.takenAt}
                  </span>
                </div>
                <img
                  src={comparedPair.after.dataUrl}
                  alt={`אחרי - ${comparedPair.after.takenAt}`}
                  className="w-full aspect-square object-cover bg-slate-950"
                />
                {comparedPair.after.caption && (
                  <p className="p-2 text-[11px] text-zinc-200 truncate">
                    {comparedPair.after.caption}
                  </p>
                )}
              </div>
            </div>
          )}
          <p className="text-[11px] text-zinc-400">
            טיפ: לחץ על כל שתי תמונות ברשימה למטה כדי להחליף את התמונות המושוות.
          </p>
        </div>
      )}

      {/* Photo Timeline Grid */}
      {loading ? (
        <p className="text-center text-zinc-500 py-6">טוען גלריה...</p>
      ) : photos.length === 0 ? (
        <div className="rounded-2xl bg-slate-950/50 border border-zinc-800/80 p-6 text-center space-y-2">
          <Camera className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-zinc-400 font-medium">
            עדיין אין תמונות בתיק של {plant.name}.
          </p>
          <p className="text-[11px] text-zinc-500">
            צלם את מצב העלווה, ההרכבות או השורשים כדי לעקוב אחרי ההתפתחות לאורך
            זמן.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {photos.map((photo) => {
            const isSelected = selectedIds.includes(photo.id);
            const kb = Math.max(1, Math.round((photo.sizeBytes || 0) / 1024));
            return (
              <div
                key={photo.id}
                onClick={() => {
                  if (compareMode) toggleSelectForCompare(photo.id);
                }}
                className={`group relative rounded-xl bg-slate-950 border overflow-hidden transition ${
                  compareMode ? 'cursor-pointer' : ''
                } ${
                  compareMode && isSelected
                    ? 'border-emerald-400 ring-2 ring-emerald-500/40'
                    : 'border-zinc-800'
                }`}
              >
                <div className="relative aspect-square bg-zinc-950">
                  <img
                    src={photo.dataUrl}
                    alt={photo.caption || `תמונת מעקב ${photo.takenAt}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />

                  {compareMode && (
                    <span
                      className={`absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-lg border text-xs font-bold ${
                        isSelected
                          ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                          : 'bg-black/65 border-zinc-600 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}

                  {!compareMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePhoto(photo.id);
                      }}
                      aria-label="מחק תמונה"
                      className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/70 text-zinc-300 hover:text-red-400 border border-zinc-700/80"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-zinc-200 lab-num">
                      <Calendar className="w-3 h-3 text-emerald-400" />
                      {photo.takenAt}
                    </span>
                    <span className="text-[10px] text-zinc-500 lab-num">
                      {kb}KB
                    </span>
                  </div>
                  {photo.caption && (
                    <p className="text-[11px] text-zinc-300 line-clamp-2 leading-snug">
                      {photo.caption}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
