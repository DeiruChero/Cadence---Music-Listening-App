import { Button, Column, Image, Row, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, paddingAll, size } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

type CadenceWidgetProps = {
  title: string;
  artist: string;
  playing: boolean;
  favorite: boolean;
  artworkUri: string;
  background: string;
  text: string;
  muted: string;
  showArt: boolean;
  showPlaylist: boolean;
  showFavorite: boolean;
  showSeek: boolean;
  queueText: string;
};

const CadenceQueueWidget = (props: CadenceWidgetProps) => {
  'widget';
  return (
    <Column modifiers={[fillMaxSize(), background(props.background), paddingAll(12)]}>
      <Row>
        {props.showArt && props.artworkUri ? (
          <Image source={{ uri: props.artworkUri }} contentScale="crop" modifiers={[size(56, 56)]} />
        ) : null}
        <Column modifiers={[paddingAll(8)]}>
          <Text color={props.text}>{props.title}</Text>
          <Text color={props.muted}>{props.artist}</Text>
        </Column>
      </Row>
      <Text color={props.muted}>{props.queueText}</Text>
      <Row>
        <Button {...{ target: 'previous' }}>
          <Text>Prev</Text>
        </Button>
        <Button {...{ target: 'playPause' }}>
          <Text>{props.playing ? 'Pause' : 'Play'}</Text>
        </Button>
        <Button {...{ target: 'next' }}>
          <Text>Next</Text>
        </Button>
      </Row>
      <Row>
        {props.showSeek ? (
          <Button {...{ target: 'rewind' }}>
            <Text>-10</Text>
          </Button>
        ) : null}
        {props.showSeek ? (
          <Button {...{ target: 'forward' }}>
            <Text>+10</Text>
          </Button>
        ) : null}
        {props.showPlaylist ? (
          <Button {...{ target: 'playlist' }}>
            <Text>Playlist</Text>
          </Button>
        ) : null}
        {props.showFavorite ? (
          <Button {...{ target: 'favorite' }}>
            <Text>{props.favorite ? 'Liked' : 'Like'}</Text>
          </Button>
        ) : null}
      </Row>
    </Column>
  );
};

export default createWidget('CadenceQueue', CadenceQueueWidget, {
  title: 'Cadence',
  artist: 'Nothing playing',
  playing: false,
  favorite: false,
  artworkUri: '',
  background: '#101418',
  text: '#F4F1EA',
  muted: '#9AA3AD',
  showArt: true,
  showPlaylist: true,
  showFavorite: true,
  showSeek: false,
  queueText: 'Queue is empty',
});
