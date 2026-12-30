import { useState, type FormEvent } from 'react';
import { Download, FileText, Upload } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { useProjectDocuments, useUploadProjectDocument } from './hooks/useProjects';
import { useMyLeadScope } from '@/features/tasks/hooks/useTasks';
import { projectService } from '@/services/api/projectService';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles } from '@/types';

const DOCUMENT_CATEGORIES = [
  'PRD',
  'BRD',
  'SRS',
  'ERD',
  'DATABASE_DESIGN',
  'API_DOCUMENTATION',
  'FRONTEND_DOCUMENTATION',
  'BACKEND_DOCUMENTATION',
  'DEPLOYMENT_GUIDE',
  'TESTING_DOCUMENTATION',
  'USER_MANUAL',
] as const;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file'));
    reader.readAsDataURL(file);
  });
}

export function ProjectDocumentsTab({ projectId }: { projectId: string }) {
  const user = useAuthStore((s) => s.user);
  const { data: leadScopeData } = useMyLeadScope();
  const isTeamLeadForProject = Boolean(leadScopeData?.data?.ledProjectIds?.includes(projectId));
  const canUpload = user?.role === Roles.ADMIN || user?.role === Roles.MENTOR || isTeamLeadForProject;

  const { data, isLoading } = useProjectDocuments(projectId);
  const uploadMutation = useUploadProjectDocument(projectId);

  const [category, setCategory] = useState<string>('PRD');
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const documents = data?.data || [];

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!title.trim() || !selectedFile) {
      setErrorMsg('Please provide a document title and choose a file.');
      return;
    }

    try {
      const contentBase64 = await fileToBase64(selectedFile);
      await uploadMutation.mutateAsync({
        category,
        title: title.trim(),
        filename: selectedFile.name,
        contentBase64,
        contentType: selectedFile.type || 'application/octet-stream',
      });
      setTitle('');
      setSelectedFile(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Upload failed.');
    }
  };

  const handleDownload = async (documentId: string, docTitle: string) => {
    setErrorMsg(null);
    setDownloadingId(documentId);
    try {
      const blob = await projectService.downloadDocument(projectId, documentId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const baseName = docTitle.replace(/\.[^.]+$/, '').replace(/[/\\?%*:|"<>]/g, '_') || 'document';
      link.download = blob.type === 'application/pdf' || docTitle.toLowerCase().endsWith('.md')
        ? `${baseName}.pdf`
        : docTitle;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to download document.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {canUpload && (
        <Card className="border-slate-200/90 shadow-xs p-5">
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Document Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Architecture PRD v1"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">File</label>
              <input
                type="file"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs text-slate-600"
              />
            </div>
            <div>
              <Button type="submit" size="sm" disabled={uploadMutation.isPending} className="w-full">
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                {uploadMutation.isPending ? 'Uploading...' : 'Upload Document'}
              </Button>
            </div>
          </form>
          {errorMsg && <p className="text-xs text-rose-600 mt-2">{errorMsg}</p>}
        </Card>
      )}

      {!canUpload && errorMsg && (
        <p className="text-xs text-rose-600">{errorMsg}</p>
      )}

      <Card className="border-slate-200/90 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No project documents uploaded yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-400" />
                      <span className="font-semibold text-xs text-slate-900">{doc.title}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{doc.category.replace(/_/g, ' ')}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-mono text-slate-600">v{doc.version_no}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-slate-600">
                      {new Date(doc.uploaded_at).toLocaleDateString()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={downloadingId === doc.id}
                      onClick={() => handleDownload(doc.id, doc.title)}
                    >
                      <Download className="w-3.5 h-3.5 mr-1" />
                      {downloadingId === doc.id ? 'Downloading...' : 'Download'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
