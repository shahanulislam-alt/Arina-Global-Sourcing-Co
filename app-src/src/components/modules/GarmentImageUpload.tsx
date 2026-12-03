import React, { useState } from 'react';
import { Upload, Camera, Tag, ZoomIn, Check, Image as ImageIcon, Plus } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';

interface UploadedAngle {
  id: string;
  angle: 'Front View' | 'Back View' | 'Collar/Neck Detail' | 'Seam/Zipper Close-Up' | 'Wash Durability Test';
  url: string;
  caption: string;
  verified: boolean;
}

export const GarmentImageUpload: React.FC = () => {
  const [selectedStyle, setSelectedStyle] = useState('GF-2026-JK01');
  const [selectedAngle, setSelectedAngle] = useState<string>('Front View');
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const [images, setImages] = useState<UploadedAngle[]>([]);

  const handleSimulateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newImg: UploadedAngle = {
        id: `img-${Date.now()}`,
        angle: (selectedAngle as any) || 'Front View',
        url: URL.createObjectURL(file),
        caption: `Uploaded ${file.name} for ${selectedStyle}`,
        verified: false,
      };
      setImages([newImg, ...images]);
      setActiveImageIndex(0);
    }
  };

  const currentImg = images[activeImageIndex] || images[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Garment Image & Photo Spec Vault</h2>
            <DemoBadge label="MULTI-ANGLE REPO" />
          </div>
          <p className="text-xs text-slate-500">
            Multi-angle garment photography, flat sketches, high-res seam details, and wash-test visual inspection.
          </p>
        </div>

        {/* Style Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-700">Active Style:</span>
          <select
            value={selectedStyle}
            onChange={(e) => setSelectedStyle(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="GF-2026-JK01">GF-2026-JK01 (Technical Parka)</option>
            <option value="GF-2026-TS08">GF-2026-TS08 (Heavyweight Tee)</option>
            <option value="GF-2026-DN04">GF-2026-DN04 (Vintage Denim)</option>
            <option value="GF-2026-HD07">GF-2026-HD07 (French Terry Hoodie)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Thumbnails Column (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Upload Dropzone */}
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-5 text-center hover:border-teal-500 transition-colors">
            <div className="flex flex-col items-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-600 mb-2">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-slate-900">Upload Angle Photography</p>
              <p className="text-[11px] text-slate-500 mt-0.5">JPEG, PNG, WEBP, HEIC up to 25MB</p>

              <div className="mt-3 w-full space-y-2">
                <select
                  value={selectedAngle}
                  onChange={(e) => setSelectedAngle(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-800"
                >
                  <option value="Front View">Front Flatlay View</option>
                  <option value="Back View">Back View</option>
                  <option value="Collar/Neck Detail">Collar / Neck Construction</option>
                  <option value="Seam/Zipper Close-Up">Seam & Zipper Close-Up</option>
                  <option value="Wash Durability Test">Wash Durability Test Spec</option>
                </select>

                <label className="block w-full cursor-pointer rounded-lg bg-slate-900 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors">
                  Select Image File
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSimulateUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Thumbnails Gallery */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Angles in Spec ({images.length})
              </h3>
              <span className="text-[10px] text-teal-700 font-semibold font-mono">STYLE: {selectedStyle}</span>
            </div>

            {images.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <ImageIcon className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                <p className="font-medium text-slate-600">No angle photos uploaded yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Select a photo using the upload box above.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`flex items-center gap-3 p-2 rounded-lg border cursor-pointer transition-all ${
                      activeImageIndex === idx
                        ? 'border-teal-500 bg-teal-50/40 ring-1 ring-teal-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.angle}
                      className="h-12 w-12 rounded object-cover border border-slate-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">{img.angle}</p>
                      <p className="text-[11px] text-slate-500 truncate">{img.caption}</p>
                    </div>
                    {img.verified && (
                      <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* High-Resolution Interactive Viewer (8 cols) */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs font-semibold text-teal-700 block">
                {currentImg ? currentImg.angle : 'Inspection Viewer'}
              </span>
              <h3 className="text-sm font-bold text-slate-900">{selectedStyle} · Inspection Grade View</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">100% Optical Zoom</span>
            </div>
          </div>

          {currentImg ? (
            <>
              <div className="relative h-[440px] w-full rounded-lg bg-slate-950 overflow-hidden flex items-center justify-center">
                <img
                  src={currentImg.url}
                  alt={currentImg.caption}
                  className="h-full w-full object-contain"
                  referrerPolicy="no-referrer"
                />

                {/* Simulated technical annotations on the image */}
                <div className="absolute top-1/4 left-1/3 bg-slate-900/90 text-white text-[10px] px-2 py-1 rounded shadow-md border border-white/20 backdrop-blur-xs flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400"></span>
                  <span>11 SPI Topstitching</span>
                </div>

                <div className="absolute bottom-1/3 right-1/4 bg-slate-900/90 text-white text-[10px] px-2 py-1 rounded shadow-md border border-white/20 backdrop-blur-xs flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400"></span>
                  <span>Bar-Tack Pocket Strain Relief</span>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/80 flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <span className="font-semibold text-slate-800">Merchandiser Technical Annotation:</span>
                  <p className="text-slate-600">{currentImg.caption}</p>
                </div>
                <span className="font-mono text-[11px] text-emerald-700 font-semibold uppercase bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Approved for Tech Pack
                </span>
              </div>
            </>
          ) : (
            <div className="h-[440px] rounded-lg border-2 border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center justify-center text-center p-6">
              <Camera className="h-12 w-12 text-slate-300 mb-3" />
              <h4 className="text-sm font-semibold text-slate-800">No Image Selected for Inspection</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Upload garment flatlays, seam close-ups, or wash test photos using the dropzone on the left to begin multi-angle inspection.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
