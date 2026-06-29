export type ProcessingParams = {
  fileName: string;
  numPages: number;
  ruleName?: string | null;
  sourceFileData?: string;
};

export type CompletionParams = {
  historyId: string;
  success: boolean;
  redactedEntityCount?: number;
  editorState?: any;
  redactedFileData?: string; // base64 data URL
};

export const createHistoryRecord = async (params: ProcessingParams): Promise<string | null> => {
  try {
    const { sourceFileData, ...rest } = params;
    const payload: {
      fileName: string;
      status: string;
      pageCount: number;
      ruleName?: string | null;
      processedAt: string;
      totalSensitiveCount: number;
      redactedFile: {
        variant: 'storage';
        storageProvider: 'gcs';
        storageBucket: string;
        storagePath: string;
      };
      sourceFile?: {
        variant: 'base64';
        data: string;
        contentType: string;
        fileExtension: string;
      };
    } = {
        fileName: rest.fileName,
        status: 'processing',
        pageCount: rest.numPages,
        ruleName: rest.ruleName,
        processedAt: new Date().toISOString(),
        totalSensitiveCount: 0,
      // 暂不上传 redacted 文件，避免初始请求过大
        redactedFile: {
          variant: 'storage' as const,
          storageProvider: 'gcs' as const,
          storageBucket: 'temp',
          storagePath: 'temp',
        },
    };

    // 如果有原始文件数据，添加到 payload 中
    if (sourceFileData) {
      payload.sourceFile = {
        variant: 'base64',
        data: sourceFileData,
        contentType: 'application/pdf',
        fileExtension: 'pdf',
      };
    }

    const response = await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error('Failed to create history via API');
      return null;
    }

    const data = await response.json() as { success: boolean; data?: { historyId: string } };
    return data.data?.historyId || null;
  } catch (error) {
    console.error('Error creating history via API:', error);
    return null;
  }
};

export const updateHistoryRecord = async (params: CompletionParams): Promise<boolean> => {
  try {
    const payload: {
      status: string;
      totalSensitiveCount: number;
      editorState?: any;
      redactedFile?: {
        variant: 'base64';
        data: string;
        contentType?: string;
        fileExtension?: string;
      };
    } = {
      status: params.success ? 'succeeded' : 'failed',
      totalSensitiveCount: params.redactedEntityCount || 0,
      editorState: params.editorState,
    };

    // 如果提供了文件数据，添加到 payload
    if (params.redactedFileData) {
      payload.redactedFile = {
        variant: 'base64',
        data: params.redactedFileData,
        contentType: 'application/pdf',
        fileExtension: 'pdf',
      };
    }

    const response = await fetch(`/api/history/${params.historyId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return response.ok;
  } catch (error) {
    console.error('Error updating history via API:', error);
    return false;
  }
};

export const saveHistoryEditorState = async ({
  historyId,
  editorState,
}: {
  historyId: string;
  editorState: unknown;
}): Promise<boolean> => {
  if (!historyId) return false;
  try {
      const response = await fetch(`/api/history/${historyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ editorState }),
      });
      return response.ok;
  } catch (error) {
    console.error('[history] Failed to save editor state', error);
    return false;
  }
};

/**
 * 将 File 对象转换为 base64
 */
export const fileToBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

/**
 * 将 data URL 转换为 File 对象
 */
export const dataUrlToFile = (dataUrl: string, fileName: string): File => {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/pdf';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], fileName, { type: mime });
};
