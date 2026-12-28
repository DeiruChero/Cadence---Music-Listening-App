import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, ToastAndroid, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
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
  const { t, tr, isRTL } = useI18n();
  // In right-to-left layouts the next tab sits on the left.
  const flow = isRTL ? -1 : 1;
  const permissionGranted = useLibraryStore((state) => state.permissionGranted);
  const error = useLibraryStore((state) => state.error);
  const tracks = useLibraryStore((state) => state.tracks);
  const requestAccess = useLibraryStore((state) => state.requestAccess);
  const tabOrder = useSettingsStore((state) => state.tabOrder);
  const tabPosition = useSettingsStore((state) => state.tabPosition);
  const { width } = useWindowDimensions();
  const [section, setSection] = useState<TabId>('songs');
  const [peer, setPeer] = useState<TabId | null>(null);
  const [tabHint, setTabHint] = useState<TabId | null>(null);
  const history = useRef<TabId[]>([]);
  const lastBackPress = useRef(0);
  const busy = useRef(false);
  const committing = useRef<TabId | null>(null);
  const pendingSlide = useRef<{ next: TabId; step: number; duration: number } | null>(null);
  const shift = useSharedValue(0);
  const peerSide = useSharedValue(1);
  const activeIndex = useSharedValue(Math.max(0, tabOrder.indexOf('songs')));
  const peerIndex = useSharedValue(-1);
  const incomingIndex = useSharedValue(-1);
  const pageWidth = useSharedValue(width);

  useEffect(() => {
    pageWidth.set(width);
  }, [pageWidth, width]);

  useLayoutEffect(() => {
    if (busy.current) {
      return;
    }
    const index = tabOrder.indexOf(section);
    if (index >= 0) {
      activeIndex.set(index);
    }
  }, [activeIndex, section, tabOrder]);

  const showPeer = useCallback((next: TabId | null, side: number) => {
    peerSide.set(side);
    peerIndex.set(next ? tabOrder.indexOf(next) : -1);
    setPeer(next);
  }, [peerIndex, peerSide, tabOrder]);

  const finishTransition = useCallback((next: TabId) => {
    committing.current = next;
    setSection(next);
    setPeer(null);
  }, []);

  const startSlide = useCallback((next: TabId, step: number, duration: number) => {
    shift.set(
      withTiming(-step * width, { duration, easing: Easing.out(Easing.cubic) }, (finished) => {
        if (!finished) {
          return;
        }
        runOnJS(finishTransition)(next);
      }),
    );
  }, [finishTransition, shift, width]);

  useLayoutEffect(() => {
    if (!committing.current || section !== committing.current) {
      return;
    }
    activeIndex.set(tabOrder.indexOf(section));
    peerIndex.set(-1);
    incomingIndex.set(-1);
    shift.set(0);
    committing.current = null;
    busy.current = false;
  }, [activeIndex, incomingIndex, peerIndex, section, shift, tabOrder]);

  useLayoutEffect(() => {
    const pending = pendingSlide.current;
    if (!pending || peer !== pending.next) {
      return;
    }
    pendingSlide.current = null;
    startSlide(pending.next, pending.step, pending.duration);
  }, [peer, startSlide]);

  const slideTo = useCallback(
    (next: TabId, step: number, duration: number) => {
      busy.current = true;
      history.current = [...history.current.slice(-30), section];
      incomingIndex.set(tabOrder.indexOf(next));
      peerIndex.set(tabOrder.indexOf(next));
      peerSide.set(step);
      shift.set(0);
      pendingSlide.current = { next, step, duration };
      setPeer(next);
      void Haptics.selectionAsync();
    },
    [incomingIndex, peerIndex, peerSide, section, shift, tabOrder],
  );

  const openTab = useCallback(
    (next: TabId, direction = 0) => {
      if (next === section || busy.current) {
        return;
      }
      const from = tabOrder.indexOf(section);
      const to = tabOrder.indexOf(next);
      const step = direction === 0 ? (to > from ? 1 : -1) : direction;
      slideTo(next, step * flow, 280);
    },
    [flow, section, slideTo, tabOrder],
  );

  const settleSwipe = useCallback(
    (translationX: number, velocityX: number) => {
      if (busy.current) {
        return;
      }
      const index = tabOrder.indexOf(section);
      const moved = translationX * flow;
      const speed = velocityX * flow;
      const forward = moved <= -56 || speed <= -700;
      const backward = moved >= 56 || speed >= 700;
      const next = forward ? tabOrder[index + 1] : backward ? tabOrder[index - 1] : undefined;
      if (!next) {
        shift.set(withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) {
            runOnJS(showPeer)(null, 1);
          }
        }));
        return;
      }
      const step = (forward ? 1 : -1) * flow;
      busy.current = true;
      history.current = [...history.current.slice(-30), section];
      incomingIndex.set(tabOrder.indexOf(next));
      peerIndex.set(tabOrder.indexOf(next));
      peerSide.set(step);
      if (peer === next) {
        startSlide(next, step, 240);
      } else {
        pendingSlide.current = { next, step, duration: 240 };
        setPeer(next);
      }
      void Haptics.selectionAsync();
    },
    [flow, incomingIndex, peer, peerIndex, peerSide, section, shift, showPeer, startSlide, tabOrder],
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
      const side = event.translationX < 0 ? 1 : -1;
      const neighbor = tabOrder[index + side * flow];
      showPeer(neighbor ?? null, side);
      shift.set(neighbor ? event.translationX : event.translationX * 0.28);
    },
    onDeactivate: (event) => {
      settleSwipe(event.translationX, event.velocityX);
    },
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
        ToastAndroid.show(tr('Press BACK button again to exit'), ToastAndroid.SHORT);
        return true;
      });
      return () => subscription.remove();
    }, [openTab, section, tabOrder, tr]),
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
              ? tr('Open Cadence on Android')
              : expoGo
                ? tr('Use the Cadence app build')
                : tr('Allow music access')
          }
          subtitle={
            Platform.OS === 'web'
              ? tr('Cadence is an offline Android music player. Run it on a device or emulator to scan local songs.')
              : expoGo
                ? tr('Expo Go cannot access local music. From the project folder run npx expo run:android, then open Cadence.')
                : tr('Cadence plays songs already stored on this device. It never streams or downloads music.')
          }
          actionLabel={Platform.OS === 'web' || expoGo ? undefined : tr('Grant access')}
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
              {tr('{count} local songs', { count: tracks.length })}
            </Text>
          </View>
          <OverflowMenu />
        </View>

        {tabPosition === 'top' ? tabs : null}
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{tr(error)}</Text> : null}
        <GestureDetector gesture={swipe}>
          <View style={[styles.body, { backgroundColor: colors.bg }]}>
            {(peer && peer !== section ? [section, peer] : [section])
              .slice()
              .sort((left, right) => tabOrder.indexOf(left) - tabOrder.indexOf(right))
              .map((id) => (
                <TabPane
                  key={id}
                  index={tabOrder.indexOf(id)}
                  activeIndex={activeIndex}
                  peerIndex={peerIndex}
                  peerSide={peerSide}
                  shift={shift}
                  pageWidth={pageWidth}
                  backgroundColor={colors.bg}
                  solo={!peer || peer === section}>
                  {renderPane(id)}
                </TabPane>
              ))}
          </View>
        </GestureDetector>
        {section !== 'nowPlaying' ? <MiniPlayer onOpen={() => openTab('nowPlaying')} /> : null}
        {tabPosition === 'bottom' ? tabs : null}
      </KeyboardArea>
    </SafeAreaView>
  );
}

function TabPane({
  index,
  activeIndex,
  peerIndex,
  peerSide,
  shift,
  pageWidth,
  backgroundColor,
  solo,
  children,
}: {
  index: number;
  activeIndex: SharedValue<number>;
  peerIndex: SharedValue<number>;
  peerSide: SharedValue<number>;
  shift: SharedValue<number>;
  pageWidth: SharedValue<number>;
  backgroundColor: string;
  solo: boolean;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    if (solo) {
      return {
        opacity: 1,
        transform: [{ translateX: 0 }],
      };
    }
    const current = activeIndex.get();
    const peer = peerIndex.get();
    const width = pageWidth.get();
    const drag = shift.get();
    const visible = index === current || index === peer;
    const translateX = index === current ? drag : index === peer ? drag + peerSide.get() * width : width * 2;
    return {
      opacity: visible ? 1 : 0,
      transform: [{ translateX }],
    };
  });

  return (
    <Animated.View collapsable={false} style={[styles.page, { backgroundColor }, style]}>
      {children}
    </Animated.View>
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
