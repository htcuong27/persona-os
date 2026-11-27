# ShotCraft

**ShotCraft** is a local-first web application for AI Video Creators to plan visual storyboards, maintain character/environment/style consistency, and compile model-specific English video prompts — all in the browser with zero backend required.

> ShotCraft focuses on pre-production, continuity, and prompt engineering (`Scene → Shot`), rather than rendering video itself.

---

## Key Features

- **Asset & Character Bible**
  - Organize reusable **Character**, **Environment**, and **Style** assets with reference images and locked English prompt descriptions.
  - Attach assets to any shot to keep visual details consistent across scenes.
- **Visual Storyboard (`Scene → Shot`)**
  - Organize shots into collapsible scenes with automatic shot numbering (`S01-SH01`) and total duration tracking.
  - Switch between **Grid View** (16:9 visual storyboard cards) and **List View** (compact timeline layout).
  - Add, duplicate, delete, and reorder shots via drag-and-drop or up/down controls.
- **Shot Inspector & Cinematography Controls**
  - Upload per-shot keyframe reference images and set shot duration.
  - Structured controls for **Camera Angle** (12 presets), **Camera Motion** (14 presets), and **Lighting Style** (10 presets + custom notes), alongside **Action**, **Audio / Dialogue / SFX**, and **Negative Prompt**.
- **Live Model-Agnostic Prompt Compiler**
  - Pure-function compilers that transform structured shot data into tailored English prompts for 4 AI video models:
    - **Veo 3.1** — Cinematic prose with native audio & dialogue support.
    - **Kling 3.0** — Structured physics, camera control, and negative prompts.
    - **Runway Gen-4.5** — Concise, motion-first prompts for image-to-video continuity.
    - **Wan 2.2 / LTX-2.5** — Detailed open-weight positive + negative prompt formatting.
  - Supports manual per-model **Override** with **Reset to Auto**, model-specific technical hints, and **1-Click Copy**.
- **Local-First Storage (IndexedDB)**
  - Powered by **Dexie** (`IndexedDB`), storing project metadata separately from binary image blobs.
  - Uploaded images are automatically resized and compressed client-side via Canvas API (max `1280px` long edge, WebP/JPEG) to keep the workspace fast and lightweight.
  - Ships with a pre-seeded cyberpunk demo project on first launch.
- **JSON Export / Import & Print-to-PDF**
  - Export any project as a portable `.json` bundle (embedding only referenced media as Data URLs).
  - Import validates the schema before writing and always creates a new project ID to avoid overwriting existing work.
  - Built-in **Print-to-PDF** (`@media print`) renders a clean, white-background storyboard sheet with `break-inside-avoid` shot cards.
- **Dark Mode & Bilingual UI (EN / VI)**
  - Minimalist Linear / NLE-inspired dark interface (`zinc-950` / `indigo-500`) with instant **English** and **Vietnamese** language switching.

---

## Tech Stack

| Category | Technology |
| --- | --- |
| Framework | [React 19](https://react.dev/) + [TypeScript 5.7](https://www.typescriptlang.org/) (`strict: true`) |
| Build Tool | [Vite 6](https://vite.dev/) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`) |
| State Management | [Zustand 5](https://zustand.docs.pmnd.rs/) (modular slices) |
| Local Database | [Dexie 4](https://dexie.org/) (IndexedDB wrapper) |
| Icons | [Lucide React](https://lucide.dev/) |

---

## Getting Started

### Prerequisites

- **Node.js** `>= 18` (recommended `20+`)
- **npm** `>= 9`

### Installation & Development

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

### Type-Checking & Production Build

```bash
# Run strict TypeScript check
npx tsc --noEmit

# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```

---

## Project Structure

```text
shot-craft/
├── docs/guides/          # Modular technical guides (architecture, storage, compilers, UI/i18n)
├── src/
│   ├── components/
│   │   ├── assets/       # Asset & Character Bible panel, cards, modal
│   │   ├── common/       # ConfirmDialog, ImageUploader, MediaImage, ToastContainer
│   │   ├── inspector/    # ShotEditor, cinematography fields, PromptCompilerPanel
│   │   ├── layout/       # TopBar, LeftSidebar, RightInspector
│   │   ├── print/        # Print-to-PDF storyboard layout
│   │   ├── projects/     # ProjectSwitcher
│   │   └── storyboard/   # StoryboardCanvas, SceneSection, Grid & List views
│   ├── constants/        # Camera angle, motion, and lighting presets
│   ├── db/               # Dexie schema, media compression service, seed data
│   ├── hooks/            # useMediaUrl (safe ObjectURL lifecycle), useTranslation
│   ├── i18n/             # English (en) & Vietnamese (vi) dictionaries
│   ├── store/            # Zustand store & slices (project, asset, storyboard, compiler, ui)
│   ├── types/            # Core domain TypeScript interfaces (models.ts)
│   └── utils/
│       ├── compilers/    # Pure prompt compilers (veo, kling, runway, wanLtx)
│       └── exportImport/ # JSON serialization & runtime schema validators
├── AGENTS.md             # Engineering rules & coding conventions
└── PLAN.md               # Architecture specification & MVP implementation plan
```

---

## Documentation

- [Architecture & MVP Plan](./PLAN.md)
- [Engineering Guidelines (`AGENTS.md`)](./AGENTS.md)
- [Developer Guides Index (`docs/guides/README.md`)](./docs/guides/README.md)
