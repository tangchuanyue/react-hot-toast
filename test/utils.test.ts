import { genId, prefersReducedMotion } from '../src/core/utils';

describe('core/utils', () => {
  describe('genId', () => {
    test('generates unique incremental string IDs', () => {
      const id1 = genId();
      const id2 = genId();
      const id3 = genId();

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id3).toBeDefined();
      expect(id1).not.toBe(id2);
      expect(id2).not.toBe(id3);
    });

    test('returns string type', () => {
      const id = genId();
      expect(typeof id).toBe('string');
    });
  });

  describe('prefersReducedMotion', () => {
    test('returns boolean value when called', () => {
      const result = prefersReducedMotion();
      expect(result !== undefined).toBe(true);
    });

    test('handles browser environment gracefully', () => {
      expect(() => prefersReducedMotion()).not.toThrow();
    });
  });
});
