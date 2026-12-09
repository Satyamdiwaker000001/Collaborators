import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, Button } from '@/components/ui';
import { apiClient } from '@/services/api/client';
import { Upload, CheckCircle2, AlertCircle } from 'lucide-react';

interface BulkUploadMembersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedMemberRow {
  email: string;
  firstName: string;
  lastName?: string | null;
  role: 'DEVELOPER' | 'MENTOR';
}

function parseCsvMembers(raw: string): ParsedMemberRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: ParsedMemberRow[] = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
    if (i === 0 && parts[0]?.toLowerCase() === 'email') continue;
    const email = parts[0] || '';
    const firstName = parts[1] || email.split('@')[0] || 'Member';
    const lastName = parts[2] || null;
    const rawRole = (parts[3] || 'DEVELOPER').toUpperCase();
    const role: 'DEVELOPER' | 'MENTOR' = rawRole === 'MENTOR' ? 'MENTOR' : 'DEVELOPER';
    if (email.includes('@')) {
      rows.push({ email, firstName, lastName, role });
    }
  }
  return rows;
}

export const BulkUploadMembersModal: React.FC<BulkUploadMembersModalProps> = ({
  isOpen,
  onClose,
}) => {
  const queryClient = useQueryClient();
  const [csvText, setCsvText] = useState(
    'email,firstName,lastName,role\ndev1@example.com,Aarav,Sharma,DEVELOPER\nmentor1@example.com,Priya,Verma,MENTOR',
  );
  const [selectedFile, setSelectedFile] = useState<{ name: string; base64: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    createdCount: number;
    skippedCount: number;
  } | null>(null);

  const parsedRows = parseCsvMembers(csvText);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.toLowerCase().split('.').pop() || '';
    setResult(null);
    setError('');

    if (ext === 'csv' || ext === 'txt') {
      setSelectedFile(null);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setCsvText(reader.result);
        }
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setSelectedFile({ name: file.name, base64: reader.result });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile && parsedRows.length === 0) {
      setError('No valid member rows found. Format: email,firstName,lastName,role');
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      const payload = selectedFile
        ? { fileName: selectedFile.name, fileBase64: selectedFile.base64 }
        : { members: parsedRows };
      const res: any = await apiClient.post('/users/bulk', payload);
      setResult({
        createdCount: res?.data?.createdCount ?? 0,
        skippedCount: res?.data?.skippedCount ?? 0,
      });
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err: any) {
      setError(err?.error?.message || err?.message || 'Bulk upload failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={() => {
        setResult(null);
        setError('');
        onClose();
      }}
      title="Bulk Upload Members"
      description="Upload a CSV file or paste rows to directly add Developers and Mentors without recruitment tests."
    >
      <div className="space-y-4 py-1">
        {result ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <h4 className="text-sm font-bold text-emerald-900">Bulk Upload Complete!</h4>
            <p className="text-xs text-emerald-800">
              <strong>{result.createdCount}</strong> members created
              {result.skippedCount > 0 && <> ({result.skippedCount} skipped)</>}.
            </p>
            <div className="pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setResult(null);
                  onClose();
                }}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#141c18]">
                Upload File (CSV, Excel, PDF, Word, TXT, JSON)
              </label>
              <input
                type="file"
                accept=".csv,.xlsx,.pdf,.docx,.txt,.json"
                onChange={handleFileUpload}
                className="text-xs text-[#526058] file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#eef1eb] file:text-[#234d39] hover:file:bg-[#dbe3dc] cursor-pointer"
              />
            </div>

            {selectedFile && (
              <div className="p-2.5 rounded-lg bg-[#eef1eb] border border-[#dbe3dc] text-xs text-[#234d39] flex items-center justify-between">
                <span>Selected file: <strong>{selectedFile.name}</strong></span>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="text-[11px] underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-[#141c18] block mb-1">
                Or Paste CSV Rows (email,firstName,lastName,role)
              </label>
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-lg border border-[#dbe3dc] bg-[#eef2f7] p-3 font-mono text-xs text-[#141c18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#234d39]/20"
              />
              <p className="text-[11px] text-[#526058] mt-1">
                Detected <strong>{parsedRows.length}</strong> valid member rows (Role: DEVELOPER or MENTOR).
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={isSubmitting || (!selectedFile && parsedRows.length === 0)}
                onClick={handleSubmit}
              >
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                {isSubmitting
                  ? 'Uploading...'
                  : selectedFile
                  ? `Upload ${selectedFile.name}`
                  : `Upload ${parsedRows.length} Members`}
              </Button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
};
