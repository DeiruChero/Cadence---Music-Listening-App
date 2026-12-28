import { Box, Button, Column, Image, Row, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
  paddingAll,
  size,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { CadenceWidgetEnvironment, CadenceWidgetProps } from './cadenceWidgetUi';

export type { CadenceWidgetProps };

const CadenceSimpleWidget = (props: CadenceWidgetProps, environment: CadenceWidgetEnvironment) => {
  'widget';
  const fallbackWidth = 250;
  const fallbackHeight = 110;
  const forceQueue = false;
  const width = environment?.widgetWidth && environment.widgetWidth > 0 ? environment.widgetWidth : fallbackWidth;
  const height = environment?.widgetHeight && environment.widgetHeight > 0 ? environment.widgetHeight : fallbackHeight;
  const minSide = Math.min(width, height);
  const radius = minSide <= 72 ? 28 : minSide <= 120 ? 24 : minSide <= 180 ? 20 : 16;
  const compact = height < 140 || width < 170;
  const showArt = props.showArt && Boolean(props.artworkUri) && width >= 140;
  const showSeek = props.showSeek && width >= 240 && !compact;
  const showFavorite = props.showFavorite && width >= 220 && !compact;
  const showPlaylist = props.showPlaylist && width >= 230 && !compact;
  const showQueue = (forceQueue || height >= 200) && Boolean(props.queueText);
  const artSize = compact ? 36 : height >= 230 ? 72 : 56;
  const glass =
    props.background.startsWith('#') && props.background.length === 7
      ? `#B3${props.background.slice(1)}`
      : props.background;
  const queueLines = props.queueText.split('\n').filter(Boolean).slice(0, height >= 320 ? 6 : 4);

  return (
    <Box modifiers={[fillMaxSize(), cornerRadius(radius)]}>
      {showArt ? <Image source={{ uri: props.artworkUri }} contentScale="crop" modifiers={[fillMaxSize()]} /> : null}
      <Column modifiers={[fillMaxSize(), background(glass), paddingAll(compact ? 8 : 12), cornerRadius(radius)]}>
        {compact ? (
          <Row>
            {showArt ? (
              <Image
                source={{ uri: props.artworkUri }}
                contentScale="crop"
                modifiers={[size(artSize, artSize), cornerRadius(12)]}
              />
            ) : null}
            {width >= 260 ? <Text color={props.text}>{props.title}</Text> : null}
            <Button {...{ target: 'previous' }}>
              <Text color={props.text}>⏮</Text>
            </Button>
            <Button {...{ target: 'playPause' }}>
              <Text color={props.text}>{props.playing ? '❚❚' : '▶'}</Text>
            </Button>
            <Button {...{ target: 'next' }}>
              <Text color={props.text}>⏭</Text>
            </Button>
          </Row>
        ) : (
          <Column>
            <Row>
              {showArt ? (
                <Image
                  source={{ uri: props.artworkUri }}
                  contentScale="crop"
                  modifiers={[size(artSize, artSize), cornerRadius(Math.max(12, radius - 6))]}
                />
              ) : null}
              <Column modifiers={[paddingAll(8)]}>
                <Text color={props.text}>{props.title}</Text>
                <Text color={props.muted}>{props.artist}</Text>
              </Column>
            </Row>
            <Row>
              {showFavorite ? (
                <Button {...{ target: 'favorite' }}>
                  <Text color={props.text}>{props.favorite ? '♥' : '♡'}</Text>
                </Button>
              ) : null}
              {showSeek ? (
                <Button {...{ target: 'rewind' }}>
                  <Text color={props.text}>-10</Text>
                </Button>
              ) : null}
              <Button {...{ target: 'previous' }}>
                <Text color={props.text}>⏮</Text>
              </Button>
              <Button {...{ target: 'playPause' }}>
                <Text color={props.text}>{props.playing ? '❚❚' : '▶'}</Text>
              </Button>
              <Button {...{ target: 'next' }}>
                <Text color={props.text}>⏭</Text>
              </Button>
              {showSeek ? (
                <Button {...{ target: 'forward' }}>
                  <Text color={props.text}>+10</Text>
                </Button>
              ) : null}
              {showPlaylist ? (
                <Button {...{ target: 'playlist' }} modifiers={[openURL('cadence://widget-playlist')]}>
                  <Text color={props.text}>☰</Text>
                </Button>
              ) : null}
            </Row>
            {showQueue
              ? queueLines.map((line) => (
                  <Text key={line} color={props.muted}>
                    {line}
                  </Text>
                ))
              : null}
          </Column>
        )}
      </Column>
    </Box>
  );
};

export default createWidget('CadenceSimple', CadenceSimpleWidget, {
  title: 'Cadence',
  artist: 'Nothing playing',
  playing: false,
  favorite: false,
  artworkUri: '',
  background: '#B3101418',
  text: '#F4F1EA',
  muted: '#9AA3AD',
  showArt: true,
  showPlaylist: false,
  showFavorite: false,
  showSeek: false,
  queueText: '',
});
