import { memo } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

type UnsavedChangesModalProps = {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
  leaveButtonText?: string;
  stayButtonText?: string;
};

export const UnsavedChangesModal = memo(
  ({ open, onStay, onLeave, leaveButtonText = '离开页面', stayButtonText = '继续当前编辑' }: UnsavedChangesModalProps) => (
    <Dialog open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>当前内容尚未保存</DialogTitle>
          <DialogDescription>离开页面后，当前文件的更改将会丢失。</DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-end gap-2">
          <Button variant="outline" onClick={onStay}>
            {stayButtonText}
          </Button>
          <Button onClick={onLeave}>{leaveButtonText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
);

UnsavedChangesModal.displayName = 'UnsavedChangesModal';
