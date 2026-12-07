import { isForcedUpdate } from '../force-flag';

describe('isForcedUpdate', () => {
  it('reads extra.forceUpdate from the update manifest', () => {
    expect(isForcedUpdate({ extra: { expoClient: { extra: { forceUpdate: true } } } })).toBe(true);
    expect(isForcedUpdate({ extra: { expoClient: { extra: { forceUpdate: false } } } })).toBe(
      false,
    );
  });
  it('treats unknown shapes as optional updates', () => {
    expect(isForcedUpdate(undefined)).toBe(false);
    expect(isForcedUpdate({ extra: {} })).toBe(false);
  });
});
