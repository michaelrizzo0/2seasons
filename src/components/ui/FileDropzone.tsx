"use client";

import { useState, useCallback, DragEvent } from "react";
import { useToast } from "@/components/Toast";

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  maxSize?: number; // in MB
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
}

export default function FileDropzone({
  onFilesSelected,
  accept = "*",
  maxSize = 10,
  maxFiles = 10,
  multiple = true,
  disabled = false,
  className = "",
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const { showToast } = useToast();

  const validateFiles = (files: File[]): File[] => {
    const validFiles: File[] = [];
    const maxSizeBytes = maxSize * 1024 * 1024;

    for (const file of files) {
      // Check file size
      if (file.size > maxSizeBytes) {
        showToast(`${file.name} is too large. Max size is ${maxSize}MB`, "error");
        continue;
      }

      // Check file type if accept is specified
      if (accept !== "*") {
        const acceptedTypes = accept.split(",").map((t) => t.trim());
        const fileExtension = `.${file.name.split(".").pop()?.toLowerCase()}`;
        const mimeType = file.type;

        const isAccepted = acceptedTypes.some((type) => {
          if (type.startsWith(".")) {
            return fileExtension === type.toLowerCase();
          }
          if (type.endsWith("/*")) {
            return mimeType.startsWith(type.replace("/*", ""));
          }
          return mimeType === type;
        });

        if (!isAccepted) {
          showToast(`${file.name} is not an accepted file type`, "error");
          continue;
        }
      }

      validFiles.push(file);

      // Check max files limit
      if (validFiles.length >= maxFiles) {
        if (files.length > maxFiles) {
          showToast(`Maximum ${maxFiles} files allowed`, "warning");
        }
        break;
      }
    }

    return validFiles;
  };

  const handleDragEnter = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (disabled) return;

      const files = Array.from(e.dataTransfer.files);
      const validFiles = validateFiles(files);

      if (validFiles.length > 0) {
        onFilesSelected(multiple ? validFiles : [validFiles[0]]);
      }
    },
    [disabled, multiple, onFilesSelected, validateFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        const files = Array.from(e.target.files);
        const validFiles = validateFiles(files);

        if (validFiles.length > 0) {
          onFilesSelected(validFiles);
        }
      }
    },
    [onFilesSelected, validateFiles]
  );

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative border-2 border-dashed rounded-xl transition-all duration-200
        ${isDragging
          ? "border-blue-500 bg-blue-500/10 scale-[1.02]"
          : "border-white/20 bg-white/5 hover:border-white/30 hover:bg-white/[0.07]"
        }
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
        ${className}
      `}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileInput}
        disabled={disabled}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        id="file-upload"
      />

      <div className="p-8 text-center">
        <div className="mb-4">
          <svg
            className={`w-12 h-12 mx-auto transition-colors ${
              isDragging ? "text-blue-400" : "text-white/40"
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>

        <div className="mb-2">
          <span className="text-sm font-medium">
            {isDragging ? (
              <span className="text-blue-400">Drop files here</span>
            ) : (
              <>
                <span className="text-blue-400">Click to upload</span>
                <span className="text-white/60"> or drag and drop</span>
              </>
            )}
          </span>
        </div>

        <p className="text-xs text-white/50">
          {accept !== "*" && (
            <>
              {accept.split(",").map((t) => t.trim()).join(", ")}
              <br />
            </>
          )}
          Max {maxSize}MB per file
          {multiple && `, up to ${maxFiles} files`}
        </p>
      </div>
    </div>
  );
}
