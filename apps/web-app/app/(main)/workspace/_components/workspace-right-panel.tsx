'use client';

import { useState, useEffect } from 'react';
import { CONFIG } from '@/config';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { formatStatisticsForDisplay, RedactionStatistics } from '@/lib/ai/statistics';
import { RecognizedField, FieldCombination } from '@/app/(main)/workspace/rules/utils/rule-groups';
import { RecognizedFieldsManager } from '@/app/(main)/workspace/rules/_components/recognized-fields-manager';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';

export type WorkspaceRightPanelProps = {
  isOpen: boolean;
  width: number;
  onToggle: () => void;
  fields: RecognizedField[];
  selectedFieldIds: string[];
  onFieldsChange: (fieldIds: string[]) => void;
  onCombinationSelect: (combinationId: string | null, combination?: FieldCombination) => void;
  selectedCombination: FieldCombination | null;
  customCategoryInput: string;
  customCategories: string[];
  customCategoryError: string | null;
  onCustomCategoryInput: (value: string) => void;
  onAddCustomCategory: () => void;
  onRemoveCustomCategory: (value: string) => void;
  statistics: RedactionStatistics | null;
  isAnalyzing: boolean;
  onDrawerReady?: (openDrawer: (() => void) | null) => void;
  /**
   * 重新运行识别分析的回调函数。
   * 当用户在字段选择或自定义类别更改后需要重新分析时调用。
   */
  onRerun?: () => void;
};

const FULL_WIDTH = 320;
const COLLAPSED_WIDTH = 52;

export function WorkspaceRightPanel(props: WorkspaceRightPanelProps) {
  const {
    isOpen,
    width,
    onToggle,
    fields,
    selectedFieldIds,
    onFieldsChange,
    onCombinationSelect,
    selectedCombination,
    customCategoryInput,
    customCategories,
    customCategoryError,
    onCustomCategoryInput,
    onAddCustomCategory,
    onRemoveCustomCategory,
    statistics,
    isAnalyzing,
    onDrawerReady,
    onRerun,
  } = props;

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const isForcedCompact = isOpen ? width <= COLLAPSED_WIDTH + 16 : false;
  const showContent = isOpen && !isForcedCompact;
  const shouldShowDrawer = !showContent && isOpen && width <= COLLAPSED_WIDTH + 16;

  useEffect(() => {
    if (onDrawerReady) {
      onDrawerReady(shouldShowDrawer ? () => setMobileDrawerOpen(true) : null);
    }
  }, [shouldShowDrawer, onDrawerReady]);

  if (width === 0) {
    return null;
  }

  const panelContent = (
        <>
          <h3 className="text-lg font-bold text-foreground mb-6 pl-1">脱敏规则选择</h3>

          <div className="mb-6 pb-6 border-b border-border">
            <RecognizedFieldsManager
              fields={fields}
              selectedFieldIds={selectedFieldIds}
              onFieldChange={onFieldsChange}
              onCombinationSelect={onCombinationSelect}
              onRerun={onRerun}
            />
            {selectedCombination && (
              <p className="mt-3 text-xs text-muted-foreground pl-1">
                当前规则组：<span className="text-foreground font-medium">{selectedCombination.label}</span>
              </p>
            )}
          </div>

          <div className="mb-6 pb-6 border-b border-border">
            <label
              htmlFor="editor-custom-categories"
              className="text-sm font-semibold text-foreground block mb-2 pl-1"
            >
              额外自定义类别
            </label>
            <div className="flex items-center gap-2 mb-2">
              <Input
                id="editor-custom-categories"
                placeholder="输入自定义类别"
                value={customCategoryInput}
                onChange={(event) => onCustomCategoryInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    onAddCustomCategory();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                onClick={onAddCustomCategory}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {customCategoryError && <p className="text-xs text-destructive">{customCategoryError}</p>}
            {customCategories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {customCategories.map((category) => (
                  <span
                    key={category}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] text-foreground"
                  >
                    {category}
                    <button
                      type="button"
                      aria-label={`移除 ${category}`}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => onRemoveCustomCategory(category)}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground pl-1">
              仅支持中文（≤10 个字符）或英文（≤20 个字母）。
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <span className="text-sm font-semibold text-foreground pl-1">统计预览</span>
            {isAnalyzing && <p className="text-xs text-muted-foreground">正在生成统计数据，请稍候…</p>}
            {!isAnalyzing && statistics && statistics.total > 0 && (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                <p className="text-xs text-muted-foreground pl-1">
                  共识别 <span className="text-foreground font-medium">{statistics.total}</span> 处敏感信息
                </p>
            {formatStatisticsForDisplay(statistics).map(({ categoryId, displayName, count }) => {
              const primaryLabel = displayName.split(/[\\/]/)[0] ?? displayName;
              return (
                <div key={categoryId} className="flex text-muted-foreground">
                  <span>{primaryLabel}：</span>
                    <span>共 {count} 处</span>
                </div>
              );
            })}
          </div>
            )}
            {!isAnalyzing && (!statistics || statistics.total === 0) && (
              <p className="text-xs text-muted-foreground">暂无统计数据，请先上传文档并执行“应用脱敏”。</p>
            )}
          </div>
        </>
  );

  if (shouldShowDrawer) {
    return (
      <Drawer open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        {!onDrawerReady && (
          <DrawerTrigger asChild>
            <Button className="fixed bottom-4 right-4 z-40 shadow-lg" size="sm" variant="default">
              控制台
            </Button>
          </DrawerTrigger>
        )}
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader>
            <DrawerTitle>控制台</DrawerTitle>
          </DrawerHeader>
          <div className="p-4 space-y-6 overflow-y-auto">{panelContent}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <aside
      className={cn(
        'hidden md:flex md:flex-col fixed right-0 border-l border-border bg-card p-4 transition-all duration-300 overflow-hidden z-30',
        showContent ? 'opacity-100' : 'opacity-90'
      )}
      style={{
        top: `${CONFIG.layout.headerHeight}px`,
        height: `calc(100vh - ${CONFIG.layout.headerHeight}px)`,
        width: `${width}px`,
      }}
    >
      <div className="flex justify-start">
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={onToggle}
          aria-label={isOpen ? '收起侧边面板' : '展开侧边面板'}
        >
          {isOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {showContent ? (
        panelContent
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-xs text-muted-foreground space-y-3">
          <div className="rotate-90 whitespace-nowrap">控制台</div>
        </div>
      )}
    </aside>
  );
}

export const RIGHT_PANEL_FULL_WIDTH = FULL_WIDTH;
export const RIGHT_PANEL_COLLAPSED_WIDTH = COLLAPSED_WIDTH;
