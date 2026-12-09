import React from 'react';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  body: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  body,
  onCancel,
  onConfirm,
}) => {
  return (
    <GlassDialog
      alert={true}
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <GlassDialogContent dim={0.72} tint={0.88} blur={22}>
        <GlassDialogTitle>{title}</GlassDialogTitle>
        <GlassDialogDescription>{body}</GlassDialogDescription>
        <GlassDialogFooter>
          <GlassDialogClose variant="quiet" onClick={onCancel}>
            Cancel
          </GlassDialogClose>
          <GlassDialogClose variant="destructive" onClick={onConfirm}>
            Continue
          </GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
};
