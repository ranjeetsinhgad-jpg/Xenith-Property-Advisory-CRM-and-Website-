import React, { useRef, useState } from 'react';
import { COMPANY_NAME, UserProfile } from '../types/crm';
import { CreateLeadInput } from '../services/firestoreService';
import {
  SAMPLE_META_GOOGLE_CSV,
  downloadSampleCsvTemplate,
  parseCsvToLeadInputs,
} from '../utils/crmUtils';
import { X, Upload, FileSpreadsheet, Download, CheckCircle2, AlertCircle } from 'lucide-react';

interface CsvImportModalProps {
  currentUser: UserProfile;
  teamMembers: UserProfile[];
  onClose: () => void;
  onImport: (leads: CreateLeadInput[]) => Promise<void>;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  currentUser,
  teamMembers,
  onClose,
  onImport,
}) => {
  const isAdmin = currentUser.role === 'admin';
  const assignablePool =
    isAdmin && teamMembers.length > 0
      ? teamMembers.filter((m) => m.isActive)
      : [currentUser];

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [assignMode, setAssignMode] = useState<string>(
    isAdmin ? 'round_robin' : currentUser.uid
  );
  const [rawCsv, setRawCsv] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [previewLeads, setPreviewLeads] = useState<CreateLeadInput[]>([]);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processCsv = (text: string, mode: string, label: string) => {
    setError(null);
    const parsed = parseCsvToLeadInputs(text, mode, assignablePool, currentUser);
    if (parsed.length === 0) {
      setError('No valid lead rows detected. Ensure the CSV has a header row and at least one lead row.');
      setPreviewLeads([]);
      return;
    }
    setRawCsv(text);
    setFileName(label);
    setPreviewLeads(parsed);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      processCsv(content, assignMode, file.name);
    };
    reader.onerror = () => {
      setError('Unable to read the selected file. Please upload a UTF-8 .csv file.');
    };
    reader.readAsText(file);
  };

  const handleLoadSampleBatch = () => {
    processCsv(
      SAMPLE_META_GOOGLE_CSV,
      assignMode,
      'Meta & Google Ads Live Sample Batch (5 Leads)'
    );
  };

  const handleAssignModeChange = (nextMode: string) => {
    setAssignMode(nextMode);
    if (rawCsv) {
      setPreviewLeads(parseCsvToLeadInputs(rawCsv, nextMode, assignablePool, currentUser));
    }
  };

  const handleConfirm = async () => {
    if (previewLeads.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      await onImport(previewLeads);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import leads.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="bg-white w-full sm:max-w-3xl rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="csv-import-title" className="text-base font-bold text-slate-900">
              Bulk Import Leads to Cloud Firestore
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {COMPANY_NAME} · Upload a Meta / Google Ads CSV export or test with a 5-lead sample
              batch
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lead Distribution Rule
              </label>
              {isAdmin ? (
                <select
                  value={assignMode}
                  onChange={(e) => handleAssignModeChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                >
                  <option value="round_robin">
                    Auto Round-Robin ({assignablePool.length} Active Team Members)
                  </option>
                  {assignablePool.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      Assign all to {m.displayName} ({m.email})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  disabled
                  value={`Assigned to ${currentUser.displayName} (You)`}
                  className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-600 cursor-not-allowed"
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadSampleCsvTemplate}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Sample CSV
              </button>
              <button
                type="button"
                onClick={handleLoadSampleBatch}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-800 transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Load 5 Meta Leads
              </button>
            </div>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-xl border border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/70 hover:bg-blue-50/30 transition-colors p-6 text-center"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800">
              {fileName ? fileName : 'Click to upload a .CSV lead sheet'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports: First Name, Last Name, Mobile Number, Email, Configuration, Budget Range,
              Target Location, Source, Remark
            </p>
          </div>

          {previewLeads.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Ready to import {previewLeads.length} leads into Firestore
                </span>
                <span className="text-xs text-slate-500">
                  Initial status: Called &amp; Follow-Up (Call Later)
                </span>
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Client</th>
                      <th className="py-2.5 px-3 font-semibold">Mobile</th>
                      <th className="py-2.5 px-3 font-semibold">Requirement</th>
                      <th className="py-2.5 px-3 font-semibold">Source</th>
                      <th className="py-2.5 px-3 font-semibold">Assigned To</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewLeads.map((l, idx) => (
                      <tr key={`${l.mobileNumber}-${idx}`} className="bg-white">
                        <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                          {l.firstName} {l.lastName}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {l.mobileNumber}
                        </td>
                        <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                          {l.configuration} · {l.targetLocation} · {l.budgetRange}
                        </td>
                        <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{l.source}</td>
                        <td className="py-2 px-3 font-medium text-blue-700 whitespace-nowrap">
                          {l.assignee.displayName}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={previewLeads.length === 0 || importing}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            {importing
              ? 'Importing to Firestore...'
              : `Import ${previewLeads.length > 0 ? `${previewLeads.length} Leads` : 'Leads'}`}
          </button>
        </div>
      </div>
    </div>
  );
};
