import Svg, { Path } from 'react-native-svg';

const paths = {
  heart: 'M12 20.5C5.5 15.8 3 12.6 3 9a4.8 4.8 0 0 1 9-2.3A4.8 4.8 0 0 1 21 9c0 3.6-2.5 6.8-9 11.5Z',
  cross: 'M5.5 5.5l13 13M18.5 5.5l-13 13',
  cards: 'M4 7.5h11v13H4zM8 7.5v-4h12v13h-5',
  chat: 'M4 4.5h16v12h-9l-5 4v-4H4z',
  person: 'M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20.5c.6-4 3.6-6 8-6s7.4 2 8 6',
  back: 'M15 4.5 7.5 12l7.5 7.5',
  next: 'M9 4.5 16.5 12 9 19.5',
  tick: 'M4.5 12.5l5 5 10-11',
};
type IconProps = { name: keyof typeof paths; size?: number; color: string; filled?: boolean };

// Decorative: the button around it says what it does.
export function Icon({ name, size = 24, color, filled = false }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={paths[name]} stroke={color} strokeWidth={2.2} fill={filled ? color : 'none'} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
