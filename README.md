# AuraHair AI — Virtual Hair Try-On Platform

A production-grade web application for realistic virtual hair try-on using MediaPipe computer vision and AI rendering.

## Features

- **Live Face Scanning**: Real-time 468-point facial landmark tracking using MediaPipe Face Landmarker
- **Face Shape Analysis**: Automatic detection of face shape (Oval, Round, Square, Heart, Diamond, Oblong) with hairstyle recommendations
- **Instant AR Preview**: Real-time client-side canvas blending at 30+ FPS
- **HD AI Render**: Server-side generative AI pipeline (fal.ai / Replicate / Gemini Image) for ultra-realistic results
- **18+ Hairstyles**: Curated catalog across Short/Medium/Long lengths and Straight/Wavy/Curly/Coily textures
- **Salon Color Palette**: 19 professional hair colors with fine-tune controls for intensity, shine, and volume
- **Before/After Comparison**: Smooth draggable slider comparing original vs. styled result
- **Local Lookbook**: Saved looks stored in IndexedDB with export to stylist reference cards

## Tech Stack

- **Framework**: Next.js 15 (App Router) with TypeScript (strict mode)
- **Styling**: Tailwind CSS v4 with custom luxury theme
- **Animation**: Framer Motion for 60fps micro-interactions
- **State**: Zustand with IndexedDB persistence (idb-keyval)
- **Computer Vision**: @mediapipe/tasks-vision (Face Landmarker) in WebAssembly
- **Validation**: Zod schemas for API inputs
- **Icons**: Lucide React

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment template (optional - app works without API keys)
cp .env.example .env.local

# Run development server
npm run dev

# Open http://localhost:3000
```

The app works out of the box in **Instant Preview** mode without any API keys. For **HD AI Render**, configure one of:
- `FAL_AI_KEY` (fal.ai)
- `REPLICATE_API_TOKEN` (Replicate)

## Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── layout.tsx                  # Root layout
│   ├── studio/page.tsx             # Try-on studio
│   ├── lookbook/page.tsx           # Saved looks
│   ├── api/try-on/route.ts         # Try-on API endpoint
│   └── globals.css                 # Global styles & theme tokens
├── components/
│   ├── scanner/FaceScanner.tsx     # Camera scanning with quality checks
│   ├── studio/
│   │   ├── TryOnCanvas.tsx         # Main viewport with split view
│   │   ├── BeforeAfterSlider.tsx   # Comparison slider
│   │   ├── StyleDrawer.tsx         # Hairstyle library
│   │   ├── ColorPicker.tsx         # Color & adjustments
│   │   └── StudioPage.tsx          # Studio page composition
│   └── ui/                         # Reusable UI components
├── lib/
│   ├── ai/hair-engine.ts           # AI service adapter & simulation
│   ├── vision/
│   │   ├── mediapipe-client.ts     # MediaPipe client wrapper
│   │   └── face-shape-analyzer.ts  # Face shape classification
│   ├── data/
│   │   ├── hairstyles.ts           # 18+ style catalog
│   │   └── colors.ts               # 19 color catalog
│   └── utils.ts                    # Utility functions
├── store/useStudioStore.ts         # Zustand store with IndexedDB
└── types/index.ts                  # TypeScript definitions
```

## Usage Flow

1. **Landing Page** → Click "Start Studio"
2. **Studio** → Camera access → Face alignment → Auto-capture or manual
3. **Face Shape** → Automatically detected + recommended styles shown
4. **Style Selection** → Browse 18+ styles filtered by length/texture/gender
5. **Color & Adjust** → Pick from 19 salon colors + fine-tune sliders
6. **Compare** → Before/After slider for side-by-side
7. **HD Render** → Click "HD AI Render" for generative AI result
8. **Save** → Add to Lookbook → Export stylist reference card

## API: /api/try-on

POST with JSON body:

```json
{
  "imageDataUrl": "data:image/jpeg;base64,...",
  "styleId": "bob-straight",
  "colorId": "honey-blonde",
  "adjustments": {
    "colorIntensity": 0.6,
    "shine": 0.4,
    "volumeOffset": 0.5,
    "fitOffset": 0.5
  }
}
```

Response:

```json
{
  "imageDataUrl": "data:image/jpeg;base64,...",
  "processingTimeMs": 1234,
  "mode": "preview"  // or "hd" when generative API is configured
}
```

## MediaPipe Model

The Face Landmarker model (`face_landmarker_v2_with_blendshapes.task`) should be placed in `public/assets/`. The app will attempt to load it from there. If not present, face scanning falls back to basic detection.

Download from: https://developers.google.com/mediapipe/solutions/vision/face_landmarker

## Privacy

- 100% on-device face scanning
- No photos sent to external servers (unless HD Render with API key)
- All saved looks stored locally in browser IndexedDB
- Camera stream properly cleaned up on unmount

## Scripts

```bash
npm run dev       # Development server
npm run build     # Production build
npm run start     # Production server
npm run lint      # ESLint
npm run typecheck # TypeScript check
```

## Extending

### Add New Hairstyles
Edit `src/lib/data/hairstyles.ts` with new entries following the `HairStyle` interface.

### Add New Colors
Edit `src/lib/data/colors.ts` with new entries following the `HairColor` interface.

### Integrate Generative AI
Update `src/app/api/try-on/route.ts` to call your preferred service:
- fal.ai: `https://fal.ai/api/...`
- Replicate: `https://api.replicate.com/v1/...`
- Google Gemini: `https://generativelanguage.googleapis.com/...`

## License

MIT — feel free to use for personal or commercial projects.