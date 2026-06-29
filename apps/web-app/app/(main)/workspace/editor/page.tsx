'use client';

import { Editor } from '@/components/editor';
import type { LandingPageSearchParams } from '@/app/(main)/page';
import { use, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { WorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar';
import { useWorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar-context';
import { Button } from '@/components/ui/button';
import {
  defaultRecognizedFields,
  defaultSystemCombinations,
  mapFieldIdsToCategories,
  FieldCombination,
  validateCustomCategoryLabel,
} from '@/app/(main)/workspace/rules/utils/rule-groups';
import { RedactionStatistics, formatStatisticsForDisplay } from '@/lib/ai/statistics';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Trash2,
  Wand2,
  Eye,
  Settings,
  ChevronLeft,
  ChevronRight,
  Download,
  Save,
  Loader2,
  Menu,
  X,
  PanelRightOpen,
  Clock3,
} from 'lucide-react';
import { useViewportSize } from '@mantine/hooks';
import { WorkspaceRightPanel, RIGHT_PANEL_FULL_WIDTH, RIGHT_PANEL_COLLAPSED_WIDTH } from '@/app/(main)/workspace/_components/workspace-right-panel';

const DEFAULT_FIELD_SELECTION =
  defaultSystemCombinations.find((group) => group.id === 'basic-info')?.fieldIds ??
  defaultRecognizedFields.slice(0, 5).map((field) => field.id);

export default function EditorPage({
  searchParams,
}: {
  searchParams: Promise<LandingPageSearchParams>;
}) {
  const resolvedSearchParams = use(searchParams);
  const { sidebarWidth } = useWorkspaceSidebar();
  const { width: viewportWidth } = useViewportSize();
  const [consoleDrawerOpener, setConsoleDrawerOpener] = useState<(() => void) | null>(null);
  const [hasFile, setHasFile] = useState(false);
  const prevHasFileRef = useRef(false);
  const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>(DEFAULT_FIELD_SELECTION);
  const [selectedCombination, setSelectedCombination] = useState<FieldCombination | null>(null);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [customCategoryError, setCustomCategoryError] = useState<string | null>(null);
  const [redactionStats, setRedactionStats] = useState<RedactionStatistics | null>(null);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [downloadDialogOpen, setDownloadDialogOpen] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [editorState, setEditorState] = useState<{
    onDownload:() => void;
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
  } | null>(null);

  const { selectedCategories, customCategories: derivedCustomCategories } = useMemo(() => {
    const result = mapFieldIdsToCategories(selectedFieldIds, defaultRecognizedFields);
    if (process.env.NODE_ENV !== 'production') {
      console.log('[EditorPage] Category mapping:', {
        selectedFieldIds,
        selectedCategories: result.selectedCategories,
        derivedCustomCategories: result.customCategories,
      });
    }
    return result;
  }, [selectedFieldIds]);
  const combinedCustomCategories = useMemo(() => {
    const set = new Set<string>();
    derivedCustomCategories.forEach((item) => set.add(item));
    customCategories.forEach((item) => set.add(item));
    const combined = Array.from(set);

    if (process.env.NODE_ENV !== 'production') {
      console.log('[EditorPage] Combined custom categories:', {
        derivedCustomCategories: Array.from(derivedCustomCategories),
        manualCustomCategories: customCategories,
        combinedCustomCategories: combined,
      });
    }

    return combined;
  }, [derivedCustomCategories, customCategories]);

  const handleEditorStateChange = useCallback((state: {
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
  }) => {
    const { statistics, fileName: stateFileName, ...rest } = state;
    setEditorState(rest);
    setRedactionStats(statistics);
    if (stateFileName) {
      setFileName(stateFileName);
    }
    if (statistics) {
      console.log('[editor-page] statistics updated', statistics);
    } else {
      console.log('[editor-page] statistics cleared');
    }
  }, []);

  useEffect(() => {
    if (!hasFile) {
      const originalBodyOverflow = window.getComputedStyle(document.body).overflow;
      const originalHtmlOverflow = window.getComputedStyle(document.documentElement).overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';

      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [hasFile]);

  // 当文件被删除或新文件加载时，重置规则选择为默认值
  useEffect(() => {
    const prevHasFile = prevHasFileRef.current;
    const hasFileChanged = prevHasFile !== hasFile;
    prevHasFileRef.current = hasFile;

    if (hasFileChanged) {
      if (!hasFile && prevHasFile) {
        // 文件被删除时（从 true 变为 false），重置规则选择
        if (process.env.NODE_ENV !== 'production') {
          console.log('[EditorPage] File removed, resetting rule selection');
        }
      } else if (hasFile && !prevHasFile) {
        // 新文件加载时（从 false 变为 true），重置规则选择
        if (process.env.NODE_ENV !== 'production') {
          console.log('[EditorPage] New file loaded, resetting rule selection');
        }
      }

      // 无论是删除还是加载，都重置规则选择为默认值
      setSelectedFieldIds(DEFAULT_FIELD_SELECTION);
      setSelectedCombination(null);
      setCustomCategories([]);
      setCustomCategoryInput('');
      setCustomCategoryError(null);
    }
  }, [hasFile]);

  const handleAddCustomCategory = () => {
    const value = customCategoryInput.trim();
    const validationMessage = validateCustomCategoryLabel(value);
    if (validationMessage) {
      setCustomCategoryError(validationMessage);
      return;
    }
    const exists = customCategories.some((item) => item.toLowerCase() === value.toLowerCase());
    if (exists) {
      setCustomCategoryError('该自定义类别已存在');
      return;
    }
    setCustomCategories((prev) => {
      const updated = [...prev, value];
      if (process.env.NODE_ENV !== 'production') {
        console.log('[EditorPage] Custom category added:', {
          added: value,
          previous: prev,
          updated,
        });
      }
      return updated;
    });
    setCustomCategoryInput('');
    setCustomCategoryError(null);
  };

  const handleRemoveCustomCategory = (value: string) => {
    setCustomCategories((prev) => {
      const updated = prev.filter((item) => item !== value);
      if (process.env.NODE_ENV !== 'production') {
        console.log('[EditorPage] Custom category removed:', {
          removed: value,
          previous: prev,
          updated,
        });
      }
      return updated;
    });
    setCustomCategoryError(null);
  };

  const handleCustomCategoryChange = (value: string) => {
    setCustomCategoryInput(value);
    if (customCategoryError) {
      setCustomCategoryError(null);
    }
  };

  const handleManagerFieldChange = (fieldIds: string[]) => {
    setSelectedFieldIds(fieldIds);
  };

  const handleCombinationSelect = (
    combinationId: string | null,
    combination?: FieldCombination
  ) => {
    if (combinationId && combination) {
      setSelectedCombination(combination);
      setCustomCategories(combination.customCategories ?? []);
      setCustomCategoryInput('');
      setCustomCategoryError(null);
    } else {
      setSelectedCombination(null);
    }
  };

  // 使用与 Mobile 组件相同的 breakpoint（'lg' = 1200px）
  // 当视口宽度 < 1200px 时，使用悬浮球模式，避免布局计算冲突
  const isCompact = viewportWidth < 1200;

  const responsiveRightPanelOpenWidth = useMemo(
    () =>
      viewportWidth
        ? Math.max(240, Math.min(360, viewportWidth * 0.32))
        : RIGHT_PANEL_FULL_WIDTH,
    [viewportWidth]
  );

  const responsiveRightPanelCollapsedWidth = useMemo(
    () =>
      viewportWidth
        ? Math.max(44, Math.min(64, viewportWidth * 0.12))
        : RIGHT_PANEL_COLLAPSED_WIDTH,
    [viewportWidth]
  );

  // 在悬浮球模式下，右侧面板宽度为 0（使用抽屉代替）
  const rightPanelWidth = hasFile && !isCompact
    ? isRightPanelOpen
      ? responsiveRightPanelOpenWidth
      : responsiveRightPanelCollapsedWidth
    : 0;

  // 当切换为悬浮球模式时，自动关闭右侧面板
  useEffect(() => {
    if (isCompact && isRightPanelOpen) {
      setIsRightPanelOpen(false);
    }
  }, [isCompact, isRightPanelOpen]);

  return (
    <div
      className="h-screen bg-background flex flex-col overflow-hidden"
      style={{
        overscrollBehavior: 'none',
        touchAction: hasFile ? 'auto' : 'none',
      }}
    >
      <div className="flex flex-1 overflow-hidden">
        <WorkspaceSidebar />

        <main
          className="flex-1 transition-all duration-300 overflow-hidden"
          style={{
            marginLeft: `${sidebarWidth}px`,
            marginRight: `${rightPanelWidth}px`,
          }}
        >
          <div className="flex h-full">
            <div className="flex-1 overflow-hidden">
              <Editor
                searchParams={resolvedSearchParams}
                onFileLoaded={setHasFile}
                rightOffset={rightPanelWidth}
                leftOffset={sidebarWidth}
                onStateChange={handleEditorStateChange}
                analysisOptions={useMemo(() => {
                  const options = {
                  selectedCategories,
                  customCategories: combinedCustomCategories,
                  };
                  if (process.env.NODE_ENV !== 'production') {
                    const totalCategories =
                      options.selectedCategories.length + options.customCategories.length;
                    console.log('[EditorPage] Analysis options updated:', {
                      selectedCategories: options.selectedCategories,
                      customCategories: options.customCategories,
                      totalCategories,
                    });
                  }
                  return options;
                }, [selectedCategories, combinedCustomCategories])}
              />
            </div>
          </div>

          <WorkspaceRightPanel
            isOpen={isRightPanelOpen && hasFile}
            width={rightPanelWidth}
            onToggle={() => setIsRightPanelOpen((prev) => !prev)}
            fields={defaultRecognizedFields}
            selectedFieldIds={selectedFieldIds}
            onFieldsChange={handleManagerFieldChange}
            onCombinationSelect={handleCombinationSelect}
            selectedCombination={selectedCombination}
            customCategoryInput={customCategoryInput}
            customCategories={customCategories}
            customCategoryError={customCategoryError}
            onCustomCategoryInput={handleCustomCategoryChange}
            onAddCustomCategory={handleAddCustomCategory}
            onRemoveCustomCategory={handleRemoveCustomCategory}
            statistics={redactionStats}
            isAnalyzing={editorState?.isAnalyzing || false}
            onDrawerReady={setConsoleDrawerOpener}
            onRerun={editorState?.onAnalyzeImage}
            />
        </main>
      </div>

      {/* 调试组件：始终输出布局信息 */}
      <DebugLayoutInfo
        sidebarWidth={sidebarWidth}
        rightPanelWidth={rightPanelWidth}
        editorState={editorState}
      />

      {hasFile && editorState && (
        <>
          <CustomFooter
            sidebarWidth={sidebarWidth}
            rightOffset={rightPanelWidth}
            editorState={editorState}
            onOpenConsole={consoleDrawerOpener}
            onDownloadClick={() => setDownloadDialogOpen(true)}
          />
        </>
      )}

      {/* 下载确认弹窗 */}
      <Dialog open={downloadDialogOpen} onOpenChange={setDownloadDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>文件脱敏已完成</DialogTitle>
          </DialogHeader>
          <DialogDescription className="space-y-4 pt-4">
            <div>
              <span className="text-sm font-medium text-foreground">文件：</span>
              <span className="text-sm text-muted-foreground ml-2">{fileName || '未命名文件'}</span>
            </div>

            {redactionStats && redactionStats.total > 0 ? (
              <div>
                <span className="text-sm font-medium text-foreground">脱敏数据：</span>
                <span className="text-sm text-muted-foreground ml-2">
                  共识别 <span className="text-foreground font-semibold">{redactionStats.total}</span> 项（
                  {formatStatisticsForDisplay(redactionStats).map(
                    ({ categoryId, displayName, count }, index) => {
                      const primaryLabel = displayName.split(/[\\/]/)[0] ?? displayName;
                      return (
                        <span key={categoryId}>
                          {index > 0 && '，'}
                          {primaryLabel}{count}
                        </span>
                      );
                    }
                  )}
                  ）
                </span>
              </div>
            ) : (
              <div>
                <span className="text-sm font-medium text-foreground">脱敏数据：</span>
                <span className="text-sm text-muted-foreground ml-2">暂无脱敏数据</span>
              </div>
            )}

            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="download-report"
                checked={false}
                disabled
              />
              <label
                htmlFor="download-report"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-not-allowed text-muted-foreground"
              >
                同时下载脱敏统计报告
              </label>
            </div>
          </DialogDescription>
          <DialogFooter className="sm:justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setDownloadDialogOpen(false);
              }}
            >
              取消
            </Button>
            <Button
              onClick={() => {
                // 防重复点击：如果正在下载，直接返回
                if (editorState?.isDownloading) {
                  return;
                }
                // 执行实际下载
                editorState?.onDownload();
                setDownloadDialogOpen(false);
              }}
              disabled={editorState?.isDownloading}
            >
              {editorState?.isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  下载中...
                </>
              ) : (
                '确认下载'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// 调试组件：用于输出布局信息
function DebugLayoutInfo({
  sidebarWidth,
  rightPanelWidth,
  editorState,
}: {
  sidebarWidth: number;
  rightPanelWidth: number;
  editorState: any;
}) {
  const { width: viewportWidth } = useViewportSize();

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[DebugLayoutInfo]', {
        viewportWidth,
        sidebarWidth,
        rightPanelWidth,
        hasEditorState: !!editorState,
        pagesTrackWidth: editorState?.pagesTrackWidth ?? 'N/A',
        pagesTrackVisible: editorState?.pagesTrackVisible ?? 'N/A',
        canvasOffsetLeft: editorState?.canvasOffsetLeft ?? 'N/A',
      });
    }
  }, [viewportWidth, sidebarWidth, rightPanelWidth, editorState]);

  return null;
}

type CustomFooterProps = {
  sidebarWidth: number;
  rightOffset: number;
  onOpenConsole?: (() => void) | null;
  onDownloadClick: () => void;
  editorState: {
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
  };
};

function CustomFooter({
  sidebarWidth,
  rightOffset,
  editorState,
  onOpenConsole,
  onDownloadClick,
}: CustomFooterProps) {
  const [floatingMenuOpen, setFloatingMenuOpen] = useState(false);
  const [processingHintDismissed, setProcessingHintDismissed] = useState(false);
  const {
    onReset,
    onAnalyzeImage,
    onSave,
    isAnalyzing,
    isSaving,
    isDownloading,
    canSave,
    showRedacted,
    onToggleRedacted,
    onNextPage,
    onPreviousPage,
    currentPageIndex,
    numberOfPages,
    pagesTrackWidth,
    pagesTrackVisible,
  } = editorState;

  // 底栏左边界只取决于左侧栏（a）和缩略图（d），不受右侧控制台（b）影响
  // Editor 确保：缩略图隐藏时 pagesTrackWidth = 0，显示时 pagesTrackWidth > 0
  // 因此我们只需判断 pagesTrackWidth > 0 即可
  const footerLeft = useMemo(() => {
    const result = pagesTrackWidth > 0 ? sidebarWidth + pagesTrackWidth : sidebarWidth;

    // 调试日志（开发环境）
    if (process.env.NODE_ENV === 'development') {
      console.log('[FooterPosition]', {
        sidebarWidth,
        pagesTrackWidth,
        pagesTrackVisible,
        footerLeft: result,
        hasThumbnails: pagesTrackWidth > 0,
      });
    }

    return result;
  }, [sidebarWidth, pagesTrackWidth, pagesTrackVisible]);

  const { width } = useViewportSize();
  // 使用与 Mobile 组件相同的 breakpoint（'lg' = 1200px）
  const isCompact = width < 1200;

  useEffect(() => {
    if (!isCompact && floatingMenuOpen) {
      setFloatingMenuOpen(false);
    }
  }, [isCompact, floatingMenuOpen]);

  useEffect(() => {
    if (!isAnalyzing) {
      setProcessingHintDismissed(false);
    }
  }, [isAnalyzing]);

  const showProcessingOverlay = isCompact && isAnalyzing && !processingHintDismissed;
  const interactionsLocked = isAnalyzing;

  if (isCompact) {
    const compactActions = [
      {
        key: 'analyze',
        icon: isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />,
        onClick: onAnalyzeImage,
        disabled: isAnalyzing,
        label: '应用脱敏',
      },
      {
        key: 'save',
        icon: isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />,
        onClick: onSave,
        disabled: interactionsLocked || !canSave || isSaving,
        label: '保存编辑',
      },
      {
        key: 'download',
        icon: isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />,
        onClick: onDownloadClick,
        disabled: interactionsLocked || isDownloading,
        label: isDownloading ? '下载中...' : '下载文件',
      },
      {
        key: 'console',
        icon: <PanelRightOpen className="h-4 w-4" />,
        onClick: () => onOpenConsole?.(),
        disabled: interactionsLocked || !onOpenConsole,
        label: '控制台',
      },
      {
        key: 'toggle',
        icon: <Eye className="h-4 w-4" />,
        onClick: onToggleRedacted,
        disabled: interactionsLocked,
        label: showRedacted ? '显示脱敏' : '显示原文',
      },
      {
        key: 'reset',
        icon: <Trash2 className="h-4 w-4" />,
        onClick: onReset,
        disabled: interactionsLocked,
        label: '重置',
      },
    ];

    return (
      <>
        {showProcessingOverlay && (
          <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-background/85 px-6 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-border bg-card px-6 py-6 shadow-2xl text-center space-y-4">
              <div className="flex justify-center">
                <div className="h-14 w-14 rounded-full bg-primary/15 flex items-center justify-center">
                  <Loader2 className="h-7 w-7 text-primary animate-spin" />
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-lg font-semibold text-foreground">正在应用脱敏</p>
                <p className="text-sm text-muted-foreground">
                  系统正在分析文档并生成遮挡区域，请保持页面打开。
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-muted px-3 py-2 text-xs text-muted-foreground justify-center">
                <Clock3 className="h-4 w-4" />
                <span>平均耗时 10-20 秒，完成后将自动展示结果。</span>
              </div>
              <Button variant="outline" className="w-full" onClick={() => setProcessingHintDismissed(true)}>
                在后台等待
              </Button>
            </div>
          </div>
        )}
        {floatingMenuOpen && (
          <div className="fixed bottom-20 right-4 flex flex-col items-center gap-3 z-50">
            {compactActions.map(({ key, icon, onClick, disabled, label }) => (
              <Button
                key={key}
                size="icon"
                variant="secondary"
                className="rounded-full shadow-lg h-12 w-12"
                title={label}
                aria-label={label}
                disabled={disabled}
                onClick={() => {
                  onClick();
                  setFloatingMenuOpen(false);
                }}
              >
                {icon}
              </Button>
            ))}
          </div>
        )}
        <Button
          className="fixed bottom-4 right-4 rounded-full h-14 w-14 shadow-2xl z-50 bg-primary text-primary-foreground hover:scale-105 transition-transform"
          onClick={() => setFloatingMenuOpen((prev) => !prev)}
          aria-label={floatingMenuOpen ? '收起控制菜单' : '展开控制菜单'}
        >
          {floatingMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>
      </>
    );
  }

  return (
    <>
    <div
      className="border-t border-border bg-card py-4 px-6 fixed z-50"
      style={{
        left: `${footerLeft}px`,
        right: `${rightOffset}px`,
        bottom: 0,
        transition: 'left 0.3s ease, right 0.3s ease',
      }}
    >
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          variant="outline"
          size="sm"
          className="bg-transparent border-border text-muted-foreground hover:text-foreground flex items-center gap-2"
          title="清空文档"
          aria-label="清空文档"
          onClick={onReset}
        >
          <Trash2 className="h-4 w-4" />
            <span>清空文档</span>
        </Button>

          <Button
            variant="outline"
            size="sm"
            className="bg-transparent border-border text-muted-foreground hover:text-foreground flex items-center gap-2"
            title="保存当前编辑"
            aria-label="保存当前编辑"
            onClick={onSave}
            disabled={!canSave || isSaving}
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{isSaving ? '保存中...' : '保存编辑'}</span>
          </Button>

        <Button
          size="sm"
          className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2"
          title="应用脱敏"
          aria-label="应用脱敏"
          onClick={onAnalyzeImage}
          disabled={isAnalyzing}
        >
            {isAnalyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
          <Wand2 className="h-4 w-4" />
            )}
            <span>{isAnalyzing ? '处理中...' : '应用脱敏'}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="bg-transparent border-border text-muted-foreground hover:text-foreground flex items-center gap-2"
          title="切换原始视图"
          aria-label="切换原始视图"
          onClick={onToggleRedacted}
        >
          <Eye className="h-4 w-4" />
            <span>{showRedacted ? '显示脱敏' : '显示原文'}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="bg-transparent border-border text-muted-foreground hover:text-foreground flex items-center gap-2"
          title="脱敏样式设置"
          aria-label="脱敏样式设置"
          disabled
        >
          <Settings className="h-4 w-4" />
            <span>样式设置</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="bg-transparent border-border text-muted-foreground hover:text-foreground flex items-center gap-2"
          title="下载文件"
          aria-label="下载文件"
          onClick={onDownloadClick}
          disabled={interactionsLocked || isDownloading}
        >
          {isDownloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
          <Download className="h-4 w-4" />
          )}
          <span>{isDownloading ? '下载中...' : '下载文件'}</span>
        </Button>

        {numberOfPages > 1 && (
          <div className="flex items-center gap-2 ml-4">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 bg-transparent border-border"
              disabled={currentPageIndex === 0}
              onClick={onPreviousPage}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground">
              {currentPageIndex + 1} / {numberOfPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 bg-transparent border-border"
              disabled={currentPageIndex === numberOfPages - 1}
              onClick={onNextPage}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
