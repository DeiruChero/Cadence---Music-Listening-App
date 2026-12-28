import { Box, Column, Image, LazyColumn, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxHeight,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  size,
  width,
} from '@expo/ui/jetpack-compose/modifiers';

import type { CadenceWidgetEnvironment, CadenceWidgetProps } from './cadenceWidgetUi';

// Runs in the isolated widget runtime, so every helper lives inside this function.
export const CadencePlayerLayout = (props: CadenceWidgetProps, environment: CadenceWidgetEnvironment) => {
  'widget';
  const variant = props.variant || 'simple';
  const w = environment?.widgetWidth && environment.widgetWidth > 0 ? environment.widgetWidth : 250;
  const h = environment?.widgetHeight && environment.widgetHeight > 0 ? environment.widgetHeight : variant === 'simple' ? 110 : 180;
  const minSide = Math.min(w, h);
  const radius = minSide <= 72 ? 28 : minSide <= 120 ? 24 : minSide <= 180 ? 22 : 20;
  const text = props.text || '#F4F1EA';
  const muted = props.muted || '#9AA3AD';
  const accent = props.accent || '#E2A14A';
  const chip = props.chip || '#FFFFFF1F';
  const divider = props.divider || '#FFFFFF1A';
  const surface = props.background || '#101418E6';
  const iconDir = props.iconDir || '';
  let labels: Record<string, string> = {};
  try {
    labels = JSON.parse(props.labelsJson || '{}');
  } catch {
    labels = {};
  }
  const tr = (phrase: string) => labels[phrase] || phrase;
  const glyphs: Record<string, string> = {
    play: '▶',
    pause: '❚❚',
    next: '⏭',
    previous: '⏮',
    favorite: '♥',
    favoriteOutline: '♡',
    playlist: '☰',
    rewind: '-10',
    forward: '+10',
    music: '♪',
  };

  const tap = (target: string) =>
    target === 'playlist' ? openURL('cadence://widget-playlist') : { $type: 'clickable', target };

  const icon = (name: string, px: number, color: string, label: string) =>
    iconDir ? (
      <Image
        source={{ uri: `${iconDir}/cadence-icon-v1-${name}.png` }}
        tint={color}
        contentDescription={label}
        modifiers={[size(px, px)]}
      />
    ) : (
      <Text color={color} style={{ fontSize: Math.round(px * 0.7) }} maxLines={1}>
        {glyphs[name] || '•'}
      </Text>
    );

  const control = (target: string, name: string, px: number, label: string, color?: string) => (
    <Box key={target} contentAlignment="center" modifiers={[size(px, px), tap(target)]}>
      {icon(name, Math.round(px * 0.72), color || text, label)}
    </Box>
  );

  const playButton = (px: number) => (
    <Box key="playPause" contentAlignment="center" modifiers={[size(px, px), tap('playPause')]}>
      {icon(props.playing ? 'pause' : 'play', Math.round(px * 0.9), accent, props.playing ? tr('Pause') : tr('Play'))}
    </Box>
  );

  const art = (px: number, r: number) =>
    props.artworkUri ? (
      <Image source={{ uri: props.artworkUri }} contentScale="crop" modifiers={[size(px, px), cornerRadius(r)]} />
    ) : (
      <Box contentAlignment="center" modifiers={[size(px, px), background(chip), cornerRadius(r)]}>
        {icon('music', Math.round(px * 0.45), muted, 'Cadence')}
      </Box>
    );

  const line = (value: string, color: string, fontSize: number, px: number, bold?: boolean, align?: 'center' | 'right') => (
    <Text
      color={color}
      maxLines={1}
      style={{ fontSize, fontWeight: bold ? 'bold' : 'normal', textAlign: align || 'left' }}
      modifiers={[width(Math.max(1, Math.floor(px)))]}>
      {value}
    </Text>
  );

  const gap = (px: number) => <Spacer modifiers={[size(px, px)]} />;

  const queueCount = props.queueCount || 0;
  const queueIndex = props.queueIndex || 0;
  const queueOffset = props.queueOffset || 0;
  const showQueue = w >= 170 && (variant === 'queue' ? h >= 170 : h >= 250);
  const compact = h < 96;

  if (compact) {
    const pad = 8;
    const inner = w - pad * 2;
    const rowH = Math.max(28, h - pad * 2);
    const btn = Math.max(26, Math.min(36, rowH));
    const artPx = Math.min(rowH, 52);
    const controlsW = btn * 3 + 8;
    const showArt = props.showArt && inner - controlsW - artPx >= 70;
    const metaW = inner - controlsW - (showArt ? artPx + 8 : 0) - 6;
    return (
      <Box contentAlignment="center" modifiers={[fillMaxSize(), background(surface), cornerRadius(radius), padding(pad, pad, pad, pad)]}>
        <Row verticalAlignment="center" modifiers={[size(inner, rowH)]}>
          {showArt ? art(artPx, 10) : null}
          {showArt ? gap(8) : null}
          {metaW >= 50 ? (
            <Column modifiers={[width(metaW)]} verticalArrangement="center">
              {line(props.title, text, 13, metaW, true)}
              {line(props.artist, muted, 11, metaW)}
            </Column>
          ) : (
            <Spacer modifiers={[size(Math.max(0, metaW), 1)]} />
          )}
          {gap(6)}
          {control('previous', 'previous', btn, tr('Previous'))}
          {gap(4)}
          {playButton(btn)}
          {gap(4)}
          {control('next', 'next', btn, tr('Next'))}
        </Row>
      </Box>
    );
  }

  const pad = showQueue ? 10 : 12;
  const inner = w - pad * 2;
  const narrow = w < 200 || (!showQueue && h >= 190 && props.showArt);
  const playerH = showQueue ? Math.min(h * 0.42, narrow ? 150 : 100) : h;
  const playerInnerH = playerH - pad * 2;
  const artPx = narrow ? Math.min(inner, Math.max(36, playerInnerH - 96)) : Math.min(playerInnerH, Math.min(88, inner * 0.32));
  const showArt = props.showArt && artPx >= 32;
  const metaW = narrow || !showArt ? inner : inner - artPx - 12;

  const extras: string[] = [];
  if (props.showFavorite) extras.push('favorite');
  if (props.showSeek) extras.push('rewind');
  extras.push('previous', 'playPause', 'next');
  if (props.showSeek) extras.push('forward');
  if (props.showPlaylist) extras.push('playlist');
  let controls = extras;
  if (metaW / controls.length < 26) controls = controls.filter((item) => item !== 'rewind' && item !== 'forward');
  if (metaW / controls.length < 26) controls = controls.filter((item) => item !== 'favorite');
  if (metaW / controls.length < 26) controls = controls.filter((item) => item !== 'playlist');
  const slot = Math.min(40, Math.floor(metaW / controls.length));
  const btn = Math.max(24, slot - 2);
  const playPx = Math.max(28, Math.min(slot + 2, showQueue ? 34 : 40));

  const controlRow = (
    <Row verticalAlignment="center" horizontalArrangement="center" modifiers={[size(metaW, playPx)]}>
      {controls.map((target) => {
        const cell = target === 'playPause' ? playPx : Math.floor((metaW - playPx) / Math.max(1, controls.length - 1));
        const cellW = Math.min(cell, 44);
        if (target === 'playPause') return playButton(playPx);
        const name =
          target === 'favorite' ? (props.favorite ? 'favorite' : 'favoriteOutline') : target;
        const label =
          target === 'favorite'
            ? tr('Favourite')
            : target === 'playlist'
              ? tr('Add to playlist')
              : target === 'previous'
                ? tr('Previous')
                : target === 'next'
                  ? tr('Next')
                  : target === 'rewind'
                    ? tr('Back 10 seconds')
                    : tr('Forward 10 seconds');
        return (
          <Box key={target} contentAlignment="center" modifiers={[size(cellW, playPx), tap(target)]}>
            {icon(name, Math.round(Math.min(btn, playPx) * 0.82), target === 'favorite' && props.favorite ? accent : text, label)}
          </Box>
        );
      })}
    </Row>
  );

  const player = (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxWidth(),
        showQueue ? height(playerH) : fillMaxHeight(),
        background(surface),
        cornerRadius(radius),
        padding(pad, pad, pad, pad),
      ]}>
      {narrow ? (
        <Column horizontalAlignment="center" verticalArrangement="center" modifiers={[size(inner, playerInnerH)]}>
          {showArt ? art(artPx, 14) : null}
          {showArt ? gap(6) : null}
          {line(props.title, text, 14, metaW, true, 'center')}
          {line(props.artist, muted, 12, metaW, false, 'center')}
          {gap(4)}
          {controlRow}
        </Column>
      ) : (
        <Row verticalAlignment="center" modifiers={[size(inner, playerInnerH)]}>
          {showArt ? art(artPx, 14) : null}
          {showArt ? gap(12) : null}
          <Column verticalArrangement="center" modifiers={[size(metaW, playerInnerH)]}>
            {line(props.title, text, 16, metaW, true)}
            {line(props.artist, muted, 13, metaW)}
            {gap(2)}
            {controlRow}
          </Column>
        </Row>
      )}
    </Box>
  );

  if (!showQueue) {
    return player;
  }

  let items: [string, string, string][] = [];
  try {
    items = JSON.parse(props.queueJson || '[]');
  } catch {
    items = [];
  }
  const qPad = 8;
  const qInner = w - qPad * 2;
  const headerH = 26;
  const numW = 34;
  const durW = 42;
  const rowMetaW = Math.max(40, qInner - numW - durW - 8);
  const heading = queueCount > 0 ? `${props.queueName || tr('Current Queue')} (${queueIndex + 1}/${queueCount})` : props.queueName || tr('Current Queue');

  return (
    <Column modifiers={[fillMaxSize()]}>
      {player}
      {gap(8)}
      <Column
        horizontalAlignment="center"
        modifiers={[fillMaxSize(), background(surface), cornerRadius(radius), padding(qPad, qPad, qPad, qPad)]}>
        <Box contentAlignment="center" modifiers={[fillMaxWidth(), height(headerH)]}>
          {line(heading, muted, 13, qInner, true, 'center')}
        </Box>
        {items.length === 0 ? (
          <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
            {line(tr('Queue is empty'), muted, 13, qInner, false, 'center')}
          </Box>
        ) : (
          <LazyColumn modifiers={[fillMaxSize()]}>
            {queueOffset > 0 ? (
              <Box key="earlier" contentAlignment="center" modifiers={[fillMaxWidth(), height(40), tap('queuePage:-1')]}>
                {line(tr('Show earlier songs'), accent, 13, qInner, true, 'center')}
              </Box>
            ) : null}
            {items.map((item, offset) => {
              const index = queueOffset + offset;
              const current = index === queueIndex;
              return (
                <Column key={String(index)} modifiers={[fillMaxWidth(), tap(`queue:${index}`)]}>
                  <Row
                    verticalAlignment="center"
                    modifiers={
                      current
                        ? [fillMaxWidth(), height(44), background(chip), cornerRadius(12)]
                        : [fillMaxWidth(), height(44)]
                    }>
                    {current ? (
                      <Box contentAlignment="center" modifiers={[size(numW, 44)]}>
                        {icon(props.playing ? 'music' : 'play', 18, accent, tr('Now playing'))}
                      </Box>
                    ) : (
                      line(String(index + 1), muted, 12, numW, false, 'center')
                    )}
                    <Column verticalArrangement="center" modifiers={[width(rowMetaW)]}>
                      {line(item[0], current ? accent : text, 14, rowMetaW, current)}
                      {line(item[1], muted, 12, rowMetaW)}
                    </Column>
                    <Text
                      color={muted}
                      maxLines={1}
                      style={{ fontSize: 12, textAlign: 'right' }}
                      modifiers={[width(durW + 8), padding(4, 0, 4, 0)]}>
                      {item[2]}
                    </Text>
                  </Row>
                  <Spacer modifiers={[fillMaxWidth(), height(1), background(divider)]} />
                </Column>
              );
            })}
            {queueOffset + items.length < queueCount ? (
              <Box key="later" contentAlignment="center" modifiers={[fillMaxWidth(), height(40), tap('queuePage:1')]}>
                {line(tr('Show more songs'), accent, 13, qInner, true, 'center')}
              </Box>
            ) : null}
          </LazyColumn>
        )}
      </Column>
    </Column>
  );
};
