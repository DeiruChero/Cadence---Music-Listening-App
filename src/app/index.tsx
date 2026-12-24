import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, ToastAndroid, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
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
  const { width } = useWindowDimensions();
  const [section, setSection] = useState<TabId>('songs');
  const [preview, setPreview] = useState<TabId | null>(null);
  const [tabHint, setTabHint] = useState<TabId | null>(null);
  const history = useRef<TabId[]>([]);
  const lastBackPress = useRef(0);
  const busy = useRef(false);
  const incoming = useRef<TabId | null>(null);
  const drag = useSharedValue(0);

  const finishTransition = useCallback((next: TabId) => {
    incoming.current = next;
    setSection(next);
  }, []);

  useLayoutEffect(() => {
    if (!incoming.current || section !== incoming.current) {
      return;
    }
    drag.set(0);
    setPreview(null);
    incoming.current = null;
    busy.current = false;
  }, [drag, section]);

  const openTab = useCallback(
    (next: TabId, direction = 0) => {
      if (next === section || busy.current) {
        return;
      }
      const from = tabOrder.indexOf(section);
      const to = tabOrder.indexOf(next);
      const step = direction === 0 ? (to > from ? 1 : -1) : direction;
      busy.current = true;
      history.current = [...history.current.slice(-30), section];
      setPreview(next);
      drag.set(0);
      drag.set(
        withTiming(-step * width, { duration: 280, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) {
            runOnJS(finishTransition)(next);
          }
        }),
      );
      void Haptics.selectionAsync();
    },
    [drag, finishTransition, section, tabOrder, width],
  );

  const settleSwipe = useCallback(
    (translationX: number, velocityX: number) => {
      if (busy.current) {
        return;
      }
      const index = tabOrder.indexOf(section);
      const forward = translationX <= -56 || velocityX <= -700;
      const backward = translationX >= 56 || velocityX >= 700;
      const next = forward ? tabOrder[index + 1] : backward ? tabOrder[index - 1] : undefined;
      if (!next) {
        drag.set(withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) {
            runOnJS(setPreview)(null);
          }
        }));
        return;
      }
      const step = forward ? 1 : -1;
      busy.current = true;
      history.current = [...history.current.slice(-30), section];
      setPreview(next);
      drag.set(
        withTiming(-step * width, { duration: 240, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) {
            runOnJS(finishTransition)(next);
          }
        }),
      );
      void Haptics.selectionAsync();
    },
    [drag, finishTransition, section, tabOrder, width],
  );

  const swipe = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-24, 24],
    failOffsetY: [-18, 18],
    onUpdate: (event) => {
      if (busy.current) {
        return;
      }
      const index = tabOrder.indexOf(section);
      const neighbor = event.translationX < 0 ? tabOrder[index + 1] : tabOrder[index - 1];
      setPreview(neighbor ?? null);
      drag.set(neighbor ? event.translationX : event.translationX * 0.28);
    },
    onDeactivate: (event) => {
      settleSwipe(event.translationX, event.velocityX);
    },
  });

  const currentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drag.get() }],
  }));
  const previewStyle = useAnimatedStyle(() => {
    const previewIndex = preview ? tabOrder.indexOf(preview) : tabOrder.indexOf(section);
    const side = previewIndex >= tabOrder.indexOf(section) ? 1 : -1;
    return { transform: [{ translateX: drag.get() + side * width }] };
  });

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
          openTab(previous, tabOrder.indexOf(previous) > tabOrder.indexOf(section) ? 1 : -1);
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
    }, [openTab, section, tabOrder]),
  );

  const renderPane = (id: TabId) => {
    switch (id) {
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
  };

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
          <View style={styles.body}>
            <Animated.View style={[styles.page, currentStyle]}>{renderPane(section)}</Animated.View>
            {preview ? <Animated.View style={[styles.page, previewStyle]}>{renderPane(preview)}</Animated.View> : null}
          </View>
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
  page: {
    ...StyleSheet.absoluteFill,
  },
  error: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
