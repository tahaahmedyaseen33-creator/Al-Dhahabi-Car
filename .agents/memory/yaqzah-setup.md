---
name: Yaqzah full-stack setup
description: Architecture decisions and quirks for the مكتب اليقظة car rental app.
---

## Stack
- API server on PORT=8080 (env), Vite proxy VITE_API_PORT=8080
- JWT in httpOnly cookies, bcrypt, multer uploads to /uploads/
- Drizzle ORM + PostgreSQL; use `pnpm --filter @workspace/db run push` for schema changes

## Header image
- New header: `attached_assets/IMG_٢٠٢٦٠٧٢٠_٠٢٠١٤٨_1784503186873.png` (imported as `@assets/...` in TSX)
- CSS class: `.contract-header` → `.contract-header-image` (full-width, no distortion)
- Customer photo overlay: `.customer-photo-overlay` — absolute positioned at `left:1.5%, top:5%, width:16%, height:78%` covering the black square in the far-left of the header image

## Stamp system (company stamp)
- Single `stamps` DB table: id, name, imageUrl, version, updatedAt
- Seeded on startup from `uploads/stamp-official.png` (copied from attached_assets at setup)
- API: GET/PATCH `/api/stamps` — requires auth
- Stamp instances per contract stored as JSON string in `contracts.stampInstances` column
- Each `StampInstance`: { instanceId, stampImageSnapshot (URL snapshot), x, y, w, h (all fractions of A4), rotation, opacity, zIndex }
- stampImageSnapshot is snapshotted at creation time → old contracts keep their stamp even if company replaces it
- Positions stored as A4 fractions (0.0–1.0) for device/print independence
- Drag compensates for CSS `transform: scale()` by dividing mouse delta by scale

## Print
- @page margin: 6mm 8mm; A4 page in print: 194mm × 285mm
- Stamps render as `position:absolute` percentage-based in print (no handles/borders)
- Font: 11px for table/label fields, 7.5px for clauses

## Stamp settings page
- "إدارة ختم الشركة" section in SettingsPage.tsx
- No "add new stamp" button — single stamp record, replace-only

**Why:** Contract history integrity — replacing the company stamp must not retroactively change already-signed contracts.
