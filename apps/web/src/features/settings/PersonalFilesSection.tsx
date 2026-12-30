import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '@/components/ui';
import { apiClient } from '@/services/api/client';
import { Download, FileLock2, Trash2, Upload } from 'lucide-react';

interface PersonalFileItem {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const PersonalFilesSection: React.FC = () => {
  const [files, setFiles] = useState<PersonalFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/personal-files');
      setFiles(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setErrorMsg('Unable to load personal files.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setUploading(true);
    try {
      const contentBase64 = await fileToBase64(file);
      await apiClient.post('/personal-files', {
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        contentBase64,
      });
      await loadFiles();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (item: PersonalFileItem) => {
    setErrorMsg(null);
    setBusyId(item.id);
    try {
      const blob = (await apiClient.get(`/personal-files/${item.id}/download`, {
        responseType: 'blob',
      })) as unknown as Blob;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Download failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    setBusyId(id);
    try {
      await apiClient.delete(`/personal-files/${id}`);
      await loadFiles();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileLock2 className="w-5 h-5 text-slate-500" />
            <CardTitle>Personal Private Files</CardTitle>
          </div>
          <CardDescription>
            Files stored here are strictly private to your account.
          </CardDescription>
        </div>
        <label className="inline-flex items-center">
          <input type="file" onChange={handleUpload} className="hidden" disabled={uploading} />
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#1b3c2c] transition-colors">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload File'}
          </span>
        </label>
      </CardHeader>
      <CardContent className="space-y-3">
        {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
        {loading ? (
          <p className="text-xs text-[#6b6b66] py-3">Loading personal files...</p>
        ) : files.length === 0 ? (
          <p className="text-xs text-[#6b6b66] py-3">No personal files uploaded yet.</p>
        ) : (
          <div className="divide-y divide-[#e8e8e4]/70">
            {files.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-semibold text-[#111111]">{item.filename}</p>
                  <p className="text-[11px] text-[#6b6b66]">
                    {formatBytes(item.sizeBytes)} · {new Date(item.uploadedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => handleDownload(item)}
                  >
                    <Download className="w-3.5 h-3.5 mr-1" />
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => handleDelete(item.id)}
                    className="border-rose-200 text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
