import { useI18n } from '@/shared/hooks/useI18n';
import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';

export default function HelpScreen() {
  const { t } = useI18n();
  return <PlaceholderScreen title={t('helpAndInfo')} body={t('helpBody')} />;
}
