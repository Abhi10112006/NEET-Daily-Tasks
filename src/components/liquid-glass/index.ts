export { GlassButton, type GlassButtonProps, type GlassButtonSize } from './glass-button';
export { GlassCard, type GlassCardProps } from './glass-card';
export {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogIcon,
  GlassDialogTitle,
  GlassDialogTrigger,
  createAlertDialogController,
  createConfirm,
  createDialogController,
  type GlassDialogCloseProps,
  type GlassDialogContentProps,
  type GlassDialogProps,
  type GlassDialogTriggerProps,
} from './glass-dialog';
export { GlassInput, GlassInputError, type GlassInputProps } from './glass-input';
export { GlassSelect, type GlassSelectOption, type GlassSelectProps } from './glass-select';
export { GlassTabs, type GlassTabOption, type GlassTabsProps } from './glass-tabs';
export {
  GlassToast,
  GlassToastAction,
  GlassToastClose,
  GlassToastDescription,
  GlassToastTitle,
  GlassToaster,
  createToaster,
  toast,
  type GlassToastData,
  type GlassToastProps,
  type GlassToasterProps,
} from './glass-toast';
export { Checkbox, type CheckboxProps } from './controls/Checkbox';
export { Switch, type SwitchProps } from './controls/Switch';
export {
  SWEEP,
  pullPage,
  sweepFrom,
  sweepPage,
  warmSweep,
  type SweepFrom,
  type SweepLook,
  type SweepOptions,
  type SweepWave,
} from './glass-sweep';

export const GREEN_WAVE_COLORS: readonly [string, string, string, string] = [
  '#009646',
  '#30d158',
  '#8ceb5a',
  '#c4ff78',
];

export const BLUE_WAVE_COLORS: readonly [string, string, string, string] = [
  '#0b3fb8',
  '#0f6fff',
  '#5aa9ff',
  '#d6e9ff',
];
