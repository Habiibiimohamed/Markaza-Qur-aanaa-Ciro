import React, { useRef, useState } from 'react';
import { Camera, Crop, Trash2, Upload, AlertCircle, Check } from 'lucide-react';

export interface AvatarUploadResult {
  avatar_url: string;
  profile_photo_id: string;
  fileName: string;
  sizeBytes: number;
}

interface AvatarUploaderProps {
  value?: string;
  label?: string;
  maxSizeMb?: number;
  onChange: (result: AvatarUploadResult | null) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];

export const AvatarUploader: React.FC<AvatarUploaderProps> = ({
  value,
  label = 'Profile Photo',
  maxSizeMb = 5,
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [rawFileName, setRawFileName] = useState('');
  const [zoom, setZoom] = useState(1);

  const handleFile = (file: File | undefined) => {
    setError('');
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only JPG, PNG, or GIF images are allowed.');
      return;
    }
    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`Image must be smaller than ${maxSizeMb} MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawImageUrl(reader.result);
        setRawFileName(file.name);
        setZoom(1);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCrop = () => {
    if (!rawImageUrl) return;
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const minDim = Math.min(img.width, img.height);
      const cropDim = minDim / Math.max(1, zoom);
      const sx = (img.width - cropDim) / 2;
      const sy = (img.height - cropDim) / 2;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, cropDim, cropDim, 0, 0, size, size);

      const croppedUrl = canvas.toDataURL('image/jpeg', 0.88);
      const photoId = `pho_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      onChange({
        avatar_url: croppedUrl,
        profile_photo_id: photoId,
        fileName: rawFileName || 'avatar.jpg',
        sizeBytes: Math.round((croppedUrl.length * 3) / 4),
      });
      setRawImageUrl(null);
    };
    img.src = rawImageUrl;
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#C8A44D]/60 bg-[#F2F5F9] flex items-center justify-center shrink-0">
          {value ? (
            <img src={value} alt="Profile preview" className="w-full h-full object-cover" />
          ) : (
            <Camera className="w-7 h-7 text-slate-400" />
          )}
        </div>
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <Upload className="w-3.5 h-3.5" />
              {value ? 'Change Photo' : 'Upload Photo'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg hover:bg-rose-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            JPG, PNG, or GIF · Max {maxSizeMb} MB · Auto 1:1 square crop
          </p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {rawImageUrl && (
        <div className="p-4 bg-[#F2F5F9] border border-slate-200 rounded-xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B2545]">
            <Crop className="w-4 h-4 text-[#C8A44D]" />
            <span>Square Aspect-Ratio Crop Preview</span>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-[#0B2545] bg-white shrink-0 relative">
              <img
                src={rawImageUrl}
                alt="Crop preview"
                className="w-full h-full object-cover transition-transform"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
            <div className="flex-1 w-full space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Zoom ({zoom.toFixed(1)}x)
                </label>
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-[#0B2545]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleApplyCrop}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2545] rounded-lg"
                >
                  <Check className="w-3.5 h-3.5 text-[#E5C97B]" />
                  Apply Crop
                </button>
                <button
                  type="button"
                  onClick={() => setRawImageUrl(null)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
