// Morsel's look: evergreen and lemon on a cool green-tinted neutral, with a matching dark palette.
import { useColorScheme } from 'react-native';

const light = {
  bg: '#F3F6F4', surface: '#FFFFFF', surface2: '#EAF0ED', ink: '#12261F', muted: '#5E7069', line: '#DCE4E0',
  brand: '#1E5A47', brandInk: '#FFFFFF', brandSoft: '#D6E8E0', accent: '#F2B632', accentInk: '#2B2104',
  danger: '#C94141', ok: '#2F8F5B',
  protein: '#3E7CB1', carbs: '#D99A1E', fat: '#C8553D', fiber: '#4C9F70',
};
const dark: typeof light = {
  bg: '#0E1714', surface: '#16221E', surface2: '#1C2B26', ink: '#E8F0EC', muted: '#93A69F', line: '#26362F',
  brand: '#5CC29C', brandInk: '#08201A', brandSoft: '#1F3B32', accent: '#F5C451', accentInk: '#2B2104',
  danger: '#F07171', ok: '#5CC29C',
  protein: '#6FA8DC', carbs: '#F0B544', fat: '#E8826B', fiber: '#77C493',
};
export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const font = {
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  body: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
};

export const macroColor = (c: Colors, key: 'p' | 'c' | 'f' | 'fib') =>
  ({ p: c.protein, c: c.carbs, f: c.fat, fib: c.fiber })[key];
