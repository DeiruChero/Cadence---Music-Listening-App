import { Box, Column, Image, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
  padding,
  size,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { CadenceActionsProps, CadenceWidgetEnvironment } from './cadenceWidgetUi';

const CadenceActionsWidget = (props: CadenceActionsProps, environment: CadenceWidgetEnvironment) => {
  'widget';
  const w = environment?.widgetWidth && environment.widgetWidth > 0 ? environment.widgetWidth : 56;
  const h = environment?.widgetHeight && environment.widgetHeight > 0 ? environment.widgetHeight : 56;
  const minSide = Math.min(w, h);
  const radius = minSide <= 72 ? 28 : minSide <= 120 ? 24 : minSide <= 180 ? 22 : 20;
  const text = props.text || '#F4F1EA';
  const muted = props.muted || '#9AA3AD';
  const accent = props.accent || '#E2A14A';
  const onAccent = props.onAccent || '#1B1F24';
  const chip = props.chip || '#FFFFFF1F';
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
    search: '⌕',
    shuffle: '⇄',
    resume: '▶',
    play: '▶',
    pause: '❚❚',
    next: '⏭',
    previous: '⏮',
    favorite: '♥',
    favoriteOutline: '♡',
  };

  const tap = (target: string) =>
    target === 'search' ? openURL('cadence://search') : { $type: 'clickable', target };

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

  const actions = [
    { target: 'shuffle', name: 'shuffle', label: tr('Shuffle all') },
    { target: 'resume', name: 'resume', label: tr('Resume playback') },
    { target: 'playPause', name: props.playing ? 'pause' : 'play', label: props.playing ? tr('Pause') : tr('Play') },
    { target: 'next', name: 'next', label: tr('Next') },
    { target: 'previous', name: 'previous', label: tr('Previous') },
    { target: 'favorite', name: props.favorite ? 'favorite' : 'favoriteOutline', label: tr('Favourite') },
  ];

  const circle = (target: string, name: string, label: string, px: number, primary: boolean) => (
    <Box
      key={target}
      contentAlignment="center"
      modifiers={[size(px, px), background(primary ? accent : chip), cornerRadius(px / 2), tap(target)]}>
      {icon(name, Math.round(px * 0.52), primary ? onAccent : text, label)}
    </Box>
  );

  const pad = minSide < 80 ? 6 : 10;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;
  const root = [fillMaxSize(), background(surface), cornerRadius(radius), padding(pad, pad, pad, pad)];

  if (w < 140 && h < 140) {
    const px = Math.max(28, Math.min(innerW, innerH));
    return (
      <Box contentAlignment="center" modifiers={root}>
        {circle('search', 'search', tr('Search'), px, true)}
      </Box>
    );
  }

  const wide = w >= 140;
  const barH = Math.max(36, Math.min(48, innerH));
  const barColor = text === '#1B1F24' ? '#1B1F241A' : '#FFFFFF29';
  const searchBar = (
    <Row
      verticalAlignment="center"
      modifiers={[size(innerW, barH), background(barColor), cornerRadius(barH / 2), padding(12, 0, 12, 0), tap('search')]}>
      {icon('search', 20, accent, tr('Search'))}
      <Spacer modifiers={[size(8, 1)]} />
      <Text
        color={muted}
        maxLines={1}
        style={{ fontSize: 14 }}
        modifiers={[width(Math.max(20, innerW - 24 - 28))]}>
        {tr('Search songs')}
      </Text>
    </Row>
  );

  if (wide && innerH < barH + 48) {
    const px = Math.min(innerH, 40);
    const extra = Math.max(0, Math.min(3, Math.floor((innerW - 140) / (px + 6))));
    const barW = innerW - extra * (px + 6);
    return (
      <Box contentAlignment="center" modifiers={root}>
        <Row verticalAlignment="center" modifiers={[size(innerW, innerH)]}>
          <Row
            verticalAlignment="center"
            modifiers={[size(barW, barH), background(barColor), cornerRadius(barH / 2), padding(12, 0, 12, 0), tap('search')]}>
            {icon('search', 20, accent, tr('Search'))}
            <Spacer modifiers={[size(8, 1)]} />
            <Text color={muted} maxLines={1} style={{ fontSize: 14 }} modifiers={[width(Math.max(20, barW - 52))]}>
              {tr('Search songs')}
            </Text>
          </Row>
          {actions.slice(0, extra).map((item) => (
            <Box key={item.target} contentAlignment="centerEnd" modifiers={[size(px + 6, px)]}>
              {circle(item.target, item.name, item.label, px, false)}
            </Box>
          ))}
        </Row>
      </Box>
    );
  }

  const px = Math.max(32, Math.min(48, Math.floor(innerW / 3) - 8, innerW));
  const columns = Math.max(1, Math.min(6, Math.floor((innerW + 8) / (px + 8))));
  const availableH = wide ? innerH - barH - 10 : innerH;
  const rows = Math.max(1, Math.min(7, Math.floor((availableH + 8) / (px + 8))));
  const list = wide ? actions : [{ target: 'search', name: 'search', label: tr('Search') }].concat(actions);
  const visible = list.slice(0, columns * rows);
  const lines: (typeof visible)[] = [];
  for (let index = 0; index < visible.length; index += columns) {
    lines.push(visible.slice(index, index + columns));
  }
  const cellW = Math.floor(innerW / columns);

  return (
    <Column horizontalAlignment="center" verticalArrangement="center" modifiers={root}>
      {wide ? searchBar : null}
      {wide ? <Spacer modifiers={[size(1, 10)]} /> : null}
      <Column horizontalAlignment="center">
        {lines.map((row, rowIndex) => (
          <Row key={String(rowIndex)} verticalAlignment="center" horizontalArrangement="center" modifiers={[size(innerW, px + 8)]}>
            {row.map((item) => (
              <Box key={item.target} contentAlignment="center" modifiers={[size(cellW, px + 8)]}>
                {circle(item.target, item.name, item.label, px, item.target === 'search')}
              </Box>
            ))}
          </Row>
        ))}
      </Column>
    </Column>
  );
};

export default createWidget('CadenceActions', CadenceActionsWidget, {
  playing: false,
  favorite: false,
  background: '#101418E6',
  text: '#F4F1EA',
  muted: '#9AA3AD',
  accent: '#E2A14A',
  onAccent: '#1B1F24',
  chip: '#FFFFFF1F',
  iconDir: '',
});
