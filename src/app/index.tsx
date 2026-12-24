import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAB_ICONS } from '@/core/tabs';
import type { TabId } from '@/core/types';
import {
  AlbumsPane,
  ArtistsPane,
  FoldersPane,
  GenresPane,
  PlaylistsPane,
  QueuesPane,
} from '@/features/library/LibraryPanes';
import { useLibraryStore } from '@/features/library/libraryStore';
import { isExpoGo } from '@/features/library/permissions';
import { SongsPane } from '@/features/library/SongsPane';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { NowPlayingPane } from '@/features/player/NowPlayingPane';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { EmptyState } from '@/shared/ui/EmptyState';
import { KeyboardArea } from '@/shared/ui/KeyboardArea';
import { OverflowMenu } from '@/shared/ui/OverflowMenu';

export default function HomeScreen() {
  const { colors, onAccent } = useAppTheme();
  const { t } = useI18n();
  const permissionGranted = useLibraryStore((state) => state.permissionGranted);
  const error = useLibraryStore((state) => state.error);
  const tracks = useLibraryStore((state) => state.tracks);
  const requestAccess = useLibraryStore((state) => state.requestAccess);
  const tabOrder = useSettingsStore((state) => state.tabOrder);
  const tabPosition = useSettingsStore((state) => state.tabPosition);
  const [section, setSection] = useState<TabId>('songs');
  const [tabHint, setTabHint] = useState<TabId | null>(null);
  const history = useRef<TabId[]>([]);
  const lastBackPress = useRef(0);
  const slide = useSharedValue(0);
  const fade = useSharedValue(1);

  const openTab = useCallback(
    (next: TabId, direction = 0) => {
      if (next !== section) {
        history.current = [...history.current.slice(-30), section];
        slide.set(direction === 0 ? 28 : direction * 36);
        fade.set(0.35);
        slide.set(withTiming(0, { duration: 220 }));
        fade.set(withTiming(1, { duration: 220 }));
        setSection(next);
        void Haptics.selectionAsync();
      }
    },
    [fade, section, slide],
  );

  const moveBy = useCallback(
    (step: number) => {
      const index = tabOrder.indexOf(section);
      const next = tabOrder[index + step];
      if (next) {
        openTab(next, step);
      }
    },
    [openTab, section, tabOrder],
  );

  const swipe = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-28, 28],
    failOffsetY: [-18, 18],
    onDeactivate: (event) => {
      if (event.translationX <= -56 || event.velocityX <= -700) {
        moveBy(1);
      } else if (event.translationX >= 56 || event.velocityX >= 700) {
        moveBy(-1);
      }
    },
  });

  const paneStyle = useAnimatedStyle(() => ({
    flex: 1,
    opacity: fade.get(),
    transform: [{ translateX: slide.get() }],
  }));

  useEffect(() => {
    if (!tabHint) {
      return;
    }
    const timer = setTimeout(() => setTabHint(null), 1400);
    return () => clearTimeout(timer);
  }, [tabHint]);

  // Back walks through visited tabs, then asks for a second press before leaving.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        const previous = history.current.pop();
        if (previous) {
          setSection(previous);
          return true;
        }
        if (Date.now() - lastBackPress.current < 2000) {
          return false;
        }
        lastBackPress.current = Date.now();
        ToastAndroid.show('Press BACK button again to exit', ToastAndroid.SHORT);
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  const content = useMemo(() => {
    switch (section) {
      case 'nowPlaying':
        return <NowPlayingPane />;
      case 'queues':
        return <QueuesPane />;
      case 'folders':
        return <FoldersPane />;
      case 'albums':
        return <AlbumsPane />;
      case 'artists':
        return <ArtistsPane />;
      case 'genres':
        return <GenresPane />;
      case 'playlists':
        return <PlaylistsPane />;
      default:
        return <SongsPane />;
    }
  }, [section]);

  const tabs = (
    <View style={styles.tabs}>
      {tabOrder.map((id) => (
        <TabButton
          key={id}
          id={id}
          active={id === section}
          label={t(id)}
          hint={tabHint === id}
          hintBackground={colors.surface}
          hintBorder={colors.border}
          hintColor={colors.text}
          accent={colors.accent}
          card={colors.card}
          iconColor={id === section ? onAccent : colors.text}
          onPress={() => openTab(id, tabOrder.indexOf(id) > tabOrder.indexOf(section) ? 1 : -1)}
          onLongPress={() => {
            setTabHint(id);
            void Haptics.selectionAsync();
          }}
        />
      ))}
    </View>
  );

  if (!permissionGranted) {
    const expoGo = isExpoGo();
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <EmptyState
          icon="folder-open-outline"
          title={
            Platform.OS === 'web'
              ? 'Open Cadence on Android'
              : expoGo
                ? 'Use the Cadence app build'
                : 'Allow music access'
          }
          subtitle={
            Platform.OS === 'web'
              ? 'Cadence is an offline Android music player. Run it on a device or emulator to scan local songs.'
              : expoGo
                ? 'Expo Go cannot access local music. From the project folder run npx expo run:android, then open Cadence.'
                : 'Cadence plays songs already stored on this device. It never streams or downloads music.'
          }
          actionLabel={Platform.OS === 'web' || expoGo ? undefined : 'Grant access'}
          onAction={Platform.OS === 'web' || expoGo ? undefined : () => void requestAccess()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardArea>
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: colors.text }]}>Cadence</Text>
            <Text style={{ color: colors.muted }}>
              {tracks.length} {t('localSongs')}
            </Text>
          </View>
          <OverflowMenu />
        </View>

        {tabPosition === 'top' ? tabs : null}
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        <GestureDetector gesture={swipe}>
          <Animated.View style={[styles.body, paneStyle]}>{content}</Animated.View>
        </GestureDetector>
        {section !== 'nowPlaying' ? <MiniPlayer onOpen={() => openTab('nowPlaying')} /> : null}
        {tabPosition === 'bottom' ? tabs : null}
      </KeyboardArea>
    </SafeAreaView>
  );
}

function TabButton({
  id,
  active,
  label,
  hint,
  hintBackground,
  hintBorder,
  hintColor,
  accent,
  card,
  iconColor,
  onPress,
  onLongPress,
}: {
  id: TabId;
  active: boolean;
  label: string;
  hint: boolean;
  hintBackground: string;
  hintBorder: string;
  hintColor: string;
  accent: string;
  card: string;
  iconColor: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={280}
      onPressIn={() => scale.set(withTiming(0.9, { duration: 80 }))}
      onPressOut={() => scale.set(withSpring(1, { damping: 12, stiffness: 220 }))}
      accessibilityLabel={label}
      style={styles.tabSlot}>
      {hint ? (
        <View pointerEvents="none" style={styles.hintAnchor}>
          <View style={[styles.hint, { backgroundColor: hintBackground, borderColor: hintBorder }]}>
            <Text numberOfLines={1} style={{ color: hintColor, fontWeight: '700' }}>{label}</Text>
          </View>
        </View>
      ) : null}
      <Animated.View style={[styles.tab, { backgroundColor: active ? accent : card }, animatedStyle]}>
        <Ionicons name={TAB_ICONS[id]} size={20} color={iconColor} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 28,
    fontWeight: '800',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 6,
    paddingVertical: 8,
    overflow: 'visible',
    zIndex: 3,
  },
  hintAnchor: {
    position: 'absolute',
    bottom: 46,
    left: -48,
    right: -48,
    alignItems: 'center',
    zIndex: 5,
  },
  hint: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tabSlot: {
    flex: 1,
    alignItems: 'center',
    overflow: 'visible',
  },
  tab: {
    width: '92%',
    maxWidth: 48,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  error: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
