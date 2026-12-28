import { Modal, type ModalProps } from 'react-native';

import { useI18n } from '@/shared/hooks/useI18n';

// Modals render in their own window, so they set the app's layout direction themselves.
export function AppModal({ style, ...props }: ModalProps) {
  const { isRTL } = useI18n();
  return <Modal {...props} style={[{ direction: isRTL ? 'rtl' : 'ltr' }, style]} />;
}
