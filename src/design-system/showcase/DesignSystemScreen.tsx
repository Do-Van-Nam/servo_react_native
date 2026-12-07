import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { AppBar } from '../components/AppBar';
import { Avatar, Tile } from '../components/Avatar';
import { Badge, StatusDot } from '../components/Badge';
import { BarChart } from '../components/BarChart';
import { BottomSheet } from '../components/BottomSheet';
import { Button, type ButtonVariant } from '../components/Button';
import { Card } from '../components/Card';
import { Chip, StatusChip } from '../components/Chip';
import { ChoiceField } from '../components/ChoiceField';
import { EmptyState } from '../components/EmptyState';
import { ErrorView } from '../components/ErrorView';
import { IconButton } from '../components/IconButton';
import { Divider, ListRow } from '../components/ListRow';
import { dialog, sheet, toast } from '../components/overlays';
import { PinDots, PinPad } from '../components/PinPad';
import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { SegmentedControl } from '../components/SegmentedControl';
import { Skeleton } from '../components/Skeleton';
import { StatCard } from '../components/StatCard';
import { Text } from '../components/Text';
import { TextField } from '../components/TextField';
import { Toggle } from '../components/Toggle';
import { glyphs, type IconName } from '../icons/glyphs';
import { Icon } from '../icons/Icon';
import {
  setThemePreference,
  THEME_PREFERENCES,
  useThemePreference,
} from '../theme/theme-preference';
import { typography, type TypographyVariant } from '../tokens/typography';

/* Developer catalogue of every token and component (route /_dev/design-system, dev builds only).
 * Copy here is intentionally not translated: it is a developer tool. */

const BUTTONS: ButtonVariant[] = [
  'primary',
  'brand',
  'secondary',
  'outline',
  'danger',
  'success',
  'warning',
  'ghost',
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Swatch({ name, color }: { name: string; color: string }) {
  return (
    <View style={styles.swatch}>
      <View style={[styles.swatchColor, { backgroundColor: color }]} />
      <Text variant="micro" tone="secondary" numberOfLines={1}>
        {name}
      </Text>
      <Text variant="micro" tone="tertiary">
        {color}
      </Text>
    </View>
  );
}

const flatten = (obj: object, prefix = ''): [string, string][] =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'string'
      ? [[`${prefix}${k}`, v] as [string, string]]
      : flatten(v as object, `${prefix}${k}.`),
  );

export function DesignSystemScreen({ onBack }: { onBack?: () => void }) {
  const { theme } = useUnistyles();
  const pref = useThemePreference();
  const [seg, setSeg] = useState<'map' | 'list'>('map');
  const [toggleOn, setToggleOn] = useState(true);
  const [chip, setChip] = useState(1);
  const [choice, setChoice] = useState<'a' | 'b'>('a');
  const [pin, setPin] = useState('');
  const [open, setOpen] = useState(false);
  const colors = flatten(theme.colors).filter(([, v]) => v.startsWith('#'));

  return (
    <View style={styles.root}>
      <AppBar
        title="Design system"
        subtitle={`Theme: ${theme.name}`}
        onBack={onBack}
        right={
          <SegmentedControl
            variant="contrast"
            value={pref}
            onChange={setThemePreference}
            options={THEME_PREFERENCES.map((p) => ({ value: p, label: p }))}
          />
        }
      />
      <Screen>
        <Section title="Semantic colors">
          <View style={styles.wrap}>
            {colors.map(([name, value]) => (
              <Swatch key={name} name={name} color={value} />
            ))}
          </View>
        </Section>

        <Section title="Typography">
          {(Object.keys(typography) as TypographyVariant[]).map((v) => (
            <Text key={v} variant={v}>
              {v} · {typography[v].fontSize}/{typography[v].fontWeight}
            </Text>
          ))}
        </Section>

        <Section title="Spacing & radius">
          <View style={styles.wrap}>
            {Object.entries(theme.space).map(([k, v]) => (
              <View key={k} style={styles.center}>
                <View style={[styles.spaceBar, { width: v || 1 }]} />
                <Text variant="micro" tone="tertiary">
                  {k}
                </Text>
              </View>
            ))}
          </View>
          <View style={styles.wrap}>
            {Object.entries(theme.radius).map(([k, v]) => (
              <View key={k} style={styles.center}>
                <View style={[styles.radiusBox, { borderRadius: Math.min(v, 28) }]} />
                <Text variant="micro" tone="tertiary">
                  {k}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Icons">
          <View style={styles.wrap}>
            {(Object.keys(glyphs) as IconName[]).map((n) => (
              <View key={n} style={styles.center}>
                <Icon name={n} size={24} />
                <Text variant="micro" tone="tertiary">
                  {n}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Buttons">
          <View style={styles.wrap}>
            {BUTTONS.map((v) => (
              <Button key={v} label={v} variant={v} />
            ))}
            <Button label="disabled" disabled />
            <Button label="loading" loading />
            <Button label="small" size="sm" variant="secondary" />
            <Button label="with icon" icon="add" variant="brand" />
          </View>
          <Button label="Large full width" size="lg" fullWidth />
          <Button label="Pulse (served)" variant="success" pulse fullWidth />
          <View style={styles.row}>
            <IconButton icon="chevronLeft" accessibilityLabel="back" />
            <IconButton
              icon="plus"
              shape="rounded"
              size={48}
              variant="brand"
              accessibilityLabel="add"
            />
            <IconButton
              label="2"
              shape="rounded"
              size={48}
              variant="success"
              accessibilityLabel="qty"
            />
            <IconButton
              icon="close"
              shape="rounded"
              size={48}
              variant="secondary"
              accessibilityLabel="sold out"
            />
            <IconButton
              icon="minus"
              shape="rounded"
              size={42}
              variant="muted"
              accessibilityLabel="minus"
            />
          </View>
        </Section>

        <Section title="Chips & segmented">
          <View style={styles.wrap}>
            {['Khai vị', 'Món chính', 'Đồ uống'].map((c, i) => (
              <Chip key={c} label={c} selected={chip === i} onPress={() => setChip(i)} />
            ))}
            <Chip label="Không cay" tone="note" selected size="sm" surface={3} />
            <Chip label="Ít đá" tone="note" size="sm" surface={3} />
          </View>
          <View style={styles.wrap}>
            <StatusChip label="Trống" tone={theme.colors.status.success} />
            <StatusChip label="Đang phục vụ" tone={theme.colors.status.warning} />
            <StatusChip label="Chờ thanh toán" tone={theme.colors.status.attention} />
            <StatusChip label="Hết hàng" tone={theme.colors.status.danger} />
            <StatusChip label="Đang chờ" tone={theme.colors.status.neutral} />
          </View>
          <SegmentedControl
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'map', label: 'Sơ đồ bàn' },
              { value: 'list', label: 'Danh sách' },
            ]}
          />
        </Section>

        <Section title="Badges, avatars, tiles">
          <View style={styles.row}>
            <Badge count={3} pulse />
            <Badge count={12} size="lg" />
            <StatusDot color={theme.colors.status.success.fg} />
            <Avatar initials="TL" />
            <Avatar initials="MĐ" size={44} color={theme.colors.role.chef.avatar} />
            <Tile label="WT" color={theme.colors.role.waiter.tile} size={52} />
            <Tile
              label="B02"
              color={theme.colors.status.warning.chip}
              textColor={theme.colors.status.warning.fg}
            />
            <Tile label="1" color={theme.colors.surface[2]} size={24} />
          </View>
        </Section>

        <Section title="Cards & rows">
          <Card borderColor={theme.colors.status.success.border}>
            <Text variant="titleSm">Card</Text>
            <Text variant="caption" tone="secondary">
              surface.1 · radius 18 · border by status
            </Text>
          </Card>
          <ListRow
            title="List row"
            subtitle="Subtitle"
            leading={<Avatar initials="AB" />}
            onPress={() => toast.success('Pressed')}
          />
          <ListRow
            title="Toggle row"
            subtitle="Settings"
            chevron={false}
            trailing={
              <Toggle value={toggleOn} onChange={setToggleOn} accessibilityLabel="Toggle row" />
            }
          />
          <Divider />
          <View style={styles.wrap}>
            <StatCard
              label="Doanh thu hôm nay"
              value="18.420.000đ"
              delta="▲ 12% so với hôm qua"
              deltaColor={theme.colors.status.success.fg}
            />
            <StatCard label="Số đơn" value="42" delta="TB 438.571đ/đơn" />
          </View>
          <ProgressBar
            segments={[
              { value: 4, color: theme.colors.status.success.fg },
              { value: 3, color: theme.colors.status.warning.fg },
              { value: 2, color: theme.colors.status.attention.fg },
            ]}
          />
          <BarChart
            data={[18, 26, 42, 58, 96, 74, 52, 88].map((v, i) => ({
              label: `${11 + i}h`,
              value: v,
            }))}
          />
        </Section>

        <Section title="Form">
          <TextField label="Tên món (VI)" placeholder="Bò lúc lắc" />
          <TextField
            label="Giá (VND)"
            placeholder="185000"
            keyboardType="number-pad"
            error="Giá phải là số lớn hơn 0"
          />
          <ChoiceField
            label="Trạng thái"
            value={choice}
            onChange={setChoice}
            options={[
              { value: 'a', label: 'Còn hàng' },
              { value: 'b', label: 'Hết hàng' },
            ]}
          />
        </Section>

        <Section title="PIN">
          <PinDots length={4} filled={pin.length} />
          <PinPad
            deleteLabel="delete"
            onDigit={(d) => setPin((p) => (p.length >= 4 ? d : p + d))}
            onDelete={() => setPin((p) => p.slice(0, -1))}
          />
        </Section>

        <Section title="States">
          <View style={styles.row}>
            <Skeleton width={56} height={56} radius="sm" />
            <View style={styles.flex}>
              <Skeleton height={16} />
              <Skeleton height={12} width="60%" />
            </View>
          </View>
          <EmptyState title="Không có đơn" dashed />
          <EmptyState
            title="Chưa có bàn nào"
            icon="grid"
            actionLabel="Thêm bàn"
            onAction={() => toast.success('Action')}
          />
          <ErrorView
            title="Đã có lỗi xảy ra"
            message="Không có kết nối mạng."
            retryLabel="Thử lại"
            onRetry={() => toast.error('Retry')}
          />
        </Section>

        <Section title="Overlays">
          <View style={styles.wrap}>
            <Button
              label="Toast"
              variant="secondary"
              onPress={() => toast.success('Đã gửi bếp · #1049', 'Bàn B04 · bếp đã nhận tín hiệu')}
            />
            <Button
              label="Toast + undo"
              variant="secondary"
              onPress={() =>
                toast.show({
                  title: 'Đã xóa Bàn B07',
                  message: 'Có thể hoàn tác trong 10 giây',
                  action: { label: 'Hoàn tác', onPress: () => toast.success('Restored') },
                })
              }
            />
            <Button
              label="Error toast"
              variant="secondary"
              onPress={() => toast.error('Món tạm hết', 'Gỏi ngó sen tôm đang hết hàng')}
            />
            <Button
              label="Dialog"
              variant="secondary"
              onPress={async () => {
                const yes = await dialog.confirm({
                  title: 'Đăng xuất?',
                  confirmLabel: 'Đăng xuất',
                  cancelLabel: 'Hủy',
                  destructive: true,
                });
                toast.success(yes ? 'Confirmed' : 'Cancelled');
              }}
            />
            <Button label="Sheet (component)" variant="secondary" onPress={() => setOpen(true)} />
            <Button
              label="Sheet (global)"
              variant="secondary"
              onPress={() =>
                sheet.open({
                  title: 'Global sheet',
                  render: (close) => <Button label="Close" onPress={close} />,
                })
              }
            />
          </View>
        </Section>
      </Screen>
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Giỏ order"
        subtitle="Bàn B04"
        footer={<Button label="Gửi bếp" size="lg" fullWidth onPress={() => setOpen(false)} />}
      >
        <TextField label="Ghi chú" placeholder="..." />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  section: { gap: theme.space[12], marginBottom: theme.space[28] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[10] },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space[12] },
  center: { alignItems: 'center', gap: theme.space[4], minWidth: 48 },
  flex: { flex: 1, gap: theme.space[8] },
  swatch: { width: 96, gap: theme.space[2] },
  swatchColor: {
    height: 40,
    borderRadius: theme.radius.xs,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  spaceBar: { height: 12, backgroundColor: theme.colors.brand.default, borderRadius: 2 },
  radiusBox: { width: 40, height: 40, backgroundColor: theme.colors.surface[2] },
}));
