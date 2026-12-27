# Akademika · Campus Assignment Hub

![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=111827)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-6.30-CA4245?style=flat-square&logo=reactrouter&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5.0-433E38?style=flat-square)
![Recharts](https://img.shields.io/badge/Recharts-2.15-22B5BF?style=flat-square)
![Vitest](https://img.shields.io/badge/Vitest-3.1-6E9F18?style=flat-square&logo=vitest&logoColor=white)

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
