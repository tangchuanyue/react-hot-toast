import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { genId, prefersReducedMotion } from '../src/core/utils';

describe('genId', () => {
  it('should generate unique sequential IDs', () => {
    const id1 = genId();
    const id2 = genId();
    const id3 = genId();

    expect(id1).toBeDefined();
    expect(id2).toBeDefined();
    expect(id3).toBeDefined();
    expect(id1).not.toBe(id2);
    expect(id2).not.toBe(id3);
  });

  it('should return string type', () => {
    const id = genId();
    expect(typeof id).toBe('string');
  });

  it('should increment counter on each call', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 10; i++) {
      ids.add(genId());
    }
    expect(ids.size).toBe(10);
  });
});

describe('prefersReducedMotion', () => {
  it('should return a boolean', () => {
    const result = prefersReducedMotion();
    expect(typeof result).toBe('boolean');
  });

  it('should return cached result on subsequent calls', () => {
    const result1 = prefersReducedMotion();
    const result2 = prefersReducedMotion();
    expect(result1).toBe(result2);
  });

  it('should return false when window.matchMedia returns matches: false', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const result = prefersReducedMotion();
    expect(result).toBe(false);

    window.matchMedia = originalMatchMedia;
  });
});
