import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, FileText, CheckCircle2, AlertTriangle, X, Loader2 } from 'lucide-react';
import { useImportPreview, useImportExecute } from '../../hooks/useCrm';
import { FloatingDropdown } from '../ui/FloatingDropdown';

interface CsvImportModalProps {
  isOpen: boolean;
  entityType: 'lead' | 'deal' | 'contact' | 'company';
  onClose: () => void;
  onSuccess?: () => void;
}

// Simple RFC-4180 CSV parser
function parseCsv(text: string): Array<Record<string, string>> {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i++) {
    const rawCols = lines[i].split(',');
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = (rawCols[idx] || '').trim().replace(/^["']|["']$/g, '');
    });
    rows.push(row);
  }

  return rows;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  entityType,
  onClose,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<Array<Record<string, string>>>([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'overwrite'>('skip');

  const previewMutation = useImportPreview();
  const executeMutation = useImportExecute();

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        const rows = parseCsv(text);
        setParsedRows(rows);
        previewMutation.mutate({ entityType, rows });
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleExecute = () => {
    if (parsedRows.length === 0) return;
    executeMutation.mutate(
      {
        entityType,
        rows: parsedRows,
        duplicateStrategy,
      },
      {
        onSuccess: () => {
          onSuccess?.();
          onClose();
        },
      }
    );
  };

  const entityTitle = entityType.charAt(0).toUpperCase() + entityType.slice(1) + 's';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative z-10 w-full max-w-2xl rounded-2xl bg-white border border-[#ECE0D6] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECE0D6] bg-[#FBF8F4]">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-orange-50 text-[#f97316] border border-orange-100">
                <UploadCloud className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#1A1A1A]">Import {entityTitle} via CSV</h3>
                <p className="text-xs text-[#6B6B6B]">Preview records and resolve duplicate entries</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6B6B6B] hover:bg-[#fff7ed] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            {/* File Upload Dropzone */}
            {!file ? (
              <label className="border-2 border-dashed border-[#ECE0D6] hover:border-[#f97316] rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#FBF8F4]/50">
                <UploadCloud className="w-10 h-10 text-[#f97316] mb-3" />
                <span className="text-sm font-semibold text-[#1A1A1A]">Choose a CSV file to upload</span>
                <span className="text-xs text-[#6B6B6B] mt-1">UTF-8 comma-separated file format</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#ECE0D6] bg-[#FBF8F4]">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-[#f97316]" />
                  <div>
                    <p className="text-xs font-semibold text-[#1A1A1A]">{file.name}</p>
                    <p className="text-[11px] text-[#6B6B6B]">
                      {parsedRows.length} rows parsed · {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setParsedRows([]);
                  }}
                  className="text-xs text-[#DC2626] hover:underline"
                >
                  Change file
                </button>
              </div>
            )}

            {/* Preview Loading */}
            {previewMutation.isPending && (
              <div className="p-6 text-center text-xs text-[#6B6B6B]">
                <Loader2 className="w-5 h-5 text-[#f97316] animate-spin mx-auto mb-2" />
                Scanning for duplicate records in your workspace...
              </div>
            )}

            {/* Preview Summary */}
            {previewMutation.data && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-slate-500 block">Total Records</span>
                    <span className="text-base font-bold text-slate-800">
                      {previewMutation.data.totalRows}
                    </span>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      previewMutation.data.duplicateCount > 0
                        ? 'border-amber-200 bg-amber-50/70 text-amber-800'
                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                    }`}
                  >
                    <span className="block">Duplicate Matches</span>
                    <span className="text-base font-bold">
                      {previewMutation.data.duplicateCount} detected
                    </span>
                  </div>
                </div>

                {/* Duplicate Strategy Selector */}
                <div>
                  <FloatingDropdown
                    label="Duplicate Resolution Strategy"
                    value={duplicateStrategy}
                    onChange={(val) => setDuplicateStrategy(val as 'skip' | 'overwrite')}
                    options={[
                      { value: 'skip', label: 'Skip duplicate records (Recommended)' },
                      { value: 'overwrite', label: 'Overwrite / update existing records' },
                    ]}
                  />
                </div>

                {/* Sample Rows Table */}
                {previewMutation.data.sampleRows?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-[#6B6B6B] uppercase tracking-wider mb-2">
                      Data Sample (First {previewMutation.data.sampleRows.length} rows)
                    </h4>
                    <div className="rounded-xl border border-[#ECE0D6] overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FBF8F4] border-b border-[#ECE0D6] text-[#6B6B6B]">
                          <tr>
                            {Object.keys(previewMutation.data.sampleRows[0]).slice(0, 4).map((k) => (
                              <th key={k} className="px-3 py-2 font-medium">
                                {k}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F3EDE4]">
                          {previewMutation.data.sampleRows.map((r, i) => (
                            <tr key={i} className="hover:bg-[#FBF8F4]">
                              {Object.values(r).slice(0, 4).map((v, j) => (
                                <td key={j} className="px-3 py-2 text-[#1A1A1A] truncate max-w-[150px]">
                                  {String(v)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[#ECE0D6] bg-white">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[#6B6B6B] hover:text-[#1A1A1A] border border-[#ECE0D6] hover:bg-[#fff7ed] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsedRows.length === 0 || executeMutation.isPending || previewMutation.isPending}
              onClick={handleExecute}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white transition-colors disabled:opacity-50"
            >
              {executeMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Import {parsedRows.length > 0 ? `${parsedRows.length} Records` : ''}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
