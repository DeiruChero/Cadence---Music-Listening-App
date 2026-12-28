import { createWidget } from 'expo-widgets';

import { CadencePlayerLayout } from './cadencePlayerLayout';
import { defaultCadenceWidgetProps } from './cadenceWidgetUi';

export default createWidget('CadenceQueue', CadencePlayerLayout, defaultCadenceWidgetProps('queue'));
