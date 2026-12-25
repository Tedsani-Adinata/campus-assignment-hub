# Akademika · Campus Assignment Hub

Akademika is a browser-based demo for managing university courses, assignments, and submissions. It has a responsive Indonesian interface with optional Liquid Glass effects.

## Features

- **Admins:** Manage users, courses, and enrollments, and monitor submissions across classes.
- **Lecturers:** Create courses with six-character join codes, publish assignments and course materials, track submissions, and export CSV reports.
- **Students:** Join courses by code, filter tasks by class and status, check deadlines, and submit notes, files, or links.

## Run locally

With Node.js LTS and npm installed, clone this repository and run:

```bash
npm ci
npm run dev
```

Open `http://localhost:5173/` or the address shown by Vite. Select a demo account on the sign-in page or enter its ID:

| Role | Demo account | ID |
| --- | --- | --- |
| Admin | Admin Akademika | `ADM001` |
| Lecturer | Dr. Hendra Wijaya, M.Kom. | `0014058102` |
| Student | Raka Pratama | `22051204001` |

To preview Liquid Glass even when system transparency is off, enable **Show Liquid Glass** (*Tampilkan Liquid Glass*) in the profile appearance settings. SVG refraction is available on supported desktop Chromium browsers; other browsers use a fallback. High-contrast and forced-colors preferences still take priority.

## Demo data

There is no backend authentication or cross-device sync. Records are stored in `localStorage`, and uploaded files are stored in IndexedDB. Use **Restore sample data** (*Pulihkan data contoh*) in your profile to reset local demo changes.

## Development

Built with React, TypeScript, Vite, Tailwind CSS, React Router, Zustand, and Recharts.

```bash
npm test         # Run Vitest tests
npm run build    # Type-check and build to dist/
npm run preview  # Preview the production build locally
```
