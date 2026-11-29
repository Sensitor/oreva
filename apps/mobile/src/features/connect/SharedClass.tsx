import { resolveLocalizedText } from '@oreva/core';
import { colors, radii, spacing } from '@oreva/tokens';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClassDetail } from '@/data/hooks';
import { useLocaleSettings } from '@/i18n/I18nProvider';
import { classWhen } from '@/lib/format';
import { AppText } from '@/ui';
import { SpringPressable } from '@/ui/editorial';

/**
 * A class shared in a Circle, like a line of the timetable: its time in
 * serif, what and where. One button that opens the class.
 */
export function SharedClass({
  classId,
  testID = 'shared-class',
}: {
  classId: string;
  testID?: string;
}) {
  const { t } = useTranslation();
  const { locale, formatLocale } = useLocaleSettings();
  const { data } = useClassDetail(classId);
  if (!data) {
    return null;
  }
  const title =
    resolveLocalizedText(data.session.title, locale, data.session.sourceLanguage)?.text ?? '';
  const when = classWhen(data.session, data.city, formatLocale);
  return (
    <SpringPressable
      accessibilityRole="button"
      accessibilityLabel={[
        t('connect.sharedClass'),
        title,
        `${when.date} ${when.time}`,
        data.organization.name,
      ].join(', ')}
      onPress={() => router.push(`/classes/${classId}`)}
      pressedScale={0.98}
      style={styles.shared}
      testID={testID}
    >
      <View style={styles.time}>
        <AppText variant="caption" weight="semibold" color="textLink" numberOfLines={1}>
          {when.date}
        </AppText>
        <AppText variant="title2" color="textBrand">
          {when.time}
        </AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="caption" color="textSecondary">
          {t('connect.sharedClass')}
        </AppText>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="footnote" color="textSecondary">
          {data.organization.name}
        </AppText>
      </View>
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  shared: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xxs,
    padding: spacing.sm,
    borderRadius: radii.lg + 6,
    backgroundColor: colors.background,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  time: {
    minWidth: 60,
  },
  flex: {
    flex: 1,
  },
});
