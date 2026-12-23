import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, View, type ViewProps } from 'react-native';

// Lifts bottom inputs above the keyboard, with or without a navigation header.
export function KeyboardArea({ style, ...props }: ViewProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      ref.current?.measureInWindow((_x, y, _width, height) => {
        setOverlap(Math.max(0, y + height - event.endCoordinates.screenY));
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return <View ref={ref} collapsable={false} {...props} style={[{ flex: 1 }, style, { paddingBottom: overlap }]} />;
}
