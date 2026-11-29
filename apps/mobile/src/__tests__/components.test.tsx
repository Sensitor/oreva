import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { colors, motion } from '@oreva/tokens';
import { fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import * as fs from 'fs';
import * as path from 'path';
import { Animated, StyleSheet } from 'react-native';
import { useReduceMotion } from '@/theme/useReduceMotion';
import { weekOf } from '@/lib/week';
import {
  AppText,
  Button,
  Chip,
  IconButton,
  NearIcon,
  orevaIcons,
  PressableScale,
  SampleBadge,
} from '@/ui';
import { renderWithProviders } from '@/test-utils';

jest.mock('@/theme/useReduceMotion', () => ({ useReduceMotion: jest.fn(() => false) }));

afterEach(() => {
  jest.clearAllMocks();
  jest.mocked(useReduceMotion).mockReturnValue(false);
});

describe('Button', () => {
  it('fires a light haptic on the primary action only', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <>
        <Button label="Book" onPress={onPress} />
        <Button label="Later" variant="secondary" onPress={onPress} />
      </>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Book' }));
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
    await fireEvent.press(screen.getByRole('button', { name: 'Later' }));
    expect(onPress).toHaveBeenCalledTimes(2);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('announces and blocks a disabled button', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<Button label="Book" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Book' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('uses plum with a cream label for the primary action, ink on lavender', async () => {
    await renderWithProviders(
      <>
        <Button label="Primary" testID="primary" />
        <Button label="Accent" variant="accent" testID="accent" />
      </>,
    );
    const background = (testID: string) =>
      StyleSheet.flatten(screen.getByTestId(testID).props.style).backgroundColor as string;
    expect(background('primary')).toBe(colors.actionPrimary);
    expect(background('accent')).toBe(colors.accent);
    expect(StyleSheet.flatten(screen.getByText('Accent').props.style).color).toBe(
      colors.textOnAccent,
    );
    expect(StyleSheet.flatten(screen.getByText('Primary').props.style).color).toBe(
      colors.textOnAction,
    );
  });
});

describe('Chip', () => {
  it('announces selection and gives a selection haptic', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <>
        <Chip label="Reformer" selected onPress={onPress} />
        <Chip label="Mat" onPress={onPress} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Reformer' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Mat' })).not.toBeSelected();
    await fireEvent.press(screen.getByRole('button', { name: 'Mat' }));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('PressableScale', () => {
  it('scales softly on press', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    await renderWithProviders(
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Card"
        onPress={() => undefined}
      >
        <AppText>{'Card'}</AppText>
      </PressableScale>,
    );
    await fireEvent(screen.getByRole('button', { name: 'Card' }), 'pressIn');
    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: motion.pressScale, duration: motion.duration.fast }),
    );
    timing.mockRestore();
  });

  it('does not move when Reduce Motion is on', async () => {
    jest.mocked(useReduceMotion).mockReturnValue(true);
    const timing = jest.spyOn(Animated, 'timing');
    await renderWithProviders(
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Card"
        onPress={() => undefined}
      >
        <AppText>{'Card'}</AppText>
      </PressableScale>,
    );
    await fireEvent(screen.getByRole('button', { name: 'Card' }), 'pressIn');
    expect(timing).not.toHaveBeenCalled();
    timing.mockRestore();
  });
});

describe('IconButton', () => {
  it('accepts ORÉVA icons and requires a spoken label', async () => {
    await renderWithProviders(
      <IconButton
        icon={NearIcon}
        accessibilityLabel="Near me"
        floating
        onPress={() => undefined}
      />,
    );
    expect(screen.getByRole('button', { name: 'Near me' })).toBeTruthy();
    expect(screen.getByTestId('icon-near', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('SampleBadge', () => {
  it('reads as a small uppercase tag', async () => {
    await renderWithProviders(<SampleBadge />);
    const text = screen.getByText('Sample data', { includeHiddenElements: true });
    expect(StyleSheet.flatten(text.props.style).textTransform).toBe('uppercase');
    expect(StyleSheet.flatten(text.props.style).color).toBe(colors.textOnPastelSecondary);
  });
});

describe('Editorial direction rules', () => {
  it('keeps gradients out of the app (editorial direction: flat colour only)', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__') walk(full);
        } else if (/\.tsx?$/.test(entry.name)) {
          files.push(full);
        }
      }
    };
    walk(path.join(__dirname, '..'));
    const offenders = files.filter((file) =>
      /expo-linear-gradient|LinearGradient|RadialGradient/.test(fs.readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});

describe('The week', () => {
  it('counts the week from Monday, in the phone time zone, from finished sessions only', () => {
    // Wednesday 25 November 2026, 10:00 local time.
    const now = new Date(2026, 10, 25, 10, 0).getTime();
    const at = (d: number, h: number) => new Date(2026, 10, d, h, 0).toISOString();
    const result = weekOf(
      [
        { completedAt: at(22, 9) }, // Sunday: last week
        { completedAt: at(23, 8) }, // Monday
        { completedAt: at(25, 7) }, // Wednesday
        { completedAt: at(25, 9) }, // Wednesday again
      ],
      now,
    );
    expect(result.week).toBe(3);
    expect(result.total).toBe(4);
    expect(result.days).toEqual([true, false, true, false, false, false, false]);
  });
});

describe('ORÉVA icons', () => {
  it('has twelve decorative icons', async () => {
    const names = Object.keys(orevaIcons);
    expect(names).toHaveLength(12);
    await renderWithProviders(
      <>
        {Object.entries(orevaIcons).map(([name, Icon]) => (
          <Icon key={name} />
        ))}
      </>,
    );
    for (const name of names) {
      expect(screen.queryByTestId(`icon-${name}`)).toBeNull();
      expect(screen.getByTestId(`icon-${name}`, { includeHiddenElements: true })).toBeTruthy();
    }
  });
});
