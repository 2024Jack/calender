import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme';

export function FavoriteIcon({ filled = false }: { filled?: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-4.2L6 21Z"
        stroke={filled ? colors.favorite : colors.ink}
        fill={filled ? colors.favorite : 'none'}
        strokeWidth={1.65}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
