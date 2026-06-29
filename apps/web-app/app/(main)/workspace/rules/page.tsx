'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { WorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar';
import { useWorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar-context';
import { AppFooter } from '@/components/AppFooter';
import {
  defaultRecognizedFields,
  FieldCombination,
  getAllRuleGroups,
  isSystemRuleGroup,
  loadUserRuleGroups,
  saveUserRuleGroups,
  validateCustomCategoryLabel,
} from './utils/rule-groups';
import { notifications } from '@mantine/notifications';
import { Trash2, FilePlus2, RefreshCcw, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const generateGroupId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `user-${crypto.randomUUID()}`;
  }
  return `user-${Date.now()}`;
};

export default function RulesPage() {
  const { sidebarWidth } = useWorkspaceSidebar();
  const [ruleGroups, setRuleGroups] = useState<FieldCombination[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [customCategoryError, setCustomCategoryError] = useState<string | null>(null);
  const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>([]);

  useEffect(() => {
    const groups = getAllRuleGroups();
    setRuleGroups(groups);
    const defaultGroup = groups.find((group) => group.id === 'basic-info') ?? groups[0];
    applyGroup(defaultGroup);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const systemGroups = useMemo(
    () => ruleGroups.filter((group) => isSystemRuleGroup(group.id)),
    [ruleGroups]
  );
  const userGroups = useMemo(
    () => ruleGroups.filter((group) => !isSystemRuleGroup(group.id)),
    [ruleGroups]
  );
  const selectedFieldSet = useMemo(() => new Set(selectedFieldIds), [selectedFieldIds]);
  const isEditingUserGroup = selectedGroupId ? !isSystemRuleGroup(selectedGroupId) : false;

  function applyGroup(group: FieldCombination | null) {
    if (!group) {
      setSelectedGroupId(null);
      setGroupName('');
      setGroupDescription('');
      setCustomCategoryInput('');
      setCustomCategories([]);
      setCustomCategoryError(null);
      setSelectedFieldIds([]);
      return;
    }
    setSelectedGroupId(group.id);
    setGroupName(group.label);
    setGroupDescription(group.description ?? '');
    setSelectedFieldIds(group.fieldIds);
    setCustomCategories(group.customCategories ?? []);
    setCustomCategoryInput('');
    setCustomCategoryError(null);
  }

  function refreshGroups(nextSelectedId?: string) {
    const groups = getAllRuleGroups();
    setRuleGroups(groups);
    if (nextSelectedId) {
      const match = groups.find((g) => g.id === nextSelectedId);
      if (match) {
        applyGroup(match);
        return;
      }
    }
    if (selectedGroupId) {
      const match = groups.find((g) => g.id === selectedGroupId);
      if (match) {
        applyGroup(match);
      }
    }
  }

  const handleToggleField = (fieldId: string) => {
    setSelectedFieldIds((prev) =>
      prev.includes(fieldId) ? prev.filter((id) => id !== fieldId) : [...prev, fieldId]
    );
  };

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
    setCustomCategories((prev) => [...prev, value]);
    setCustomCategoryInput('');
    setCustomCategoryError(null);
  };

  const handleRemoveCustomCategory = (value: string) => {
    setCustomCategories((prev) => prev.filter((item) => item !== value));
    setCustomCategoryError(null);
  };

  const handleSaveGroup = (options?: { saveAsNew?: boolean }) => {
    const trimmedName = groupName.trim();
    const trimmedDescription = groupDescription.trim();
    const pendingValue = customCategoryInput.trim();

    if (!trimmedName) {
      notifications.show({ color: 'red', message: '请输入规则组名称' });
      return;
    }

    if (pendingValue.length > 0) {
      const validationMessage = validateCustomCategoryLabel(pendingValue) ?? '请点击“添加”按钮完成添加';
      setCustomCategoryError(validationMessage);
      notifications.show({ color: 'orange', message: validationMessage });
      return;
    }

    if (customCategoryError) {
      notifications.show({ color: 'orange', message: customCategoryError });
      return;
    }

    if (selectedFieldIds.length === 0 && customCategories.length === 0) {
      notifications.show({ color: 'orange', message: '请至少选择一个字段或输入自定义类别' });
      return;
    }

    const baseGroup: FieldCombination = {
      id: '',
      label: trimmedName,
      description: trimmedDescription || undefined,
      fieldIds: selectedFieldIds,
      customCategories: customCategories.length > 0 ? customCategories : undefined,
    };

    const saveAsNew = options?.saveAsNew ?? false;
    const userGroupsRaw = loadUserRuleGroups();

    if (!saveAsNew && selectedGroupId && !isSystemRuleGroup(selectedGroupId)) {
      const updatedGroup: FieldCombination = { ...baseGroup, id: selectedGroupId };
      const nextUserGroups = userGroupsRaw.some((g) => g.id === selectedGroupId)
        ? userGroupsRaw.map((g) => (g.id === selectedGroupId ? updatedGroup : g))
        : [...userGroupsRaw, updatedGroup];
      saveUserRuleGroups(nextUserGroups);
      notifications.show({ color: 'green', message: '规则组已更新' });
      refreshGroups(updatedGroup.id);
      return;
    }

    const newGroup: FieldCombination = { ...baseGroup, id: generateGroupId() };
    saveUserRuleGroups([...userGroupsRaw, newGroup]);
    notifications.show({ color: 'green', message: '规则组已保存' });
    refreshGroups(newGroup.id);
  };

  const handleDeleteGroup = (groupId: string) => {
    if (isSystemRuleGroup(groupId)) return;
    const userGroupsRaw = loadUserRuleGroups().filter((group) => group.id !== groupId);
    saveUserRuleGroups(userGroupsRaw);
    notifications.show({ color: 'green', message: '规则组已删除' });
    if (selectedGroupId === groupId) {
      applyGroup(null);
    }
    refreshGroups();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col transition-colors">
      <div className="flex flex-1">
        <WorkspaceSidebar />
        <main
          className="flex-1 p-8 md:p-12 transition-all duration-300"
          style={{ marginLeft: `${sidebarWidth}px` }}
        >
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">规则管理</h1>
                <p className="text-muted-foreground">
                  创建、修改并保存规则组，用于后续快速选择需要脱敏的字段。
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => applyGroup(null)}>
                  <RefreshCcw className="h-4 w-4 mr-2" />
                  新建规则组
                </Button>
                <Button onClick={() => handleSaveGroup({ saveAsNew: true })}>
                  <FilePlus2 className="h-4 w-4 mr-2" />
                  另存为新规则组
                </Button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
              <Card className="p-6 space-y-6 border-border">
                <div>
                  <h2 className="text-lg font-semibold text-foreground mb-2">系统规则组</h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    系统预置规则，可直接使用或作为模板复制。
                  </p>
                  <div className="space-y-2">
                    {systemGroups.map((group) => (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => applyGroup(group)}
                        className={cn(
                          'w-full text-left rounded-lg border px-4 py-3 transition-colors',
                          selectedGroupId === group.id
                            ? 'border-foreground bg-muted'
                            : 'border-border hover:border-foreground'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">{group.label}</span>
                          <span className="text-xs text-muted-foreground">
                            {group.fieldIds.length || defaultRecognizedFields.length} 个字段
                          </span>
                        </div>
                        {group.description && (
                          <p className="text-xs text-muted-foreground mt-1">{group.description}</p>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-foreground mb-2">我的规则组</h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    保存自定义规则组，跨页面复用。
                  </p>
                  <div className="space-y-2">
                    {userGroups.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        暂无自定义规则组，请在右侧填写后点击“保存规则组”创建。
                      </p>
                    )}
                    {userGroups.map((group) => (
                      <div
                        key={group.id}
                        className={cn(
                          'rounded-lg border px-4 py-3 transition-colors group',
                          selectedGroupId === group.id
                            ? 'border-foreground bg-muted'
                            : 'border-border hover:border-foreground'
                        )}
                      >
                        <button
                          type="button"
                          className="flex items-center justify-between w-full text-left"
                          onClick={() => applyGroup(group)}
                        >
                          <div>
                            <span className="font-medium text-foreground">{group.label}</span>
                            {group.description && (
                              <p className="text-xs text-muted-foreground mt-1">{group.description}</p>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {group.fieldIds.length} 个字段
                          </span>
                        </button>
                        <div className="flex justify-end mt-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                            onClick={() => handleDeleteGroup(group.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              <Card className="p-6 border border-border space-y-6">
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <label htmlFor="rule-name" className="text-sm font-medium text-foreground">
                      规则组名称
                    </label>
                    <Input
                      id="rule-name"
                      placeholder="如：简历基础信息"
                      value={groupName}
                      onChange={(event) => setGroupName(event.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="rule-description" className="text-sm font-medium text-foreground">
                      规则组描述（可选）
                    </label>
                    <Textarea
                      id="rule-description"
                      placeholder="用于说明此规则组的使用场景或注意事项"
                      value={groupDescription}
                      onChange={(event) => setGroupDescription(event.target.value)}
                      className="min-h-[80px]"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-foreground">敏感字段</label>
                    <span className="text-xs text-muted-foreground">
                      已选择 {selectedFieldIds.length} / {defaultRecognizedFields.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {defaultRecognizedFields.map((field) => (
                      <label
                        key={field.id}
                        className="flex items-center gap-2 rounded-md border border-border px-3 py-2 hover:border-foreground cursor-pointer"
                      >
                        <Checkbox
                          checked={selectedFieldSet.has(field.id)}
                          onCheckedChange={() => handleToggleField(field.id)}
                        />
                        <span className="text-sm text-foreground">{field.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="rule-custom" className="text-sm font-medium text-foreground">
                    自定义敏感字段
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="rule-custom"
                      placeholder="输入自定义类别"
                      value={customCategoryInput}
                      onChange={(event) => {
                        setCustomCategoryInput(event.target.value);
                        if (customCategoryError) {
                          setCustomCategoryError(null);
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          handleAddCustomCategory();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0"
                      onClick={handleAddCustomCategory}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {customCategoryError && (
                    <p className="text-xs text-destructive">{customCategoryError}</p>
                  )}
                  {customCategories.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {customCategories.map((category) => (
                        <span
                          key={category}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-1 text-xs text-foreground"
                        >
                          {category}
                          <button
                            type="button"
                            aria-label={`移除 ${category}`}
                            className="text-muted-foreground transition-colors hover:text-foreground"
                            onClick={() => handleRemoveCustomCategory(category)}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    仅支持中文（≤10 个字符）或英文（≤20 个字母）。自定义字段会作为额外的敏感类别传递给后端识别，例如：工号、社保号、纳税人识别号等。
                  </p>
                </div>

                <div className="flex flex-col md:flex-row gap-3">
                  <Button
                    className="flex-1"
                    onClick={() => handleSaveGroup({ saveAsNew: false })}
                  >
                    {isEditingUserGroup ? '更新规则组' : '保存规则组'}
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 bg-transparent"
                    onClick={() => handleSaveGroup({ saveAsNew: true })}
                  >
                    另存为新规则组
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </main>
      </div>
      <AppFooter variant="simple" />
    </div>
  );
}
