import { DEMO_SELF_ID, resolveLocalizedText, type Circle } from '@oreva/core';
import { colors, elevation, radii, spacing } from '@oreva/tokens';
import { router } from 'expo-router';
import { ChevronRight, KeyRound, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDirectory } from '@/data/hooks';
import { useLocaleSettings } from '@/i18n/I18nProvider';
import { usePrototypeStore } from '@/prototype/PrototypeStore';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText, Button, EmptyState, SampleBadge, Sheet, TAB_BAR_CLEARANCE } from '@/ui';
import { Enter, Monogram, ProgressThread, SpringPressable } from '@/ui/editorial';
import { Medallion } from './Medallion';
import { SharedClass } from './SharedClass';
import { useCircleList } from './useCircleView';

/**
 * Connect (pillar 3, P-13), editorial direction. It opens on lilac: your
 * Circles' medallions laid like seals, the serif title and the two ways in.
 * On the cream sheet, the Circle that matters now (the one with a
 * challenge) as a large card with everyone's thread and the last class
 * shared; then your other Circles, and who you follow as monograms.
 */
export function ConnectScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { locale } = useLocaleSettings();
  const { fontFamily } = useTheme();
  const { state, update } = usePrototypeStore();
  const { circles } = useCircleList();
  const directory = useDirectory();
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const followedOrgs = (directory.data?.organizations ?? []).filter((o) =>
    state.followedOrganizations.includes(o.id),
  );
  const followedInstructors = (directory.data?.instructors ?? []).filter((i) =>
    state.followedInstructors.includes(i.id),
  );
  const cityName = (cityId: string) => directory.data?.cities.find((c) => c.id === cityId)?.name;

  const createCircle = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    const id = `local-${Date.now().toString(36)}`;
    update((s) => ({
      ...s,
      createdCircles: [
        { id, name: trimmed.slice(0, 60), createdAt: new Date().toISOString() },
        ...s.createdCircles,
      ],
    }));
    setName('');
    setCreateOpen(false);
    router.push(`/circles/${id}`);
  };

  // The Circle that matters now: the one with a challenge, else the first.
  const featured = circles.find((circle) => circle.challenge) ?? circles[0];
  const others = circles.filter((circle) => circle.id !== featured?.id);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: TAB_BAR_CLEARANCE + insets.bottom }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.panel, { paddingTop: insets.top + spacing.md }]}>
        {circles.length > 0 ? (
          <Enter index={0} style={styles.seals}>
            {circles.slice(0, 3).map((circle, index) => (
              <View key={circle.id} style={index > 0 && styles.sealOverlap}>
                <Medallion
                  name={circle.name}
                  members={circle.members.map((member) =>
                    member.id === DEMO_SELF_ID ? t('connect.you') : member.displayName,
                  )}
                  size={index === 0 ? 76 : 58}
                  // A shade deeper than the panel, so the seal reads on lilac.
                  tint="mist"
                />
              </View>
            ))}
          </Enter>
        ) : null}
        <Enter index={1} style={styles.header}>
          <AppText
            variant="display"
            color="textBrand"
            accessibilityRole="header"
            style={styles.title}
          >
            {t('pillars.connect.title')}
          </AppText>
          <AppText variant="body" color="textOnPastelSecondary">
            {t('pillars.connect.description')}
          </AppText>
        </Enter>
        <Enter index={2} style={styles.actions}>
          <Button
            label={t('connect.create')}
            shape="pill"
            onPress={() => setCreateOpen(true)}
            testID="create-circle"
          />
          <Button
            label={t('connect.join')}
            variant="secondary"
            shape="pill"
            onPress={() => setJoinOpen(true)}
            testID="join-circle"
          />
        </Enter>
      </View>

      <View style={styles.sheet}>
        {featured ? (
          <Enter index={3}>
            <FeaturedCircle circle={featured} />
          </Enter>
        ) : (
          <EmptyState title={t('connect.emptyCircles')} />
        )}

        {others.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="title2" color="textBrand" accessibilityRole="header">
              {t('connect.otherCircles')}
            </AppText>
            <View>
              {others.map((circle) => (
                <CircleRow key={circle.id} circle={circle} />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <AppText variant="title2" color="textBrand" accessibilityRole="header">
            {t('connect.following')}
          </AppText>
          {followedOrgs.length + followedInstructors.length === 0 ? (
            <AppText variant="body" color="textSecondary">
              {t('connect.followingEmpty')}
            </AppText>
          ) : (
            // Monograms until photographs used with permission exist (P-15, C-8).
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.portraits}
            >
              {followedInstructors.map((instructor) => (
                <SpringPressable
                  key={instructor.id}
                  accessibilityRole="button"
                  accessibilityLabel={instructor.displayName}
                  onPress={() => router.push(`/instructors/${instructor.id}`)}
                  pressedScale={0.96}
                  style={styles.portrait}
                >
                  <Monogram name={instructor.displayName} size={80} />
                  <AppText variant="callout" weight="semibold" align="center" numberOfLines={2}>
                    {instructor.displayName}
                  </AppText>
                </SpringPressable>
              ))}
              {followedOrgs.map((organization) => {
                const city = resolveLocalizedText(cityName(organization.cityId), locale)?.text;
                return (
                  <SpringPressable
                    key={organization.id}
                    accessibilityRole="button"
                    accessibilityLabel={[organization.name, city].filter(Boolean).join(', ')}
                    onPress={() => router.push(`/organizations/${organization.id}`)}
                    pressedScale={0.96}
                    style={styles.portrait}
                  >
                    <Monogram name={organization.name} size={80} tone={organization.tone} />
                    <AppText variant="callout" weight="semibold" align="center" numberOfLines={2}>
                      {organization.name}
                    </AppText>
                    {city ? (
                      <AppText variant="caption" color="textSecondary" align="center">
                        {city}
                      </AppText>
                    ) : null}
                  </SpringPressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        <View style={styles.note}>
          <ShieldCheck size={16} color={colors.textSecondary} strokeWidth={1.75} />
          <AppText variant="footnote" color="textSecondary" style={styles.flex}>
            {t('connect.privateNote')}
          </AppText>
        </View>
      </View>

      <Sheet visible={createOpen} title={t('connect.create')} onClose={() => setCreateOpen(false)}>
        <AppText variant="callout">{t('connect.nameLabel')}</AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t('connect.namePlaceholder')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('connect.nameLabel')}
          maxLength={60}
          style={[styles.input, { fontFamily: fontFamily('regular') }]}
          testID="circle-name-input"
        />
        <AppText variant="footnote" color="textSecondary">
          {t('connect.createdNote')}
        </AppText>
        <Button
          label={t('connect.createCta')}
          shape="pill"
          onPress={createCircle}
          disabled={!name.trim()}
          fullWidth
          testID="confirm-create-circle"
        />
      </Sheet>

      <Sheet visible={joinOpen} title={t('connect.join')} onClose={() => setJoinOpen(false)}>
        <AppText variant="callout">{t('connect.codeLabel')}</AppText>
        <TextInput
          value={code}
          onChangeText={setCode}
          accessibilityLabel={t('connect.codeLabel')}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          style={[styles.input, { fontFamily: fontFamily('regular') }]}
        />
        <View style={styles.note}>
          <KeyRound size={16} color={colors.info} strokeWidth={1.75} />
          <AppText variant="footnote" color="info" style={styles.flex}>
            {t('connect.joinNote')}
          </AppText>
        </View>
        <Button label={t('connect.joinCta')} shape="pill" disabled fullWidth />
      </Sheet>
    </ScrollView>
  );
}

/** Display name of a member, "You" for the member on this phone. */
function useMemberName(circle: Circle) {
  const { t } = useTranslation();
  return (memberId: string) =>
    memberId === DEMO_SELF_ID
      ? t('connect.you')
      : (circle.members.find((m) => m.id === memberId)?.displayName ?? '');
}

/**
 * The Circle that matters now, as a large paper card: its medallion and name
 * (one button that opens it), the challenge with a thread per member who
 * shares their activity (never a guess for the others), and the last class
 * shared in the conversation.
 */
function FeaturedCircle({ circle }: { circle: Circle }) {
  const { t } = useTranslation();
  const memberName = useMemberName(circle);
  const names = circle.members.map((member) => memberName(member.id));
  const challenge = circle.challenge;
  const lastShare = [...circle.messages].reverse().find((m) => m.kind === 'class_share');
  const open = () => router.push(`/circles/${circle.id}`);

  return (
    <View style={styles.card}>
      <SpringPressable
        accessibilityRole="button"
        accessibilityLabel={`${circle.name}, ${t('connect.members', { count: circle.members.length })}`}
        onPress={open}
        pressedScale={0.98}
        style={styles.cardHead}
        testID={`circle-${circle.id}`}
      >
        <Medallion name={circle.name} members={names} size={60} />
        <View style={styles.flex}>
          <AppText variant="title1" color="textPrimary" numberOfLines={2}>
            {circle.name}
          </AppText>
          <AppText variant="footnote" color="textSecondary" numberOfLines={2}>
            {t('connect.members', { count: circle.members.length })} · {names.join(', ')}
          </AppText>
          {circle.isPlaceholder ? (
            <View style={styles.badge}>
              <SampleBadge />
            </View>
          ) : null}
        </View>
      </SpringPressable>

      {challenge ? (
        <View style={styles.challenge}>
          <AppText variant="kicker" color="textLink">
            {t('connect.challenge')}
          </AppText>
          <AppText variant="title2" color="textBrand">
            {challenge.title}
          </AppText>
          {circle.members.map((member) => {
            const done = challenge.progress[member.id];
            const shared = member.sharesActivity && done !== undefined;
            const progress = shared
              ? t('connect.challengeProgress', { done, target: challenge.targetSessions })
              : t('connect.activityHidden');
            return (
              <View key={member.id} style={styles.member}>
                <View style={styles.memberTop}>
                  <AppText
                    variant="callout"
                    weight="semibold"
                    style={styles.flex}
                    numberOfLines={1}
                  >
                    {memberName(member.id)}
                  </AppText>
                  <AppText variant="footnote" color="textSecondary">
                    {progress}
                  </AppText>
                </View>
                {shared ? (
                  <ProgressThread
                    value={done / challenge.targetSessions}
                    label={`${memberName(member.id)}, ${progress}`}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {lastShare?.kind === 'class_share' ? (
        <View style={styles.lastShared}>
          <AppText variant="kicker" color="textSecondary">
            {t('connect.lastShared')}
          </AppText>
          <SharedClass classId={lastShare.classId} testID="featured-shared-class" />
        </View>
      ) : null}

      <View style={styles.cardAction}>
        <Button
          label={t('connect.openCircle')}
          variant="secondary"
          shape="pill"
          withArrow
          onPress={open}
          testID="open-featured-circle"
        />
      </View>
    </View>
  );
}

/** Another Circle: its medallion, its name in serif, members and the last message. */
function CircleRow({ circle }: { circle: Circle }) {
  const { t } = useTranslation();
  const last = circle.messages[circle.messages.length - 1];
  const preview =
    last?.kind === 'text'
      ? last.body
      : last?.kind === 'class_share'
        ? t('connect.sharedClass')
        : '';
  return (
    <SpringPressable
      pressedScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${circle.name}, ${t('connect.members', { count: circle.members.length })}`}
      onPress={() => router.push(`/circles/${circle.id}`)}
      testID={`circle-${circle.id}`}
      style={styles.row}
    >
      <Medallion
        name={circle.name}
        members={circle.members.map((member) =>
          member.id === DEMO_SELF_ID ? t('connect.you') : member.displayName,
        )}
      />
      <View style={styles.flex}>
        <AppText variant="title2" color="textPrimary" numberOfLines={2}>
          {circle.name}
        </AppText>
        <AppText variant="footnote" color="textSecondary">
          {t('connect.members', { count: circle.members.length })}
          {circle.challenge ? ` · ${t('connect.challenge')}` : ''}
        </AppText>
        {preview ? (
          <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
            {preview}
          </AppText>
        ) : null}
        {circle.isPlaceholder ? <SampleBadge /> : null}
      </View>
      <ChevronRight size={20} color={colors.textSecondary} strokeWidth={1.5} />
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // The lilac panel the tab opens on.
  panel: {
    backgroundColor: colors.tintLilac,
    paddingHorizontal: spacing.gutter,
    paddingBottom: radii.sheet + spacing.xl,
    gap: spacing.md,
  },
  seals: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Side by side: each medallion's member seals need their own room.
  sealOverlap: {
    marginStart: spacing.xs,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 46,
    lineHeight: 52,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  // The cream sheet laid over the panel.
  sheet: {
    marginTop: -radii.sheet,
    borderTopStartRadius: radii.sheet,
    borderTopEndRadius: radii.sheet,
    backgroundColor: colors.background,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.gutter,
    gap: spacing.xl,
  },
  card: {
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.cover,
    backgroundColor: colors.surface,
    boxShadow: elevation.soft,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badge: {
    flexDirection: 'row',
    marginTop: spacing.xxs,
  },
  challenge: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSubtle,
  },
  member: {
    gap: 0,
  },
  memberTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  lastShared: {
    gap: spacing.xxs,
  },
  cardAction: {
    flexDirection: 'row',
  },
  section: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  bleed: {
    marginHorizontal: -spacing.gutter,
  },
  portraits: {
    gap: spacing.md,
    paddingHorizontal: spacing.gutter,
  },
  portrait: {
    width: 104,
    alignItems: 'center',
    gap: spacing.xxs,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  note: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  input: {
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.textPrimary,
  },
});
