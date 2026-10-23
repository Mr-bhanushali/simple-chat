import { ChatAttachment } from '../types/chat';

export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB max peer-to-peer payload

export function readFileAsAttachment(file: File): Promise<ChatAttachment> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      reject(new Error(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max supported size is 20MB.`));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const dataUrl = reader.result as string;

      if (file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          resolve({
            name: file.name,
            size: file.size,
            mimeType: file.type || 'image/png',
            dataUrl,
            dimensions: {
              width: img.naturalWidth,
              height: img.naturalHeight,
            },
          });
        };
        img.onerror = () => {
          resolve({
            name: file.name,
            size: file.size,
            mimeType: file.type || 'image/png',
            dataUrl,
          });
        };
        img.src = dataUrl;
      } else {
        resolve({
          name: file.name,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          dataUrl,
        });
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file.'));
    };

    reader.readAsDataURL(file);
  });
}
