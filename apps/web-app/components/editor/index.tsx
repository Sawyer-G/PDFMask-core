'use client';

import { LandingPageSearchParams } from '@/app/(main)/page';
import { Desktop } from '@/components/editor/components/desktop';
import { Mobile } from '@/components/editor/components/mobile';
import { DesktopMobileProps } from '@/components/editor/types';
import { ImageDropzone } from '@/components/image-dropzone';
import { CONFIG } from '@/config';
import { useAnalyzeImage } from '@/hooks/use-analyze-image';
import { useManualDrawing } from '@/hooks/use-manual-drawing';
import { usePdf, BoundingBoxWithMetadata } from '@/hooks/use-pdf';
import { usePdfExport } from '@/hooks/use-pdf-export';
import { SampleImage, sampleImageRects } from '@/utils/sample-images';
import { notifications } from '@mantine/notifications';
import { isNil } from 'lodash';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useViewportSize } from '@mantine/hooks';
import { canvasCoordinates } from '@/utils/image-coordinates';
import { calculateRedactionStatistics, RedactionStatistics } from '@/lib/ai/statistics';
import { SensitiveCategoryId } from '@/lib/ai/categories';
import {
  createHistoryRecord,
  updateHistoryRecord,
  fileToBase64,
  saveHistoryEditorState,
} from '@/lib/history/editor-integration';
import { useUnsavedChangesPrompt } from '@/contexts/UnsavedChangesPromptContext';

export const Editor = ({
  onFileLoaded,
  rightOffset = 0,
  leftOffset = 0,
  onStateChange,
  analysisOptions,
}: {
  searchParams: LandingPageSearchParams;
  onFileLoaded?: (hasFile: boolean) => void;
  rightOffset?: number;
  leftOffset?: number;
  onStateChange?: (state: {
    onDownload: () => void;
    onReset: () => void;
    onAnalyzeImage: () => void;
    onSave: () => void;
    isAnalyzing: boolean;
    isSaving: boolean;
    isDownloading: boolean;
    canSave: boolean;
    showRedacted: boolean;
    onToggleRedacted: () => void;
    onNextPage: () => void;
    onPreviousPage: () => void;
    currentPageIndex: number;
    numberOfPages: number;
    numberOfRedactions: number;
    pagesTrackWidth: number;
    pagesTrackVisible: boolean;
    canvasOffsetLeft: number;
    statistics: RedactionStatistics | null;
    fileName?: string;
  }) => void;
  analysisOptions?: {
    selectedCategories?: string[];
    customCategories?: string[];
  };
}) => {
  // Demo vars
  const [selectedSampleImage, setSelectedSampleImage] = useState<SampleImage | null>(null);
  const [fauxLoadingSampleImage, setFauxLoadingSampleImage] = useState(false);
  const [statistics, setStatistics] = useState<RedactionStatistics | null>(null);
  const [hasInitiatedEditing, setHasInitiatedEditing] = useState(false);

  // History tracking
  const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  // 使用 ref 跟踪是否正在处理文件上传，避免 FileReader 重复触发
  const isProcessingFileRef = useRef(false);
  // 使用 ref 跟踪是否正在下载，避免重复点击
  const isDownloadingRef = useRef(false);

  // 使用 ref 存储最新的 analysisOptions，避免闭包问题
  const analysisOptionsRef = useRef(analysisOptions);
  useEffect(() => {
    analysisOptionsRef.current = analysisOptions;
  }, [analysisOptions]);

  const {
    addManualBox,
    addServerBoxes,
    boxes,
    canvasBox: originalCanvasBox,
    currentPageIndex,
    deleteBox,
    fileExtension,
    loadFile,
    nextPage,
    numPages,
    onPdfLoaded,
    pageSize,
    pdfFile,
    pdfUrl,
    previousPage,
    mobileRef,
    desktopRef,
    resetPdf,
    togglePreviewRedacted,
    previewRedacted,
    goToPage,
  } = usePdf();
  const { setHasUnsavedChanges } = useUnsavedChangesPrompt();
  const markUnsaved = useCallback(() => setHasUnsavedChanges(true), [setHasUnsavedChanges]);
  const clearUnsaved = useCallback(() => setHasUnsavedChanges(false), [setHasUnsavedChanges]);

  const viewportSize = useViewportSize();

  // 计算策略：优先保持 Canvas 的大小，PagesTrack 根据剩余空间缩放
  const hasPagesTrack = numPages > 1;

  // 计算 Canvas 的最小宽度（基于页面尺寸，但设置一个合理的最小值）
  const MIN_CANVAS_WIDTH = 600; // Canvas 的最小宽度
  const PAGES_TRACK_MAX_WIDTH = 256; // PagesTrack 预览页面的最大宽度
  const PAGES_TRACK_PADDING = 16 * 2; // 左右 padding
  const SPACING = 16; // Canvas 和 PagesTrack 之间的间距

  // 计算 PagesTrack 的实际宽度（根据剩余空间动态调整）
  const rawPagesTrackWidth = useMemo(() => {
    if (!hasPagesTrack) return 0;

    // 可用空间 = 视口宽度 - 侧边栏（动态） - 右侧面板 - Canvas最小宽度 - 间距
    // 直接使用 leftOffset，因为它就是当前的 sidebarWidth
    const availableSpace =
      viewportSize.width - leftOffset - rightOffset - MIN_CANVAS_WIDTH - SPACING;

    // 提高最小宽度阈值：缩略图需要至少 240px 才能正常显示（包含 padding）
    // 如果空间不足，则完全隐藏缩略图，让底部栏对齐左侧栏
    const minPagesTrackContainerWidth = 240;
    if (availableSpace < minPagesTrackContainerWidth) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[Editor] PagesTrack hidden - insufficient space', {
          viewportWidth: viewportSize.width,
          leftOffset,
          rightOffset,
          availableSpace,
          minRequired: minPagesTrackContainerWidth,
        });
      }
      return 0;
    }

    // PagesTrack 宽度 = min(可用空间, 最大宽度 + padding)
    const maxPagesTrackWidth = PAGES_TRACK_MAX_WIDTH + PAGES_TRACK_PADDING;
    const result = Math.min(availableSpace, maxPagesTrackWidth);

    if (process.env.NODE_ENV === 'development') {
      console.log('[Editor] PagesTrack width calculated', {
        viewportWidth: viewportSize.width,
        leftOffset,
        rightOffset,
        availableSpace,
        result,
      });
    }

    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPagesTrack, viewportSize.width, rightOffset, leftOffset]);

  const showPagesTrack = hasPagesTrack && rawPagesTrackWidth > 0;
  const pagesTrackWidth = showPagesTrack ? rawPagesTrackWidth : 0;

  // 计算最终的 leftOffset（传入的 leftOffset + PagesTrack + 间距）
  // 注意：当缩略图隐藏时，Canvas 直接从左侧栏开始，所以 finalLeftOffset = leftOffset
  const finalLeftOffset = showPagesTrack
    ? leftOffset + pagesTrackWidth + SPACING
    : leftOffset;

  // 重新计算 canvasBox，优先保持 Canvas 的大小
  const canvasBox = useMemo(() => {
    if (!pageSize.width || !pageSize.height) {
      return originalCanvasBox;
    }
    return canvasCoordinates({
      imageSize: pageSize,
      viewportSize,
      headerHeight: CONFIG.layout.headerHeight,
      footerHeight: CONFIG.layout.footerHeight,
      leftOffset: finalLeftOffset,
      rightOffset,
    });
  }, [pageSize, viewportSize, finalLeftOffset, rightOffset, originalCanvasBox]);

  const { exportPdf } = usePdfExport();

  const {
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    hoveringOverBox,
    draftBox,
    resetDraftBox,
  } = useManualDrawing({
    boxes,
    mobileRef,
    desktopRef,
    currentPageIndex,
    addBox: (box) => {
      void addManualBox({ box, pageNumber: currentPageIndex });
      markUnsaved();
    },
    canvasBox,
  });

  const {
    mutate: analyzeImageData,
    isPending: isAnalyzing,
    reset: resetAnalyzing,
  } = useAnalyzeImage({
    onSuccess: async (data) => {
      // 重置文件处理标志，允许下次处理
      isProcessingFileRef.current = false;

      if (isNil(data)) return;
      // addServerBoxes 会调用 drawBoxes，drawBoxes 是异步的，会返回生成的 PDF URL
      const generatedPdfUrl = await addServerBoxes({ boxes: data });
      markUnsaved();

      // 处理成功，更新历史记录
      if (currentHistoryId) {
        const totalEntities = data.reduce(
          (sum, page) => sum + page.filter((box) => box.sensitive).length,
          0
        );

        let redactedFileData: string | undefined;
        try {
          // 使用 drawBoxes 返回的 PDF URL，或者 fallback 到当前的 pdfUrl
          const currentPdfUrl = generatedPdfUrl || pdfUrl;
          if (currentPdfUrl && currentPdfUrl.startsWith('blob:')) {
            // 从 blob URL 获取文件并转换为 base64
            const response = await fetch(currentPdfUrl);
            if (response.ok) {
              const blob = await response.blob();
              redactedFileData = await fileToBase64(new File([blob], pdfFile?.name || 'document.pdf', { type: 'application/pdf' }));
            }
          }
        } catch (error) {
          console.error('[editor] Failed to get redacted PDF for upload:', error);
          // 继续更新历史记录，即使文件上传失败
        }

        await updateHistoryRecord({
            historyId: currentHistoryId,
            success: true,
            redactedEntityCount: totalEntities,
            editorState: {
              boxes: data,
              currentPage: currentPageIndex,
              analysisOptions,
            },
          redactedFileData,
        });

        console.log('✅ Updated history record:', currentHistoryId, `(${totalEntities} entities)`, redactedFileData ? 'with file' : 'without file');

        notifications.show({
          message: `脱敏完成！已识别 ${totalEntities} 条敏感信息并保存到历史记录`,
          color: 'green',
        });
      }
    },
    onError: async () => {
      // 重置文件处理标志，允许下次处理
      isProcessingFileRef.current = false;

      // 处理失败，更新历史记录
      if (currentHistoryId) {
        await updateHistoryRecord({
            historyId: currentHistoryId,
            success: false,
        });
        console.log('❌ Updated history record as failed:', currentHistoryId);
      }
    },
    // 注意：这些初始化参数只在 hook 挂载时设置一次
    // 实际使用时，应该在调用 analyzeImageData 时传递最新的 analysisOptions
    selectedCategories: analysisOptions?.selectedCategories,
    customCategories: analysisOptions?.customCategories,
  });

  const onReset = () => {
    resetPdf();
    resetDraftBox();
    resetAnalyzing();
    setSelectedSampleImage(null);
    setFauxLoadingSampleImage(false);
    // 清除历史记录跟踪
    setCurrentHistoryId(null);
    clearUnsaved();
  };

  const handleFileUpload = async (f: File) => {
    // 防重复处理：如果正在处理文件，直接返回
    if (isProcessingFileRef.current) {
      console.warn('[handleFileUpload] File upload already in progress, ignoring duplicate call');
      return;
    }

    isProcessingFileRef.current = true;
    const reader = new FileReader();

    if (f.type === 'application/pdf') {
      // For PDFs, use readAsArrayBuffer
      reader.readAsArrayBuffer(f);

      reader.onload = async () => {
        const arrayBuffer = reader.result as ArrayBuffer;
        const base64String = btoa(
          new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
        );
        const base64Pdf = `data:application/pdf;base64,${base64String}`;

        // 创建历史记录（在开始处理之前）
        await createProcessingHistory(f, numPages);

        // 使用 ref 获取最新的 analysisOptions，避免闭包问题
        const currentAnalysisOptions = analysisOptionsRef.current;
        if (process.env.NODE_ENV !== 'production') {
          console.log('[Editor] analyzeImageData called with:', {
            selectedCategories: currentAnalysisOptions?.selectedCategories,
            customCategories: currentAnalysisOptions?.customCategories,
          });
        }
        // 注意：isProcessingFileRef 会在 analyzeImageData 的 onSuccess/onError 回调中重置
        void analyzeImageData({
          imageUrl: base64Pdf,
          selectedCategories: currentAnalysisOptions?.selectedCategories,
          customCategories: currentAnalysisOptions?.customCategories,
        });
      };

      reader.onerror = () => {
        isProcessingFileRef.current = false;
      };
    } else {
      // For images, use existing readAsDataURL
      reader.readAsDataURL(f);

      reader.onload = async () => {
        const base64Image = reader.result as string;

        // 创建历史记录（在开始处理之前）
        await createProcessingHistory(f, 1); // 图片默认1页

        // 使用 ref 获取最新的 analysisOptions，避免闭包问题
        const currentAnalysisOptions = analysisOptionsRef.current;
        if (process.env.NODE_ENV !== 'production') {
          console.log('[Editor] analyzeImageData called with:', {
            selectedCategories: currentAnalysisOptions?.selectedCategories,
            customCategories: currentAnalysisOptions?.customCategories,
          });
        }
        // 注意：isProcessingFileRef 会在 analyzeImageData 的 onSuccess/onError 回调中重置
        void analyzeImageData({
          imageUrl: base64Image,
          selectedCategories: currentAnalysisOptions?.selectedCategories,
          customCategories: currentAnalysisOptions?.customCategories,
        });
      };

      reader.onerror = () => {
        isProcessingFileRef.current = false;
      };
    }
  };

  // 创建处理历史记录
  const createProcessingHistory = async (file: File, pageCount: number) => {
    // 获取规则名称
    const ruleName = getRuleName();
    let sourceFileData: string | undefined;
    try {
      sourceFileData = await fileToBase64(file);
    } catch (error) {
      console.error('[editor] Failed to convert source file to base64', error);
    }

    // 创建历史记录
    const historyId = await createHistoryRecord({
      fileName: file.name,
      numPages: pageCount,
      ruleName,
      sourceFileData,
    });

    if (historyId) {
      setCurrentHistoryId(historyId);
      console.log('📝 Created history record:', historyId);
    }
    markUnsaved();
  };

  // 获取当前选择的规则名称
  const getRuleName = (): string => {
    const { selectedCategories = [], customCategories = [] } = analysisOptions || {};

    if (customCategories.length > 0) {
      return `自定义规则: ${customCategories.join(', ')}`;
    }

    if (selectedCategories.length > 0) {
      return `${selectedCategories.length} 个类别`;
    }

    return '默认规则';
  };

  const onAnalyzeImage = async () => {
    // 防重复点击：如果正在处理，直接返回
    // 双重保护：检查 React Query 状态和 ref 状态
    if (isAnalyzing || isProcessingFileRef.current) {
      console.warn('[onAnalyzeImage] Analysis already in progress, ignoring duplicate call');
      return;
    }

    if (selectedSampleImage) {
      setFauxLoadingSampleImage(true);
      setTimeout(() => {
        setFauxLoadingSampleImage(false);
        void addServerBoxes({ boxes: sampleImageRects[selectedSampleImage] });
      }, 3500);
      return;
    }

    if (!pdfFile) return;

    try {
      await handleFileUpload(pdfFile);
    } catch (error) {
      notifications.show({
        title: 'Error',
        message: 'Failed to analyze image',
        color: 'red',
      });
    }
  };

  const handleSaveHistory = async () => {
    // 防重复点击：如果正在保存，直接返回
    if (isSaving) return;

    if (!currentHistoryId) {
      notifications.show({
        title: '无法保存',
        message: '请先运行一次脱敏或打开历史记录后再保存。',
        color: 'yellow',
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        boxes,
        currentPage: currentPageIndex,
        analysisOptions,
        pageCount: numPages,
        updatedAt: new Date().toISOString(),
      };
      const success = await saveHistoryEditorState({
        historyId: currentHistoryId,
        editorState: payload,
      });
      if (success) {
        notifications.show({
          message: '保存成功，仍然可以继续编辑。',
          color: 'green',
        });
        clearUnsaved();
      } else {
        throw new Error('save-failed');
      }
    } catch (error) {
      console.error('[editor] Failed to save history', error);
      notifications.show({
        title: '保存失败',
        message: '保存时出现问题，请稍后重试。',
        color: 'red',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const onDownload = async () => {
    // 防重复点击：使用 ref 检查是否正在下载（避免状态更新延迟导致的重复调用）
    if (isDownloadingRef.current) {
      console.warn('[onDownload] Download already in progress, ignoring duplicate call');
      return;
    }

    if (!pdfUrl) return;

    // 更新 ref 和 state
    isDownloadingRef.current = true;
    setIsDownloading(true);
    const main = async (newPdfUrl: string, onCompleted?: () => void) => {
      try {
        const sanitizedFileName = (pdfFile?.name ?? 'document').replace(/^\//, '');
        await exportPdf({
          fileUrl: newPdfUrl,
          fileExtension: fileExtension ?? 'pdf',
          options: { fileName: sanitizedFileName },
        });
        notifications.show({
          message: 'File downloaded successfully',
          color: 'green',
        });
        onCompleted?.();
      } catch (error) {
        notifications.show({
          title: 'Error',
          message: 'Failed to download file',
          color: 'red',
        });
        onCompleted?.();
      }
    };

    try {
    if (previewRedacted) {
      await togglePreviewRedacted({
        onCompleted: async ({ pdfUrl: newPdfUrl }) => {
          if (!newPdfUrl) return;
          await main(newPdfUrl);
        },
      });
    } else {
      await main(pdfUrl);
      }
    } finally {
      // 重置 ref 和 state
      isDownloadingRef.current = false;
      setIsDownloading(false);
    }
  };

  const onSetFile = useCallback(
    async (f: File) => {
      await loadFile(f);
      setHasInitiatedEditing(true);
      markUnsaved();
    },
    [loadFile, markUnsaved]
  );

  const onClickSampleImage = useCallback(
    async (sampleImage: SampleImage) => {
      setHasInitiatedEditing(true);
      setSelectedSampleImage(sampleImage);
      const response = await fetch(sampleImage);
      const blob = await response.blob();
      const file = new File([blob], sampleImage, { type: blob.type });
      await loadFile(file);
      markUnsaved();
    },
    [loadFile, markUnsaved]
  );

  // 存储待加载的 editorState（从 sessionStorage 中读取）
  const [pendingEditorState, setPendingEditorState] = useState<{
    boxes?: BoundingBoxWithMetadata[][];
    currentPage?: number;
  } | null>(null);

  // 检查 sessionStorage 中是否有待处理的文件（从 workspace 页面传递过来的）
  useEffect(() => {
    const loadPendingFile = async () => {
      // 检查是否有待处理的示例图片
      const pendingSampleImage = sessionStorage.getItem('pendingSampleImage');
      if (pendingSampleImage) {
        sessionStorage.removeItem('pendingSampleImage');
        await onClickSampleImage(pendingSampleImage as SampleImage);
        return;
      }

      // 检查是否有待处理的文件
      const pendingFileData = sessionStorage.getItem('pendingFile');
      if (pendingFileData) {
        try {
          const fileData = JSON.parse(pendingFileData) as {
            name: string;
            type: string;
            size: number;
            lastModified: number;
            data: string;
            historyId?: string;
            editorState?: {
              boxes?: BoundingBoxWithMetadata[][];
              currentPage?: number;
              analysisOptions?: {
                selectedCategories?: string[];
                customCategories?: string[];
              };
            };
            fromHistory?: boolean;
          };
          sessionStorage.removeItem('pendingFile');

          // 将 base64 数据转换回 File 对象
          const base64Data = fileData.data;
          // 提取 base64 字符串（去掉 data URL 前缀，如果有的话）
          const base64String = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
          const byteCharacters = atob(base64String);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: fileData.type });
          const file = new File([blob], fileData.name, {
            type: fileData.type,
            lastModified: fileData.lastModified || Date.now(),
          });

          await onSetFile(file);

          setCurrentHistoryId(fileData.historyId ?? null);

          // 保存 editorState，等待文件加载完成后再加载
          if (fileData.editorState?.boxes?.length) {
            setPendingEditorState({
              boxes: fileData.editorState.boxes,
              currentPage: fileData.editorState.currentPage,
            });
          }
        } catch (error) {
          console.error('Failed to load pending file:', error);
          notifications.show({
            title: 'Error',
            message: 'Failed to load file from storage',
            color: 'red',
          });
        }
      }
    };

    // 如果有待处理的文件，无论是否已初始化编辑，都应该加载
    // 这样可以支持从历史记录继续编辑的场景
    const pendingFileData = sessionStorage.getItem('pendingFile');
    if (pendingFileData && !pdfFile) {
      void loadPendingFile();
    } else if (!hasInitiatedEditing && !pdfFile) {
      void loadPendingFile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasInitiatedEditing, pdfFile, onSetFile, onClickSampleImage]);

  // 当文件加载完成且有待加载的 editorState 时，加载脱敏框
  useEffect(() => {
    if (pdfFile && pdfUrl && pendingEditorState?.boxes?.length && numPages > 0) {
      // 确保 PDF 文档已完全加载（numPages > 0 表示文档已加载）
      const loadBoxes = async () => {
        try {
          // 额外等待一小段时间，确保 PDF.js 的 Document 组件完全初始化
          await new Promise<void>((resolve) => {
            setTimeout(() => {
              resolve();
            }, 200);
          });
          await addServerBoxes({ boxes: pendingEditorState.boxes! });
          if (typeof pendingEditorState.currentPage === 'number') {
            goToPage(pendingEditorState.currentPage);
          }
          // 清除待加载状态
          setPendingEditorState(null);
        } catch (error) {
          console.error('[Editor] Failed to load boxes from editorState:', error);
          // 如果加载失败，清除待加载状态，避免无限重试
          setPendingEditorState(null);
        }
      };
      void loadBoxes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfFile, pdfUrl, pendingEditorState, numPages]);

  // 注释掉 LandingPage 组件，使用 ImageDropzone 组件替代
  /*
  if (!hasInitiatedEditing) {
    return (
      <LandingPage
        searchParams={searchParams}
        setFile={onSetFile}
        onClickSampleImage={onClickSampleImage}
      />
    );
  }
  */

  // 通知父组件文件加载状态
  useEffect(() => {
    onFileLoaded?.(!!(pdfUrl && pdfFile));
  }, [pdfUrl, pdfFile, onFileLoaded]);

  // 使用 ref 存储回调，避免在依赖项中包含函数引用
  const onStateChangeRef = useRef(onStateChange);
  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  // 通知父组件状态变化 - 只在关键状态变化时调用，避免无限循环
  useEffect(() => {
    if (pdfUrl && pdfFile && onStateChangeRef.current) {
      onStateChangeRef.current({
        onDownload,
        onReset,
        onAnalyzeImage,
      onSave: handleSaveHistory,
        isAnalyzing: isAnalyzing || fauxLoadingSampleImage,
      isSaving,
      isDownloading,
      canSave: Boolean(currentHistoryId),
        showRedacted: previewRedacted,
        onToggleRedacted: togglePreviewRedacted,
        onNextPage: nextPage,
        onPreviousPage: previousPage,
        currentPageIndex,
        numberOfPages: numPages,
        numberOfRedactions: boxes.length,
        pagesTrackWidth: showPagesTrack ? pagesTrackWidth : 0,
        pagesTrackVisible: showPagesTrack,
        canvasOffsetLeft: finalLeftOffset,
        statistics,
        fileName: pdfFile.name,
      });
    }
    // 只依赖真正会变化的值，不包含函数引用
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pdfUrl,
    pdfFile,
    isAnalyzing,
    fauxLoadingSampleImage,
    previewRedacted,
    currentPageIndex,
    numPages,
    boxes.length,
    isSaving,
    isDownloading,
    currentHistoryId,
    pagesTrackWidth,
    showPagesTrack,
    finalLeftOffset, // 添加 finalLeftOffset 确保底部栏位置同步
    leftOffset, // 添加 leftOffset 确保侧边栏变化时同步
    statistics,
  ]);

  useEffect(() => {
    const MANUAL_CUSTOM_CATEGORY: SensitiveCategoryId = 'manual_custom';
    if (process.env.NEXT_PUBLIC_DEBUG_REDACTION === '1') {
      const inspectBoxes = boxes.map((page, pageIndex) =>
        page.slice(0, 5).map((box) => ({
          page: pageIndex,
          id: box.id,
          source: box.source,
          sensitive: box.sensitive,
          labels: Array.isArray(box.labels) ? [...box.labels] : box.labels,
          labelCount: Array.isArray(box.labels) ? box.labels.length : 0,
        }))
      );
      console.log('[editor] boxes snapshot', inspectBoxes);
      try {
        console.log('[editor] boxes snapshot raw', JSON.stringify(inspectBoxes, null, 2));
      } catch {
        // ignore stringify error
      }
    }
    const normalizedBoxes = boxes.map((page) =>
      page
        .map((box) => {
          const normalizedLabels =
            box.labels && box.labels.length > 0
              ? box.labels
              : box.source === 'user' && box.sensitive
                ? [MANUAL_CUSTOM_CATEGORY]
                : [];

          return {
          ...box,
            labels: normalizedLabels,
          text: box.text ?? '',
          };
        })
        .filter((box) => box.sensitive && box.labels.length > 0)
    );

    const hasStatisticsData = normalizedBoxes.some((page) => page.length > 0);

    if (process.env.NEXT_PUBLIC_DEBUG_REDACTION === '1') {
      const inspectNormalized = normalizedBoxes.map((page, pageIndex) =>
        page.slice(0, 5).map((box) => ({
          page: pageIndex,
          id: box.id,
          labels: box.labels,
          labelCount: box.labels.length,
          source: box.source,
          sensitive: box.sensitive,
        }))
    );
      console.log('[editor] normalized boxes for statistics', inspectNormalized);
      try {
        console.log('[editor] normalized boxes for statistics raw', JSON.stringify(inspectNormalized, null, 2));
      } catch {
        // ignore stringify error
      }
    }

    if (!hasStatisticsData) {
      setStatistics(null);
      return;
    }

    const selectedCategoryIds = (
      analysisOptions?.selectedCategories || []
    ) as SensitiveCategoryId[];
    const computed = calculateRedactionStatistics(
      normalizedBoxes,
      selectedCategoryIds,
      analysisOptions?.customCategories ?? []
    );
    setStatistics(computed);
  }, [boxes, analysisOptions?.selectedCategories, analysisOptions?.customCategories]);

  if (!pdfUrl || !pdfFile) {
    return (
      <ImageDropzone
        setFile={onSetFile}
        onClickSampleImage={onClickSampleImage}
        containerProps={{
          h: `calc(100vh - ${CONFIG.layout.headerHeight}px)`,
        }}
      />
    );
  }
  const sharedProps: Omit<DesktopMobileProps, 'imageRef'> = {
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    canvasBox,
    currentPageIndex,
    onPdfLoaded,
    hoveringOverBox,
    onDeleteBox: deleteBox,
    numberOfPages: numPages,
    draftBox,
    file: pdfUrl,
    togglePreviewRedacted,
    onDownload,
    onReset,
    onAnalyzeImage,
    onSave: handleSaveHistory,
    isAnalyzing: isAnalyzing || fauxLoadingSampleImage,
    isSaving,
    isDownloading,
    onPreviousPage: previousPage,
    onNextPage: nextPage,
    previewRedacted,
    fauxLoadingSampleImage,
    onPageChange: (page) => goToPage(page),
    numberOfRedactions: boxes.length,
    pagesTrackWidth: showPagesTrack ? pagesTrackWidth : undefined,
    sidebarWidth: leftOffset > 0 ? leftOffset : undefined,
    canSave: Boolean(currentHistoryId),
  };

  return (
    <>
      <Desktop
        visibleFrom={CONFIG.layout.mobileBreakpoint}
        imageRef={desktopRef}
        {...sharedProps}
      />
      <Mobile hiddenFrom={CONFIG.layout.mobileBreakpoint} imageRef={mobileRef} {...sharedProps} />
    </>
  );
};
