'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileImage,
  HelpCircle,
  Info,
  Layers,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sun,
  Trees,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  LANDMARKS,
  REFERENCE_PHOTOS,
  SCHOOL_METADATA,
} from '@/lib/pdp-3d/campus-data';
import { PhanDinhPhungSceneController } from '@/lib/pdp-3d/scene-controller';
import type {
  CameraPresetId,
  ConfidenceLevel,
  LightingMode,
  ProjectedLabel,
  SceneVisibilityOptions,
} from '@/lib/pdp-3d/types';

function ConfidenceBadge({ level, label }: { level: ConfidenceLevel; label: string }) {
  const styles: Record<ConfidenceLevel, string> = {
    'photo-verified': 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    hybrid: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
    estimated: 'bg-sky-500/15 text-sky-200 border-sky-400/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide ${styles[level]}`}
    >
      {level === 'photo-verified' ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : (
        <HelpCircle className="h-3 w-3" />
      )}
      {label}
    </span>
  );
}

export default function SchoolExplorer() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PhanDinhPhungSceneController | null>(null);

  const [progress, setProgress] = useState(0);
  const [loadingStage, setLoadingStage] = useState('Đang chuẩn bị mô hình 3D...');
  const [isLoaded, setIsLoaded] = useState(false);

  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [activePreset, setActivePreset] = useState<CameraPresetId>('aerial');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'areas' | 'sources'>('areas');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, []);
  const [fps, setFps] = useState<number>(60);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [visibility, setVisibility] = useState<SceneVisibilityOptions>({
    trees: true,
    details: true,
    context: true,
    labels: true,
  });

  const selectedLandmark = useMemo(
    () => LANDMARKS.find((l) => l.id === selectedId) ?? null,
    [selectedId]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const controller = new PhanDinhPhungSceneController(el, {
      onProgress: (pct, stage) => {
        setProgress(pct);
        setLoadingStage(stage);
        if (pct >= 100) {
          setTimeout(() => setIsLoaded(true), 220);
        }
      },
      onSelectLandmark: (id) => {
        setSelectedId(id);
      },
      onFpsUpdate: (val) => {
        setFps(val);
      },
      onLabelsUpdate: (nextLabels) => {
        setLabels(nextLabels);
      },
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setLightingMode(lightingMode);
  }, [lightingMode]);

  useEffect(() => {
    controllerRef.current?.setVisibility(visibility);
  }, [visibility]);

  const handleSelectPreset = (id: CameraPresetId) => {
    setActivePreset(id);
    controllerRef.current?.setPreset(id);
  };

  const handleFocusLandmark = (id: string) => {
    setSelectedId(id);
    controllerRef.current?.focusLandmark(id);
  };

  const handleReset = () => {
    setActivePreset('aerial');
    setSelectedId(null);
    controllerRef.current?.highlightLandmark(null);
    controllerRef.current?.setPreset('aerial');
  };

  const toggleVisibility = (key: keyof SceneVisibilityOptions) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 font-sans text-slate-100 select-none">
      {/* Full-screen WebGL 3D Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Projected 3D Landmark Pins */}
      {isLoaded && visibility.labels && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {labels.map(
            (lbl) =>
              lbl.visible && (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => handleFocusLandmark(lbl.id)}
                  style={{
                    transform: `translate(${lbl.x}px, ${lbl.y}px) translate(-50%, -100%)`,
                  }}
                  className={`pointer-events-auto absolute top-0 left-0 flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap backdrop-blur-md transition-colors ${
                    selectedId === lbl.id
                      ? 'border-amber-300 bg-amber-500/90 text-slate-950 shadow-lg'
                      : 'border-white/25 bg-slate-900/65 text-slate-100 hover:border-amber-300/70 hover:bg-slate-900/90'
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  {lbl.name}
                </button>
              )
          )}
        </div>
      )}

      {/* Top-Left Brand Header (when sidebar collapsed or on desktop) */}
      <div className="pointer-events-none absolute top-4 left-4 z-20 flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          title={sidebarOpen ? 'Ẩn bảng điều khiển' : 'Mở bảng điều khiển'}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-950/75 text-slate-100 shadow-lg backdrop-blur-md transition hover:border-amber-400/60 hover:text-amber-300"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeftOpen className="h-4 w-4" />
          )}
        </button>

        {!sidebarOpen && (
          <div className="pointer-events-auto rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2 shadow-lg backdrop-blur-md">
            <h1 className="text-sm font-semibold tracking-tight text-amber-300">
              {SCHOOL_METADATA.name}
            </h1>
            <p className="text-[11px] text-slate-300">30 Phan Đình Phùng · Ba Đình · Hà Nội</p>
          </div>
        )}
      </div>

      {/* Top-Right Compact Utility HUD */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <div className="hidden items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/70 px-2.5 py-1.5 text-[11px] font-mono text-slate-300 backdrop-blur-md sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {fps} FPS
        </div>

        <button
          type="button"
          onClick={() => toggleVisibility('labels')}
          title="Bật/tắt nhãn khu vực"
          className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium backdrop-blur-md transition ${
            visibility.labels
              ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
              : 'border-white/15 bg-slate-950/70 text-slate-300 hover:bg-slate-900/90'
          }`}
        >
          {visibility.labels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Nhãn</span>
        </button>

        <button
          type="button"
          onClick={() => setLightingMode((m) => (m === 'day' ? 'night' : 'day'))}
          title="Chuyển chế độ Ngày / Đêm"
          className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-3 text-xs font-medium text-slate-100 backdrop-blur-md transition hover:border-amber-400/60"
        >
          {lightingMode === 'day' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Ban ngày</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden sm:inline">Ban đêm</span>
            </>
          )}
        </button>
      </div>

      {/* Collapsible Left Explorer Sidebar */}
      <aside
        className={`absolute top-16 bottom-20 left-4 z-20 flex w-[290px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/80 shadow-2xl backdrop-blur-xl transition-all duration-300 ${
          sidebarOpen
            ? 'translate-x-0 opacity-100'
            : 'pointer-events-none -translate-x-[115%] opacity-0'
        }`}
      >
        {/* Header */}
        <div className="border-b border-white/10 px-4 py-3.5">
          <div className="text-[10px] font-semibold tracking-widest text-amber-400 uppercase">
            3D Architectural Explorer
          </div>
          <h1 className="mt-0.5 text-base font-bold text-white">{SCHOOL_METADATA.name}</h1>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
            {SCHOOL_METADATA.address}
          </p>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-white/10 p-1.5 text-xs">
          <button
            type="button"
            onClick={() => setSidebarTab('areas')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition ${
              sidebarTab === 'areas'
                ? 'bg-amber-500/20 text-amber-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Khu vực ({LANDMARKS.length})
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('sources')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition ${
              sidebarTab === 'sources'
                ? 'bg-amber-500/20 text-amber-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileImage className="h-3.5 w-3.5" />
            Tư liệu ({REFERENCE_PHOTOS.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-3 py-2.5">
          {sidebarTab === 'areas' ? (
            <div className="space-y-4">
              {/* Layer toggles */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 px-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  <Layers className="h-3 w-3" />
                  Hiển thị lớp mô hình
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { key: 'trees' as const, label: 'Cây xanh', icon: Trees },
                    { key: 'details' as const, label: 'Chi tiết phụ', icon: Info },
                    { key: 'context' as const, label: 'Phố lân cận', icon: Compass },
                    { key: 'labels' as const, label: 'Nhãn 3D', icon: MapPin },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = visibility[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleVisibility(item.key)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                          active
                            ? 'border-amber-400/40 bg-amber-500/15 text-amber-100'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Landmark directory */}
              <div className="space-y-1.5">
                <div className="px-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Công trình & Khu vực
                </div>
                <div className="space-y-1">
                  {LANDMARKS.map((lm) => {
                    const isSelected = selectedId === lm.id;
                    return (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => handleFocusLandmark(lm.id)}
                        className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                          isSelected
                            ? 'border-amber-400/60 bg-amber-500/15'
                            : 'border-white/5 bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-100">
                            {lm.shortName}
                          </span>
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              lm.confidence === 'photo-verified'
                                ? 'bg-emerald-400'
                                : lm.confidence === 'hybrid'
                                  ? 'bg-amber-400'
                                  : 'bg-sky-400'
                            }`}
                            title={lm.confidenceLabel}
                          />
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                          {lm.yearOrEra}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Legend */}
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-[10px] text-slate-300">
                <div className="mb-1.5 font-semibold text-slate-200">Mức độ xác thực dữ liệu</div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Dựa trên ảnh thực tế người dùng cung cấp
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Kết hợp ảnh thực tế & ước lượng kích thước
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    Ước lượng theo mặt bằng chữ U & tư liệu
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="px-1 text-[11px] leading-relaxed text-slate-300">
                Mô hình được đối chiếu trực tiếp từ <strong>12 ảnh thực tế</strong> của trường và
                phố Phan Đình Phùng, kết hợp tư liệu lịch sử công khai (Wikipedia, VnExpress,
                Sức khỏe &amp; Đời sống).
              </p>
              {REFERENCE_PHOTOS.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[11px] font-semibold text-amber-200">
                      #{photo.id}. {photo.title}
                    </div>
                  </div>
                  <div className="mt-1 text-[10px] leading-snug text-slate-300">
                    {photo.detailsExtracted}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Selected Landmark Detail Card (Bottom-Right / Top-Right below HUD) */}
      {selectedLandmark && (
        <div className="absolute right-4 bottom-20 z-20 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-amber-400/35 bg-slate-950/88 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <ConfidenceBadge
                level={selectedLandmark.confidence}
                label={selectedLandmark.confidenceLabel}
              />
              <h2 className="mt-2 text-sm font-bold text-white">{selectedLandmark.name}</h2>
              <p className="text-[11px] text-amber-300/90">{selectedLandmark.yearOrEra}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                controllerRef.current?.highlightLandmark(null);
              }}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Đóng thông tin"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
            {selectedLandmark.description}
          </p>

          <ul className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-[11px] text-slate-300">
            {selectedLandmark.architecturalNotes.map((note, idx) => (
              <li key={idx} className="flex gap-1.5">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                <span>{note}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => controllerRef.current?.focusLandmark(selectedLandmark.id)}
            className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            <Camera className="h-3.5 w-3.5" />
            Phóng camera tới khu vực
          </button>
        </div>
      )}

      {/* Bottom Floating Camera Preset Toolbar */}
      <div className="absolute bottom-4 left-1/2 z-20 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80 p-1.5 shadow-2xl backdrop-blur-xl">
        {CAMERA_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handleSelectPreset(preset.id)}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
              activePreset === preset.id
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            {preset.label}
          </button>
        ))}
        <div className="mx-1 h-5 w-px shrink-0 bg-white/15" />
        <button
          type="button"
          onClick={handleReset}
          title="Đặt lại góc nhìn ban đầu"
          className="flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-amber-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      {/* Loading Screen Overlay */}
      {!isLoaded && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 px-6 text-center transition-opacity duration-500">
          <div className="mb-3 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
            3D Architectural Reconstruction
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            THPT Phan Đình Phùng
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Số 30 phố Phan Đình Phùng · Quận Ba Đình · Hà Nội
          </p>

          <div className="mt-7 w-72 max-w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-1.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 text-xs text-slate-300">{loadingStage}</div>
        </div>
      )}
    </div>
  );
}
