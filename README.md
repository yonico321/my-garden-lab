# הגינה שלי ומעבדת מים (PWA)

אפליקציית Progressive Web App (PWA) בעברית מלאה (RTL) ובמצב כהה בלבד (`Slate-950` / `Zinc-900` עם הדגשות `Emerald-500` והתראות `Amber-400`) לניהול גינון, תיק רפואי לצמחים, מעקב הרכבות ומעבדת מים ודישון.

## טכנולוגיות
- **React 19 + Vite 6** (`base: './'` להתאמה מלאה לנתיב יחסי ב-GitHub Pages)
- **Tailwind CSS v4**
- **Lucide React**
- **PWA מלא לעבודה אופליין**: `public/manifest.json` + `public/sw.js` + אייקונים מותאמים (`192x192`, `512x512`).
- **אחסון מקומי מלא (`localStorage`)** עם ייצוא ושחזור מקובץ גיבוי `JSON`.

## הרצה מקומית
```bash
npm install
npm run dev
```

## בנייה והעלאה ל-GitHub Pages
```bash
npm run build
```
הפרויקט כולל גם תהליך פריסה אוטומטי מוכן בקובץ `.github/workflows/deploy-pages.yml`:
1. דחוף את הקוד לריפוזיטורי ב-GitHub לענף `main`.
2. בהגדרות הריפוזיטורי (**Settings → Pages**), בחר ב-**Build and deployment → Source: GitHub Actions**.
3. האפליקציה תיבנה ותיפרס אוטומטית כ-PWA מלאה העובדת גם ללא חיבור רשת.
