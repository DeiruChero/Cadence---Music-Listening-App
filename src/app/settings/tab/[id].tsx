import { useLocalSearchParams } from 'expo-router';

import type { TabId } from '@/core/types';
import { DEFAULT_TAB_ORDER } from '@/core/tabs';
import { useI18n } from '@/shared/hooks/useI18n';
import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';

export default function TabSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const tabId = DEFAULT_TAB_ORDER.includes(id as TabId) ? (id as TabId) : 'songs';
  return <PlaceholderScreen title={t(tabId)} />;
}
