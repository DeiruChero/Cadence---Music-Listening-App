import { createWidget } from 'expo-widgets';

import { CadencePlayerLayout } from './cadencePlayerLayout';
import { defaultCadenceWidgetProps } from './cadenceWidgetUi';

export default createWidget('CadenceSimple', CadencePlayerLayout, defaultCadenceWidgetProps('simple'));
