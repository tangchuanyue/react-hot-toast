import { genId, prefersReducedMotion } from '../src/core/utils';

describe('genId', () => {
  test('should generate sequential IDs starting from 1', () => {
    const id1 = genId();
    const id2 = genId();
    const id3 = genId();

    expect(Number(id2)).toBe(Number(id1) + 1);
    expect(Number(id3)).toBe(Number(id2) + 1);
  });

  test('should return string type', () => {
    const id = genId();
    expect(typeof id).toBe('string');
  });

  test('should generate unique IDs', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      ids.add(genId());
    }
    expect(ids.size).toBe(100);
  });
});

describe('prefersReducedMotion', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    jest.resetModules();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  test('should return true when prefers-reduced-motion is enabled', () => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));

    const { prefersReducedMotion: freshPrefersReducedMotion } = jest.requireActual('../src/core/utils');
    const result = freshPrefersReducedMotion();
    expect(result).toBe(true);
  });

  test('should return false when prefers-reduced-motion is disabled', () => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));

    const { prefersReducedMotion: freshPrefersReducedMotion } = jest.requireActual('../src/core/utils');
    const result = freshPrefersReducedMotion();
    expect(result).toBe(false);
  });

  test('should cache the result and not call matchMedia again', () => {
    const mockMatchMedia = jest.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));

    window.matchMedia = mockMatchMedia;

    const { prefersReducedMotion: freshPrefersReducedMotion } = jest.requireActual('../src/core/utils');

    freshPrefersReducedMotion();
    freshPrefersReducedMotion();
    freshPrefersReducedMotion();

    expect(mockMatchMedia).toHaveBeenCalledTimes(1);
    expect(mockMatchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });
});
