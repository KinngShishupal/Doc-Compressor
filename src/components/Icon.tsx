import React from 'react';
import Svg, { Path } from 'react-native-svg';

export type IconName =
  | 'download'
  | 'share'
  | 'open'
  | 'refresh'
  | 'chevronDown'
  | 'chevronUp'
  | 'help';

// 24×24 stroke icons (rounded line style).
const PATHS: Record<IconName, string[]> = {
  download: ['M12 4v11', 'M7 10.5l5 5 5-5', 'M5 19.5h14'],
  share: [
    'M12 15V4',
    'M7.5 8.5L12 4l4.5 4.5',
    'M8 11H6.5A1.5 1.5 0 0 0 5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5H16',
  ],
  open: [
    'M14 4h6v6',
    'M20 4l-9 9',
    'M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10',
  ],
  refresh: [
    'M19.5 12a7.5 7.5 0 1 1-2.2-5.3',
    'M19.5 4.5v4h-4',
  ],
  chevronDown: ['M6 9l6 6 6-6'],
  chevronUp: ['M6 15l6-6 6 6'],
  help: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    'M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.6',
    'M12 16.8v.01',
  ],
};

type Props = {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 20, color, strokeWidth = 2 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {PATHS[name].map(d => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
