import React, { useRef, useState } from 'react';
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/services/api/client';
import { AlertCircle, CheckCircle2, ImagePlus, Trash2, Upload } from 'lucide-react';

const MAX_BYTES = 150 * 1024; // 150 KB strict cap

async function compressImageToWebP(file: File): Promise<{
  base64Data: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image file.'));
    image.src = dataUrl;
  });

  // Resize into square-friendly max 512px while keeping aspect ratio
  const maxDim = 512;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Iteratively compress as WebP to land cleanly under 150 KB (target ~100–145 KB)
  const qualities = [0.88, 0.8, 0.72, 0.62, 0.5, 0.38];
  for (const q of qualities) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', q),
    );
    if (blob && blob.size <= MAX_BYTES) {
      const b64 = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result));
        fr.onerror = () => reject(new Error('Failed to encode compressed image.'));
        fr.readAsDataURL(blob);
      });
      return { base64Data: b64, mimeType: 'image/webp', sizeBytes: blob.size };
    }
  }

  throw new Error('Could not compress image under 150 KB. Please choose a smaller photo.');
}

export const ProfileAvatarUploadSection: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const inputRef = useRef<HTMLInputElement>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [compressed, setCompressed] = useState<{
    base64Data: string;
    mimeType: string;
    sizeBytes: number;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const roleFolder =
    user?.role === 'MENTOR'
      ? 'members/mentor'
      : user?.role === 'DEVELOPER'
        ? 'members/developer'
        : 'heads';

  const currentAvatar = preview || (user as any)?.profileImageRef || null;
  const displayName =
    user?.displayName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.email ||
    '';

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, WebP, or AVIF).');
      return;
    }

    setIsProcessing(true);
    try {
      const result = await compressImageToWebP(file);
      setCompressed(result);
      setPreview(result.base64Data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to optimize image.');
      setCompressed(null);
      setPreview(null);
    } finally {
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    if (!compressed) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploading(true);
    try {
      const res: any = await apiClient.post('/users/me/avatar', {
        base64Data: compressed.base64Data,
        mimeType: compressed.mimeType,
      });
      const nextUrl = res?.data?.profileImageRef;
      if (user && nextUrl) {
        setUser({ ...user, profileImageRef: nextUrl } as any);
      }
      setPreview(null);
      setCompressed(null);
      setSuccessMsg(
        `Profile photo saved (${Math.round(compressed.sizeBytes / 1024)} KB WebP) to ${roleFolder}/.`,
      );
    } catch (err: any) {
      setErrorMsg(
        err?.error?.message ||
          err?.response?.data?.error?.message ||
          err?.message ||
          'Failed to upload profile photo.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploading(true);
    try {
      await apiClient.patch('/users/me', { profileImageRef: null });
      if (user) {
        setUser({ ...user, profileImageRef: null } as any);
      }
      setPreview(null);
      setCompressed(null);
      setSuccessMsg('Profile photo removed.');
    } catch (err: any) {
      setErrorMsg(err?.error?.message || err?.message || 'Failed to remove profile photo.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ImagePlus className="w-5 h-5 text-[#111111] dark:text-white" />
          <CardTitle>Profile Photo Upload</CardTitle>
        </div>
        <CardDescription>
          Auto-compressed to WebP (max 150 KB, target 100–150 KB) and stored under{' '}
          <code className="font-mono text-[11px]">{roleFolder}/</code>. Updating replaces your previous photo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#fecdd3] bg-[#ffe4e6]/70 px-4 py-2.5 text-xs text-[#be123c]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#d9f99d] bg-[#ecfccb]/70 px-4 py-2.5 text-xs text-[#3f6212]">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar src={currentAvatar} name={displayName} size="lg" />

          <div className="space-y-2 flex-1">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFilePick}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isProcessing}
                onClick={() => inputRef.current?.click()}
                icon={<Upload className="w-3.5 h-3.5" />}
              >
                Choose Photo
              </Button>
              {compressed && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={isUploading}
                  onClick={handleUpload}
                >
                  Save ({Math.round(compressed.sizeBytes / 1024)} KB)
                </Button>
              )}
              {(user as any)?.profileImageRef && !compressed && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isUploading}
                  onClick={handleRemove}
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                >
                  Remove
                </Button>
              )}
            </div>
            <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400">
              {compressed
                ? `Optimized to ${Math.round(compressed.sizeBytes / 1024)} KB WebP · Ready to save`
                : 'JPG, PNG, WebP, or AVIF · Automatically compressed under 150 KB'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
