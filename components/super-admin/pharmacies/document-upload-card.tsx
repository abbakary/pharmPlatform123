"use client";

import { useMemo, useRef, useState } from "react";
import { Eye, Image as ImageIcon, FileText, RefreshCw, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type UploadKind = "businessLicense" | "tinCertificate" | "ownerIdProof";

export type DocumentUploadValue = {
  file: File | null;
  previewUrl: string | null;
};

interface DocumentUploadCardProps {
  kind: UploadKind;
  title: string;
  subtitle?: string;
  accept: string;
  value: DocumentUploadValue;
  onChange: (next: DocumentUploadValue) => void;
}

function isLikelyImage(file: File | null) {
  if (!file) return false;
  return file.type.startsWith("image/") || /\.(png|jpg|jpeg|gif|webp|bmp)$/i.test(file.name);
}

export function DocumentUploadCard({
  title,
  subtitle,
  accept,
  value,
  onChange,
}: DocumentUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const hasFile = !!value.file;
  const isImage = useMemo(() => isLikelyImage(value.file), [value.file]);

  const triggerPick = () => inputRef.current?.click();

  const fileIcon = isImage ? <ImageIcon className="h-4 w-4 text-emerald-600" /> : <FileText className="h-4 w-4 text-emerald-600" />;

  return (
    <>
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {fileIcon}
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">{title}</p>
              {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
            </div>
          </div>
          {hasFile ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : null}
        </div>

        <div className="px-4 py-4 space-y-3">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const nextFile = e.target.files?.[0] ?? null;
              if (!nextFile) return;

              const nextPreviewUrl = URL.createObjectURL(nextFile);

              // Revoke old preview URL to avoid memory leaks.
              if (value.previewUrl) URL.revokeObjectURL(value.previewUrl);

              onChange({ file: nextFile, previewUrl: nextPreviewUrl });
              setIsPreviewOpen(true);
            }}
          />

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant={hasFile ? "outline" : "default"}
              className="w-full justify-center"
              onClick={triggerPick}
            >
              {hasFile ? (
                <span className="inline-flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Replace
                </span>
              ) : (
                "Select file"
              )}
            </Button>

            {hasFile && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground truncate">{value.file?.name}</p>
                <Button type="button" variant="secondary" size="sm" className="gap-2" onClick={() => setIsPreviewOpen(true)}>
                  <Eye className="h-4 w-4" />
                  View
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Document preview</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-auto">
            {!value.previewUrl ? (
              <p className="text-sm text-muted-foreground">No file selected.</p>
            ) : isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value.previewUrl} alt={value.file?.name ?? "preview"} className="w-full rounded-lg border border-border" />
            ) : (
              <iframe
                title="Document preview"
                src={value.previewUrl}
                className="w-full h-[70vh] rounded-lg border border-border"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

