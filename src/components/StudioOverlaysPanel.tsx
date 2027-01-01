import React, { useMemo, useState } from 'react';
import type { StudioMode, StudioOverlaySetting, VideoStyleSettings } from '../types/studio';
import {
  createDefaultStudioOverlaySetting,
  getStudioOverlaysForMode,
  OVERLAY_COLOR_PRESETS,
  OVERLAY_POSITIONS,
} from '../utils/studioOverlays';

interface StudioOverlaysPanelProps {
  mode: StudioMode;
  style: VideoStyleSettings;
  onChange: (patch: Partial<VideoStyleSettings>) => void;
}

const platformOptions = [
  { id: 'youtube', label: 'يوتيوب' },
  { id: 'tiktok', label: 'تيك توك' },
  { id: 'instagram', label: 'إنستغرام' },
  { id: 'telegram', label: 'تيليجرام' },
  { id: 'none', label: 'بدون' },
] as const;

export const StudioOverlaysPanel: React.FC<StudioOverlaysPanelProps> = ({ mode, style, onChange }) => {
  const [activeCategory, setActiveCategory] = useState('الكل');
  const [activeView, setActiveView] = useState<'library' | 'customize'>('library');
  const [imageError, setImageError] = useState('');
  const availableOverlays = useMemo(() => getStudioOverlaysForMode(mode), [mode]);
  const categories = useMemo(
    () => ['الكل', ...new Set(availableOverlays.map((item) => item.category))],
    [availableOverlays]
  );
  const overlays = style.overlays || [];
  const selectedIds = useMemo(() => new Set(overlays.map((item) => item.id)), [overlays]);
  const visibleOverlays = activeCategory === 'الكل'
    ? availableOverlays
    : availableOverlays.filter((item) => item.category === activeCategory);
  const selectedOverlays = overlays.filter((setting) =>
    availableOverlays.some((item) => item.id === setting.id)
  );

  const updateOverlays = (next: StudioOverlaySetting[]) => onChange({ overlays: next });
  const toggleOverlay = (id: string) => {
    const exists = overlays.some((item) => item.id === id);
    updateOverlays(exists
      ? overlays.filter((item) => item.id !== id)
      : [...overlays, createDefaultStudioOverlaySetting(id)]);
  };
  const clearOverlays = () => updateOverlays([]);
  const updateSetting = (id: string, patch: Partial<StudioOverlaySetting>) => {
    updateOverlays(overlays.map((item) => item.id === id ? { ...item, ...patch } : item));
  };

  const handleImageUpload = (id: string, file?: File) => {
    setImageError('');
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setImageError('اختر صورة بصيغة PNG أو JPEG أو WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setImageError('حجم الصورة الأقصى 2 ميغابايت.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setImageError('تعذر قراءة الصورة. حاول اختيار ملف آخر.');
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setImageError('تعذر قراءة الصورة. حاول اختيار ملف آخر.');
        return;
      }
      updateSetting(id, { imageData: reader.result });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-[#F4F1EA]">الإضافات</h3>
        <p className="text-xs leading-relaxed text-[#9BA8A1]">
          اختر أي عدد من الإضافات بالضغط على البطاقة. ستظهر مباشرة في المعاينة وتُضمّن في التصدير.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl border border-[#1D3028] bg-[#08110D] p-1">
          <button
            type="button"
            aria-pressed={activeView === 'library'}
            onClick={() => setActiveView('library')}
            className={`min-h-9 rounded-lg px-2 text-xs font-bold ${
              activeView === 'library' ? 'bg-[#17785D] text-white' : 'text-[#9BA8A1]'
            }`}
          >
            مكتبة الإضافات
          </button>
          <button
            type="button"
            aria-pressed={activeView === 'customize'}
            onClick={() => setActiveView('customize')}
            className={`min-h-9 rounded-lg px-2 text-xs font-bold ${
              activeView === 'customize' ? 'bg-[#17785D] text-white' : 'text-[#9BA8A1]'
            }`}
          >
            تخصيص المختارة ({selectedOverlays.length})
          </button>
        </div>
        <button
          type="button"
          onClick={clearOverlays}
          disabled={overlays.length === 0}
          className="min-h-10 shrink-0 rounded-lg border border-[#633A35] px-2 text-[10px] font-bold text-[#F28B82] hover:bg-[#351E1B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          إلغاء تحديد الكل
        </button>
      </div>

      {activeView === 'library' && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`min-h-8 rounded-full border px-3 text-[11px] font-bold transition-colors ${
                  activeCategory === category
                    ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                    : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:text-[#F4F1EA]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {visibleOverlays.map((item) => {
              const selected = selectedIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleOverlay(item.id)}
                  className={`min-h-[76px] rounded-xl border p-3 text-start transition-colors ${
                    selected
                      ? 'border-[#1E8A6B] bg-[#14352B] text-[#F4F1EA]'
                      : 'border-[#1D3028] bg-[#0B1511] text-[#C4CEC8] hover:border-[#315442]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{item.title}</span>
                    {selected && <span className="h-2 w-2 shrink-0 rounded-full bg-[#66D1B0]" />}
                  </span>
                  <span className="mt-1 block text-[10px] leading-relaxed text-[#9BA8A1]">{item.description}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {activeView === 'customize' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#F4F1EA]">تخصيص الإضافات المختارة</h3>
            <span className="rounded-full bg-[#14352B] px-2 py-1 text-[10px] font-bold text-[#66D1B0]">
              {selectedOverlays.length} مختارة
            </span>
          </div>

        {selectedOverlays.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#315442] p-4 text-center text-xs text-[#9BA8A1]">
            لم تختر أي إضافة بعد.
          </p>
        ) : (
          <div className="space-y-3">
            {selectedOverlays.map((setting) => {
              const item = availableOverlays.find((overlay) => overlay.id === setting.id);
              if (!item) return null;
              return (
                <div key={item.id} className="space-y-3 rounded-xl border border-[#1D3028] bg-[#0B1511] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-[#F4F1EA]">{item.title}</h4>
                    <button
                      type="button"
                      onClick={() => toggleOverlay(item.id)}
                      className="text-[10px] font-semibold text-[#9BA8A1] hover:text-[#F4F1EA]"
                      aria-label={`إزالة ${item.title}`}
                    >
                      إزالة
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#9BA8A1]">اللون</span>
                    <div className="flex flex-1 flex-wrap items-center gap-1.5">
                      {OVERLAY_COLOR_PRESETS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => updateSetting(item.id, { color })}
                          aria-label={`اختيار اللون ${color}`}
                          className={`h-6 w-6 rounded-full border-2 ${setting.color === color ? 'border-white' : 'border-transparent'}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <input
                      type="color"
                      aria-label={`لون ${item.title}`}
                      value={setting.color}
                      onChange={(event) => updateSetting(item.id, { color: event.target.value })}
                      className="h-8 w-9 cursor-pointer rounded border border-[#315442] bg-transparent p-0.5"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] text-[#9BA8A1]">الموضع</span>
                    <div className="grid grid-cols-3 gap-1">
                      {OVERLAY_POSITIONS.map((position) => (
                        <button
                          key={position.id}
                          type="button"
                          onClick={() => updateSetting(item.id, { position: position.id })}
                          className={`min-h-7 rounded-md px-1 text-[10px] font-semibold ${
                            setting.position === position.id
                              ? 'bg-[#17785D] text-white'
                              : 'bg-[#102019] text-[#9BA8A1] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {position.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="flex justify-between text-[10px] text-[#9BA8A1]">
                      <span>الحجم</span><span>{setting.size}%</span>
                    </span>
                    <input
                      type="range"
                      min="45"
                      max="170"
                      value={setting.size}
                      onChange={(event) => updateSetting(item.id, { size: Number(event.target.value) })}
                      className="w-full accent-[#66D1B0]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="flex justify-between text-[10px] text-[#9BA8A1]">
                      <span>الشفافية</span><span>{setting.opacity}%</span>
                    </span>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={setting.opacity}
                      onChange={(event) => updateSetting(item.id, { opacity: Number(event.target.value) })}
                      className="w-full accent-[#66D1B0]"
                    />
                  </label>

                  {item.textEditable && (
                    <label className="block space-y-1">
                      <span className="text-[10px] text-[#9BA8A1]">النص</span>
                      <input
                        type="text"
                        value={setting.text || ''}
                        maxLength={80}
                        onChange={(event) => updateSetting(item.id, { text: event.target.value })}
                        className="min-h-9 w-full rounded-lg border border-[#1D3028] bg-[#08110D] px-3 text-xs text-[#F4F1EA] focus:border-[#1E8A6B] focus:outline-none"
                      />
                    </label>
                  )}

                  {item.platformPicker && (
                    <div className="space-y-1">
                      <span className="text-[10px] text-[#9BA8A1]">أيقونة المنصة</span>
                      <div className="grid grid-cols-5 gap-1">
                        {platformOptions.map((platform) => (
                          <button
                            key={platform.id}
                            type="button"
                            onClick={() => updateSetting(item.id, { platform: platform.id })}
                            className={`min-h-8 rounded-md px-1 text-[9px] font-bold ${
                              (setting.platform || 'youtube') === platform.id
                                ? 'bg-[#17785D] text-white'
                                : 'bg-[#102019] text-[#9BA8A1]'
                            }`}
                          >
                            {platform.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {item.imageUpload && (
                    <div className="space-y-1.5">
                      <label className="flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-[#315442] bg-[#102019] px-3 text-xs font-semibold text-[#C4CEC8] hover:text-white">
                        {setting.imageData ? 'استبدال صورة الشيخ' : 'رفع صورة الشيخ'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={(event) => handleImageUpload(item.id, event.target.files?.[0])}
                        />
                      </label>
                      {imageError && <p role="alert" className="text-[10px] text-[#F28B82]">{imageError}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        </section>
      )}
    </div>
  );
};
