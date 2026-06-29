'use client';

import { CONFIG } from '@/config';
import { PDFDocument } from 'pdf-lib';

type ValidationResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      message: string;
    };

const formatBytesToMb = (bytes: number) => (bytes / (1024 ** 2)).toFixed(0);

export const DEV_UPLOAD_LIMITS = CONFIG.devLimits;

export const validateFileAgainstDevUploadLimits = async (file: File): Promise<ValidationResult> => {
  if (!DEV_UPLOAD_LIMITS.enabled) {
    return { ok: true };
  }

  if (file.size > DEV_UPLOAD_LIMITS.maxFileSizeBytes) {
    return {
      ok: false,
      message: `当前测试阶段限制单个文件大小不超过 ${formatBytesToMb(DEV_UPLOAD_LIMITS.maxFileSizeBytes)}MB。`,
    };
  }

  if (file.type === 'application/pdf') {
    try {
      const buffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer);
      const pageCount = pdfDoc.getPageCount();
      if (pageCount > DEV_UPLOAD_LIMITS.maxPages) {
        return {
          ok: false,
          message: `当前测试阶段限制 PDF 页数不超过 ${DEV_UPLOAD_LIMITS.maxPages} 页。`,
        };
      }
    } catch {
      return {
        ok: false,
        message: '无法解析该 PDF 文件，请确认文件未损坏。',
      };
    }
  }

  return { ok: true };
};

