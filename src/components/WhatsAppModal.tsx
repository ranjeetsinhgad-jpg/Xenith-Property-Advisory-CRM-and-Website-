import React, { useMemo, useState } from 'react';
import { Lead } from '../types/crm';
import { buildWhatsAppTemplates, buildWhatsAppUrl } from '../utils/crmUtils';
import { X, MessageCircle, ExternalLink, Copy, Check } from 'lucide-react';

interface WhatsAppModalProps {
  lead: Lead;
  senderName: string;
  onClose: () => void;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  lead,
  senderName,
  onClose,
}) => {
  const templates = useMemo(
    () => buildWhatsAppTemplates(lead, senderName),
    [lead, senderName]
  );
  const [selectedId, setSelectedId] = useState<string>(templates[0].id);
  const [customText, setCustomText] = useState<string>(templates[0].message);
  const [copied, setCopied] = useState(false);

  const handleSelectTemplate = (id: string) => {
    setSelectedId(id);
    const tpl = templates.find((t) => t.id === id);
    if (tpl) setCustomText(tpl.message);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(customText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe; user can select textarea text
    }
  };

  const waHref = buildWhatsAppUrl(lead.mobileNumber, customText);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="wa-modal-title" className="text-base font-bold text-slate-900">
              WhatsApp Client Greeting
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lead.firstName} {lead.lastName} ·{' '}
              <span className="font-mono tabular-nums">+91 {lead.mobileNumber}</span> ·{' '}
              {lead.targetLocation}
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

        <div className="p-5 space-y-4">
          {/* Language Segmented Selector */}
          <div>
            <p className="text-xs font-medium text-slate-700 mb-2">
              Choose Template Language (Xenith Property Advisory)
            </p>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedId === tpl.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tpl.language}
                </button>
              ))}
            </div>
          </div>

          {/* Editable Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700">
                {templates.find((t) => t.id === selectedId)?.title}
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy text</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={5}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Open in WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
