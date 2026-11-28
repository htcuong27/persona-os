# Persona OS (V1 Local MVP)

**Persona OS** is a local-first web application (evolved from **ShotCraft**) for creators and small agencies to create, maintain, and operate **AI Personas** like real people — connecting Identity DNA, Media Vault, Daily Timeline, Continuity Notes, Short-Form 9:16 Studio, Dual Prompt Compilers (Image + Video), Immutable Saved Take Snapshots, and a 4-Channel Publishing Matrix — 100% locally in the browser with IndexedDB.

---

## Core V1 Features (5 Pillars + Multi-Persona Foundation)

1. **Identity DNA & Media Vault (Pillar 1)**
   - **Identity DNA:** Locked appearance (age, face & hair, body/build), voice & pacing, personality, catchphrases, and signature filming style.
   - **Media Vault (5 Categories):** Character Sheet (with angle/expression tags + default sheet selection), Wardrobe, World/Locations, Props & Affiliate Products, and Supporting Cast.
   - **Versioned References:** Updating an item's image or prompt increments its version (`v+1`) while preserving older media blobs referenced by saved takes.
2. **Continuity Notes (Pillar 2 — V1)**
   - Per-activity continuity notes with automatic **Recent Continuity Recall** banner so details from earlier episodes carry into new activities.
3. **Daily Life Planner (Pillar 3 — V1)**
   - Chronological **Daily Timeline** (`07:30 → 12:30 → 19:00`), quick Vault attachment (Outfit, Location, Prop), and 5-step **Production Status** (`Idea → Storyboarding → Generating AI → Post-Production → Ready`).
4. **Short-Form Studio 9:16, Dual Compiler & Immutable Saved Take (Pillar 4 — V1)**
   - Vertical **9:16** storyboard with shot roles (`Hook 3s`, `Body`, `Twist`, `CTA`), per-shot Character Sheet overrides, and cinematography controls.
   - **Dual Prompt Compiler:** Live pure-function compilation for **Image** (`Flux`) and **Video** (`Kling 3.0`) with extensible registry (`Midjourney`, `Nano Banana`, `Veo 3.1`, `Runway Gen-4.5`, `Wan/LTX`), manual Override, Reset to Auto, and 1-Click Copy.
   - **Immutable Saved Take Snapshot:** Pin 1 selected take per shot with result thumbnail, prompt, and a frozen `ReferenceSnapshot`. Updating or replacing images in Media Vault later never alters a previously saved take.
5. **Multi-Platform Publishing Matrix (Pillar 5 — V1)**
   - Track per-channel status (`Pending`, `Scheduled`, `Published`, `Skipped`) across **TikTok**, **Instagram**, **YouTube Shorts**, and **Facebook**, with channel-specific **Content Packs** (Hook, Caption, Hashtags, Schedule Time, Post URL) and 1-click copy.
6. **Local-First Storage, JSON Backup & Bilingual UI (VI / EN)**
   - Stored locally in **IndexedDB (`PersonaOSDB` via Dexie)** with client-side Canvas image compression (`≤ 1280px` WebP) and Reference-Safe Media GC.
   - Full `.json` Backup Export / Import (including frozen snapshot media) and instant Vietnamese / English switching.

---

## Development & Build

```bash
npm install
npm run dev

# Strict TypeScript check & production build
npx tsc --noEmit
npm run build
```

---

## Documentation

- [Architecture & Implementation Plan (`PLAN.md`)](./PLAN.md)
- [AI Agent Engineering Guidelines (`AGENTS.md`)](./AGENTS.md)
- [Developer Guides (`docs/guides/README.md`)](./docs/guides/README.md)
