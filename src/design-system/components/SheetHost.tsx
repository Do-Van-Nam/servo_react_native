import { BottomSheet } from './BottomSheet';
import { sheet, useOverlayStore } from './overlays';

/** Global sheet host. Use `sheet.open({ title, render: (close) => ... })` from anywhere. */
export function SheetHost() {
  const current = useOverlayStore((s) => s.sheet);
  if (!current) return null;
  return (
    <BottomSheet visible onClose={sheet.close} title={current.title} subtitle={current.subtitle}>
      {current.render(sheet.close)}
    </BottomSheet>
  );
}
