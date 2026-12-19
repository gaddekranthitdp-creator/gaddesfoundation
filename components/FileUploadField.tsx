"use client";

import { useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  FolderOpen,
  FileText,
  Upload,
  RefreshCw,
  Trash2,
} from "lucide-react";

export interface UploadedFileMeta {
  id: string;
  originalName: string;
  mime: string;
  size: number;
}

async function downscaleImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim && file.type === "image/jpeg") {
        resolve(file);
        return;
      }
      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height >= width && height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
          resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.8
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileUploadField({
  label = "Document",
  value,
  onChange,
  required = false,
  disabled = false,
}: {
  label?: string;
  value: UploadedFileMeta | null;
  onChange: (file: UploadedFileMeta | null) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const browseRef = useRef<HTMLInputElement>(null);
  const desktopRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileSelected(rawFile: File | undefined) {
    if (!rawFile) return;
    setError("");
    setUploading(true);
    try {
      const prepared = await downscaleImage(rawFile);
      if (prepared.size > 5 * 1024 * 1024) {
        setError("File exceeds 5 MB limit");
        return;
      }
      const formData = new FormData();
      formData.append("file", prepared);
      const res = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      onChange(data.file);
    } catch {
      setError("Network error uploading file");
    } finally {
      setUploading(false);
      if (cameraRef.current) cameraRef.current.value = "";
      if (galleryRef.current) galleryRef.current.value = "";
      if (browseRef.current) browseRef.current.value = "";
      if (desktopRef.current) desktopRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-[#1F1410]">
        {label} {required && <span className="text-[#B3261E]">*</span>}
      </label>

      {value ? (
        <div className="rounded-xl border border-[#EADFCB] bg-[#FFFBF2] p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {value.mime.startsWith("image/") ? (
              <img
                src={`/api/files/${value.id}`}
                alt={value.originalName}
                className="h-12 w-12 rounded-lg border border-[#EADFCB] object-cover shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-lg border border-[#EADFCB] bg-white flex items-center justify-center shrink-0 text-[#B3261E]">
                <FileText className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate text-[#1F1410]">
                {value.originalName}
              </p>
              <p className="text-[11px] text-[#6B5E57]">
                {formatBytes(value.size)}
              </p>
            </div>
          </div>

          {!disabled && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => desktopRef.current?.click()}
                className="btn-secondary px-2.5 py-1.5 min-h-[36px] text-xs"
                title="Replace"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                className="btn-secondary px-2.5 py-1.5 min-h-[36px] text-xs text-[#B3261E]"
                title="Remove"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {/* Mobile / Touch 3-action bar */}
          <div className="grid grid-cols-3 gap-2 sm:hidden">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => cameraRef.current?.click()}
              className="btn-secondary flex-col gap-1 py-2.5 px-2 text-[11px]"
            >
              <Camera className="h-4 w-4 text-[#B3261E]" />
              <span>Take photo</span>
            </button>
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => galleryRef.current?.click()}
              className="btn-secondary flex-col gap-1 py-2.5 px-2 text-[11px]"
            >
              <ImageIcon className="h-4 w-4 text-[#B3261E]" />
              <span>Gallery</span>
            </button>
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => browseRef.current?.click()}
              className="btn-secondary flex-col gap-1 py-2.5 px-2 text-[11px]"
            >
              <FolderOpen className="h-4 w-4 text-[#B3261E]" />
              <span>Browse files</span>
            </button>
          </div>

          {/* Desktop single Choose file button */}
          <div className="hidden sm:block">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => desktopRef.current?.click()}
              className="btn-secondary w-full justify-center"
            >
              <Upload className="h-4 w-4 text-[#B3261E]" />
              <span>{uploading ? "Uploading..." : "Choose file"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Hidden inputs */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={browseRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={desktopRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />

      {uploading && (
        <p className="text-xs text-[#6B5E57]">Uploading document...</p>
      )}
      {error && (
        <p className="text-xs font-medium text-[#B3261E]">{error}</p>
      )}
    </div>
  );
}
