import React, { useRef, useState } from 'react';
import { ExternalLink, Link2, Paperclip, Upload, X } from 'lucide-react';
import { TicketAttachment } from '../types/models';
import { createId } from '../storage/repository';

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function normalizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function deriveLinkLabel(urlString: string): string {
  try {
    const parsed = new URL(urlString);
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    const label = `${parsed.hostname}${path}`;
    return label.length > 48 ? `${label.slice(0, 45)}...` : label;
  } catch {
    return urlString;
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

interface AttachmentsSectionProps {
  attachments: TicketAttachment[];
  onChange: (next: TicketAttachment[]) => void;
  canEdit?: boolean;
  onRequireEdit?: () => boolean;
}

export function AttachmentsSection({
  attachments,
  onChange,
  canEdit = true,
  onRequireEdit,
}: AttachmentsSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [attachmentError, setAttachmentError] = useState('');

  const guardEdit = (): boolean => {
    if (!canEdit) {
      onRequireEdit?.();
      return false;
    }
    if (onRequireEdit && !onRequireEdit()) {
      return false;
    }
    return true;
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    if (!guardEdit()) return;

    setAttachmentError('');
    const oversized = files.find((f) => f.size > MAX_ATTACHMENT_BYTES);
    if (oversized) {
      setAttachmentError(
        `"${oversized.name}" exceeds the 5 MB per-file limit.`
      );
      return;
    }

    try {
      const nowIso = new Date().toISOString();
      const added = await Promise.all(
        files.map(async (file): Promise<TicketAttachment> => {
          const dataUrl = await readFileAsDataUrl(file);
          return {
            id: createId('att'),
            name: file.name,
            size: file.size,
            type: file.type || 'application/octet-stream',
            dataUrl,
            createdAt: nowIso,
          };
        })
      );
      onChange([...attachments, ...added]);
    } catch (err) {
      setAttachmentError(
        err instanceof Error ? err.message : 'Failed to attach file.'
      );
    }
  };

  const handleAddLink = () => {
    if (!guardEdit()) return;
    const normalized = normalizeLinkUrl(linkUrl);
    if (!normalized) {
      setAttachmentError('Enter a valid http:// or https:// URL.');
      return;
    }

    const created: TicketAttachment = {
      id: createId('att'),
      name: linkTitle.trim() || deriveLinkLabel(normalized),
      size: 0,
      type: 'text/uri-list',
      url: normalized,
      createdAt: new Date().toISOString(),
    };
    onChange([...attachments, created]);
    setLinkUrl('');
    setLinkTitle('');
    setAttachmentError('');
    setShowLinkInput(false);
  };

  const handleRemove = (id: string) => {
    if (!guardEdit()) return;
    onChange(attachments.filter((att) => att.id !== id));
    setAttachmentError('');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
          <Paperclip className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          <span>Attachments</span>
          {attachments.length > 0 && (
            <span className="font-mono text-xs font-normal text-slate-400 tabular-nums dark:text-slate-500">
              ({attachments.length})
            </span>
          )}
        </span>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileChange}
            className="hidden"
            aria-label="Attach files"
          />
          <button
            type="button"
            onClick={() => {
              if (!guardEdit()) return;
              setAttachmentError('');
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span>Add File</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!guardEdit()) return;
              setAttachmentError('');
              setShowLinkInput((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:bg-slate-800"
          >
            <Link2 className="h-3.5 w-3.5 shrink-0" />
            <span>Add Link</span>
          </button>
        </div>
      </div>

      {showLinkInput && (
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 sm:flex-row sm:items-center dark:border-white/[0.08] dark:bg-slate-800/40">
          <input
            type="text"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            placeholder="Label (optional)"
            aria-label="Link label"
            className="w-full rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none sm:w-36 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => {
              setLinkUrl(e.target.value);
              if (attachmentError) setAttachmentError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddLink();
              }
            }}
            placeholder="https://docs.example.com/spec"
            aria-label="Attachment URL"
            className="min-w-0 flex-1 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={handleAddLink}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Attach
          </button>
        </div>
      )}

      {attachmentError && (
        <p
          className="text-xs font-medium text-rose-600 dark:text-rose-400"
          role="alert"
        >
          {attachmentError}
        </p>
      )}

      {attachments.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-slate-50/50 dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-slate-800/30">
          {attachments.map((att) => {
            const href = att.dataUrl || att.url || '#';
            const isLink = Boolean(att.url && !att.dataUrl);
            return (
              <li
                key={att.id}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={!isLink ? att.name : undefined}
                  className="flex min-w-0 flex-1 items-center gap-2 text-slate-700 transition-colors duration-150 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white"
                >
                  {isLink ? (
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                  ) : (
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                  )}
                  <span className="truncate font-medium">{att.name}</span>
                  <span className="shrink-0 text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                    {isLink ? 'Link' : formatAttachmentSize(att.size)}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
                </a>
                <button
                  type="button"
                  onClick={() => handleRemove(att.id)}
                  aria-label={`Remove attachment ${att.name}`}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors duration-150 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700/70 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
