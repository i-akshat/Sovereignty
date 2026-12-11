import React from 'react';
import { View } from '@react-three/drei';
import SanctuaryScene from './SanctuaryScene';

type SanctuaryViewProps = React.ComponentProps<typeof SanctuaryScene> & {
  viewClassName: string;
};

export const SanctuaryView: React.FC<SanctuaryViewProps> = ({ viewClassName, ...sceneProps }) => (
  <View className={`spatial-view ${viewClassName}`}>
    <SanctuaryScene {...sceneProps} />
  </View>
);

export default SanctuaryView;
