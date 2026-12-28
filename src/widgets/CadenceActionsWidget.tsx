import { Button, Column, Row, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
  paddingAll,
  size,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { CadenceActionsProps, CadenceWidgetEnvironment } from './cadenceWidgetUi';

const CadenceActionsWidget = (props: CadenceActionsProps, environment: CadenceWidgetEnvironment) => {
  'widget';
  const width = environment?.widgetWidth && environment.widgetWidth > 0 ? environment.widgetWidth : 56;
  const height = environment?.widgetHeight && environment.widgetHeight > 0 ? environment.widgetHeight : 56;
  const minSide = Math.min(width, height);
  const radius = minSide <= 72 ? 28 : minSide <= 120 ? 24 : minSide <= 180 ? 20 : 16;
  const columns = Math.max(1, Math.floor(width / 58));
  const rows = Math.max(1, Math.floor(height / 58));
  const circle = Math.max(40, Math.min(56, Math.floor(Math.min(width, height) - 12)));
  const glass =
    props.background.startsWith('#') && props.background.length === 7
      ? `#B3${props.background.slice(1)}`
      : props.background;
  const buttons = [
    { target: 'search', label: '⌕' },
    { target: 'shuffle', label: '⇄' },
    { target: 'resume', label: '▶' },
    { target: 'playPause', label: props.playing ? '❚❚' : '▶' },
    { target: 'next', label: '⏭' },
    { target: 'previous', label: '⏮' },
    { target: 'favorite', label: props.favorite ? '♥' : '♡' },
  ];
  const count = Math.max(1, Math.min(buttons.length, columns * rows));
  const visible = buttons.slice(0, count);
  const lines: { target: string; label: string }[][] = [];
  for (let index = 0; index < visible.length; index += columns) {
    lines.push(visible.slice(index, index + columns));
  }

  return (
    <Column modifiers={[fillMaxSize(), background(glass), paddingAll(6), cornerRadius(radius)]}>
      {lines.map((line) => (
        <Row key={line.map((item) => item.target).join('-')}>
          {line.map((item) => (
            <Button
              key={item.target}
              {...{ target: item.target }}
              modifiers={
                item.target === 'search'
                  ? [size(circle, circle), cornerRadius(circle / 2), openURL('cadence://search')]
                  : [size(circle, circle), cornerRadius(circle / 2)]
              }>
              <Text color={props.text}>{item.label}</Text>
            </Button>
          ))}
        </Row>
      ))}
    </Column>
  );
};

export default createWidget('CadenceActions', CadenceActionsWidget, {
  playing: false,
  favorite: false,
  background: '#B3101418',
  text: '#F4F1EA',
});
