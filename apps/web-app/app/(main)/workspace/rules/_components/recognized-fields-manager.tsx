'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { Check, ChevronsUpDown, RotateCcw, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  defaultRecognizedFields,
  FieldCombination,
  getAllRuleGroups,
  RecognizedField,
} from '@/app/(main)/workspace/rules/utils/rule-groups';

type SelectionMode = 'combination' | 'custom';

export type RecognizedFieldsManagerProps = {
  fields?: RecognizedField[];
  combinations?: FieldCombination[];
  selectedFieldIds?: string[];
  onFieldChange?: (fieldIds: string[]) => void;
  onCombinationSelect?: (combinationId: string | null, combination?: FieldCombination) => void;
  onRerun?: () => void;
  className?: string;
};

export function RecognizedFieldsManager({
  fields = defaultRecognizedFields,
  combinations,
  selectedFieldIds = [],
  onFieldChange,
  onCombinationSelect,
  onRerun,
  className,
}: RecognizedFieldsManagerProps) {
  const [mode, setMode] = useState<SelectionMode>('custom');
  const [selectedCombinationId, setSelectedCombinationId] = useState<string>('');
  const [customSelectedFields, setCustomSelectedFields] = useState<string[]>(selectedFieldIds);
  const [open, setOpen] = useState(false);
  const [customFieldsExpanded, setCustomFieldsExpanded] = useState(false);

  // 同步外部 selectedFieldIds 到内部状态
  // 使用 useRef 跟踪上一次的值，避免不必要的更新
  const prevSelectedFieldIdsRef = useRef<string[]>(selectedFieldIds);
  useEffect(() => {
    // 只有当 selectedFieldIds 真正变化时才更新内部状态
    // 使用深度比较避免引用相等但内容相同的情况
    const prevIds = prevSelectedFieldIdsRef.current;
    const hasChanged =
      prevIds.length !== selectedFieldIds.length ||
      prevIds.some((id, index) => id !== selectedFieldIds[index]);

    if (hasChanged) {
      if (process.env.NODE_ENV !== 'production') {
        console.log('[RecognizedFieldsManager] Syncing selectedFieldIds:', {
          prev: prevIds,
          current: selectedFieldIds,
        });
      }
      setCustomSelectedFields(selectedFieldIds);
      prevSelectedFieldIdsRef.current = selectedFieldIds;
    }
  }, [selectedFieldIds]);

  const allCombinations = useMemo(() => {
    if (combinations) {
      return combinations;
    }
    return getAllRuleGroups();
  }, [combinations]);

  const processedCombinations = useMemo(() => allCombinations.map((combo) => {
      if (combo.id === 'all') {
        return {
          ...combo,
          fieldIds: fields.map((f) => f.id),
        };
      }
      return combo;
    }), [allCombinations, fields]);

  const handleCombinationChange = (combinationId: string) => {
    setSelectedCombinationId(combinationId);
    const combination = processedCombinations.find((c) => c.id === combinationId);
    if (combination) {
      setCustomSelectedFields(combination.fieldIds);
      onFieldChange?.(combination.fieldIds);
      onCombinationSelect?.(combinationId, combination);
    }
    setOpen(false);
  };

  const handleCustomFieldToggle = (fieldId: string) => {
    const newSelection = customSelectedFields.includes(fieldId)
      ? customSelectedFields.filter((id) => id !== fieldId)
      : [...customSelectedFields, fieldId];

    setCustomSelectedFields(newSelection);
    onFieldChange?.(newSelection);
  };

  const handleModeChange = (newMode: SelectionMode) => {
    setMode(newMode);
    if (newMode === 'combination') {
      setCustomFieldsExpanded(false);
      if (selectedCombinationId) {
        const combination = processedCombinations.find((c) => c.id === selectedCombinationId);
        if (combination) {
          onFieldChange?.(combination.fieldIds);
          onCombinationSelect?.(selectedCombinationId, combination);
        }
      }
    } else {
      setCustomFieldsExpanded(true);
      setSelectedCombinationId('');
      onFieldChange?.(customSelectedFields);
      onCombinationSelect?.(null, undefined);
    }
  };

  const selectedCombination = processedCombinations.find((c) => c.id === selectedCombinationId);

  return (
    <div className={cn('space-y-4', className)}>
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">选择模式</Label>
        <RadioGroup
          value={mode}
          onValueChange={(value) => handleModeChange(value as SelectionMode)}
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="combination" id="field-combination" />
            <Label htmlFor="field-combination" className="text-xs font-normal cursor-pointer">
              规则组合
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="custom" id="field-custom" />
            <Label htmlFor="field-custom" className="text-xs font-normal cursor-pointer">
              自定义选择
            </Label>
          </div>
        </RadioGroup>
      </div>

      {mode === 'combination' && (
        <div className="space-y-2">
          <Label htmlFor="combination-select" className="text-xs text-muted-foreground">
            选择组合
          </Label>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                id="combination-select"
                variant="outline"
                role="combobox"
                aria-expanded={open}
                className="w-full justify-between h-8 px-2 !text-[11px] leading-tight bg-transparent"
              >
                {selectedCombination ? selectedCombination.label : '选择组合...'}
                <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
              <Command>
                <CommandInput placeholder="搜索组合..." className="h-8" />
                <CommandList>
                  <CommandEmpty>未找到组合</CommandEmpty>
                  <CommandGroup>
                    {processedCombinations.map((combination) => (
                      <CommandItem
                        key={combination.id}
                        value={combination.label}
                        onSelect={() => handleCombinationChange(combination.id)}
                        className="text-xs"
                      >
                        <Check
                          className={cn(
                            'mr-2 h-3 w-3',
                            selectedCombinationId === combination.id ? 'opacity-100' : 'opacity-0',
                          )}
                        />
                        <div className="flex flex-col">
                          <span>{combination.label}</span>
                          {combination.description && (
                            <span className="text-xs text-muted-foreground">{combination.description}</span>
                          )}
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          {selectedCombination && (
            <div className="rounded-lg border bg-muted/50 p-3 text-xs">
              <p className="font-medium mb-2">包含的字段：</p>
              <ul className="space-y-1">
                {selectedCombination.fieldIds.map((fieldId) => {
                  const field = fields.find((f) => f.id === fieldId);
                  return field ? (
                    <li key={fieldId} className="text-muted-foreground flex items-center gap-2">
                      <Check className="h-3 w-3" />
                      {field.label}
                    </li>
                  ) : null;
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {mode === 'custom' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">选择字段</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px] text-muted-foreground"
              onClick={() => setCustomFieldsExpanded((prev) => !prev)}
            >
              {customFieldsExpanded ? '收起' : '展开'}
              <ChevronDown
                className={cn(
                  'ml-1 h-3 w-3 transition-transform',
                  customFieldsExpanded ? 'rotate-180' : ''
                )}
              />
            </Button>
          </div>

          {customFieldsExpanded && (
          <div className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.id} className="flex items-center gap-2">
                <Checkbox
                  id={field.id}
                  checked={customSelectedFields.includes(field.id)}
                  onCheckedChange={() => handleCustomFieldToggle(field.id)}
                />
                <Label htmlFor={field.id} className="text-sm font-medium cursor-pointer">
                  {field.label}
                </Label>
              </div>
            ))}
          </div>
          )}

          <div className="text-xs text-muted-foreground space-y-1">
            <p>
            已选择 {customSelectedFields.length} / {fields.length} 个字段
            </p>
            {!customFieldsExpanded && customSelectedFields.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {customSelectedFields.slice(0, 6).map((fieldId) => {
                  const field = fields.find((f) => f.id === fieldId);
                  return field ? (
                    <span
                      key={fieldId}
                      className="px-2 py-0.5 rounded-full border bg-muted text-[11px] text-muted-foreground"
                    >
                      {field.label}
                    </span>
                  ) : null;
                })}
                {customSelectedFields.length > 6 && (
                  <span className="px-2 py-0.5 rounded-full border bg-muted text-[11px] text-muted-foreground">
                    +{customSelectedFields.length - 6}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {onRerun && (
        <Button variant="outline" size="sm" className="w-full bg-transparent" onClick={onRerun}>
          <RotateCcw className="h-4 w-4 mr-2" />
          重跑识别
        </Button>
      )}
    </div>
  );
}

export type { RecognizedField };
