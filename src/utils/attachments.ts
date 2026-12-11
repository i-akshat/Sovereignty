import { generateId } from '../db/database';
import type { Attachment } from '../types/sovereignty';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB local-storage-friendly cap

export function readFileAsAttachment(file: File): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      reject(
        new Error(
          `"${file.name}" exceeds the 5 MB per-attachment local browser limit (${(
            file.size /
            (1024 * 1024)
          ).toFixed(1)} MB).`,
        ),
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read file contents.'));
        return;
      }
      resolve({
        id: generateId('att'),
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: reader.result,
        createdAt: new Date().toISOString(),
      });
    };
    reader.onerror = () => reject(new Error(`Failed reading "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
