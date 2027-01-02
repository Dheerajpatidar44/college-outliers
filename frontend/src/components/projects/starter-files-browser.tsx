"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  File as FileIcon,
  Folder,
  FolderOpen,
  Trash2,
  X,
} from "lucide-react";
import { getDownloadUrl } from "@/lib/api";
import type { ProjectFileDto } from "@/types/project";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface FolderGroup {
  name: string;
  files: { file: ProjectFileDto; innerName: string }[];
  totalBytes: number;
}

export function StarterFilesBrowser({
  projectId,
  files,
  compact = false,
  onDeleteFile,
  onDeleteFolder,
}: {
  projectId: string;
  files: ProjectFileDto[];
  compact?: boolean;
  onDeleteFile?: (fileId: string, filename: string) => void;
  onDeleteFolder?: (folderName: string, count: number) => void;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const { folders, rootFiles } = useMemo(() => {
    const folderMap = new Map<string, FolderGroup>();
    const roots: ProjectFileDto[] = [];

    for (const f of files) {
      const normalized = f.original_filename.replace(/\\/g, "/").replace(/^\/+/, "");
      const slashIdx = normalized.indexOf("/");
      if (slashIdx > 0) {
        const folderName = normalized.slice(0, slashIdx);
        const innerName = normalized.slice(slashIdx + 1) || normalized;
        if (!folderMap.has(folderName)) {
          folderMap.set(folderName, { name: folderName, files: [], totalBytes: 0 });
        }
        const grp = folderMap.get(folderName)!;
        grp.files.push({ file: f, innerName });
        grp.totalBytes += f.file_size_bytes;
      } else {
        roots.push(f);
      }
    }

    const sortedFolders = Array.from(folderMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    return { folders: sortedFolders, rootFiles: roots };
  }, [files]);

  if (files.length === 0) return null;

  const toggleFolder = (name: string) => {
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <div className={compact ? "mt-2.5 space-y-1.5" : "mt-3 space-y-2"}>
      {/* Folder Cards */}
      {folders.map((folder) => {
        const isOpen = Boolean(expanded[folder.name]);
        const folderZipUrl = getDownloadUrl(
          `/api/v1/projects/${projectId}/folders/download?folder=${encodeURIComponent(
            folder.name
          )}`
        );

        return (
          <div
            key={folder.name}
            className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-700 dark:bg-slate-900"
          >
            <div
              className={`flex items-center justify-between gap-2 ${
                compact ? "px-2.5 py-2" : "px-3.5 py-2.5"
              } transition hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70`}
            >
              <button
                type="button"
                onClick={() => toggleFolder(folder.name)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
              >
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#64748B]" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B]" />
                )}
                {isOpen ? (
                  <FolderOpen className="h-4 w-4 shrink-0 text-[#F59E0B]" />
                ) : (
                  <Folder className="h-4 w-4 shrink-0 fill-[#F59E0B]/20 text-[#F59E0B]" />
                )}
                <span
                  className={`truncate font-bold text-[#05192D] dark:text-white ${
                    compact ? "text-[12.5px]" : "text-[13.5px]"
                  }`}
                >
                  {folder.name}
                </span>
                <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-semibold text-[#475569] tabular-nums dark:bg-slate-800 dark:text-slate-300">
                  {folder.files.length}{" "}
                  {folder.files.length === 1 ? "file" : "files"}
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={folderZipUrl}
                  title={`Download ${folder.name}.zip`}
                  className="inline-flex h-7 items-center gap-1 rounded-[5px] bg-[#E3F9F1] px-2 text-[11px] font-bold text-[#053B2C] transition hover:bg-[#03EF62] dark:bg-emerald-500/15 dark:text-[#03EF62] dark:hover:bg-[#03EF62] dark:hover:text-[#05192D]"
                >
                  <Download className="h-3 w-3" />
                  <span className="hidden sm:inline">Download</span>
                </a>
                {onDeleteFolder && (
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(folder.name, folder.files.length)}
                    aria-label={`Delete folder ${folder.name}`}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[5px] text-rose-500 transition hover:bg-rose-50 dark:hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {isOpen && (
              <div className="divide-y divide-[#EDF2F7] border-t border-[#EDF2F7] bg-[#F8FAFC]/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
                {folder.files.map(({ file, innerName }) => (
                  <div
                    key={file.id}
                    className={`flex items-center justify-between gap-2 ${
                      compact ? "pl-8 pr-2.5 py-1.5 text-[11.5px]" : "pl-10 pr-3.5 py-2 text-[12.5px]"
                    }`}
                  >
                    <a
                      href={getDownloadUrl(file.download_url)}
                      className="flex min-w-0 flex-1 items-center gap-1.5 font-medium text-[#334155] hover:text-[#05192D] hover:underline dark:text-slate-200 dark:hover:text-white"
                    >
                      <FileIcon className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                      <span className="truncate">{innerName}</span>
                    </a>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[11px] text-[#94A3B8] tabular-nums">
                        {formatBytes(file.file_size_bytes)}
                      </span>
                      <a
                        href={getDownloadUrl(file.download_url)}
                        aria-label={`Download ${innerName}`}
                        className="text-[#059669] hover:text-[#053B2C] dark:text-[#03EF62]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      {onDeleteFile && (
                        <button
                          type="button"
                          onClick={() => onDeleteFile(file.id, file.original_filename)}
                          aria-label={`Remove ${innerName}`}
                          className="cursor-pointer rounded p-0.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Root-Level Files */}
      {rootFiles.map((f) => (
        <div
          key={f.id}
          className={`flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-700 dark:bg-slate-900 ${
            compact ? "px-2.5 py-1.5 text-[12px]" : "px-3.5 py-2.5 text-[13px]"
          }`}
        >
          <a
            href={getDownloadUrl(f.download_url)}
            className="flex min-w-0 flex-1 items-center gap-2 font-semibold text-[#05192D] hover:underline dark:text-white"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#03EF62]" />
            <span className="truncate">{f.original_filename}</span>
          </a>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-[11px] text-[#94A3B8] tabular-nums">
              {formatBytes(f.file_size_bytes)}
            </span>
            {onDeleteFile && (
              <button
                type="button"
                onClick={() => onDeleteFile(f.id, f.original_filename)}
                aria-label={`Remove ${f.original_filename}`}
                className="cursor-pointer rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
