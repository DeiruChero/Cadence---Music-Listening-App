import { useI18n } from '@/shared/hooks/useI18n';
import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';

export default function OptionsMenusPlaceholder() {
  const { t } = useI18n();
  return <PlaceholderScreen title={t('optionsAndMenus')} />;
}
