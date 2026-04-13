import {
  toast,
  resolveValue,
  useToaster,
  useToasterStore,
} from '../src/headless';

// Mock React
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: jest.fn((initial) => [initial, jest.fn()]),
  useEffect: jest.fn((fn) => fn()),
  useRef: jest.fn((initial) => ({ current: initial })),
}));

// Mock the use-toaster module
jest.mock('../src/core/use-toaster', () => ({
  useToaster: jest.fn(() => ({
    toasts: [],
    handlers: {
      startPause: jest.fn(),
      endPause: jest.fn(),
      updateHeight: jest.fn(),
      calculateOffset: jest.fn(() => 0),
    },
  })),
}));

describe('headless exports', () => {
  describe('toast', () => {
    test('should export toast function', () => {
      expect(typeof toast).toBe('function');
    });

    test('toast should have type handlers', () => {
      expect(typeof toast.success).toBe('function');
      expect(typeof toast.error).toBe('function');
      expect(typeof toast.loading).toBe('function');
      expect(typeof toast.custom).toBe('function');
    });

    test('toast should have dismiss methods', () => {
      expect(typeof toast.dismiss).toBe('function');
      expect(typeof toast.dismissAll).toBe('function');
    });

    test('toast should have remove methods', () => {
      expect(typeof toast.remove).toBe('function');
      expect(typeof toast.removeAll).toBe('function');
    });

    test('toast should have promise method', () => {
      expect(typeof toast.promise).toBe('function');
    });

    test('should create toast with default export', () => {
      const id = toast('Test message');
      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
    });

    test('should create success toast', () => {
      const id = toast.success('Success!');
      expect(id).toBeDefined();
    });

    test('should create error toast', () => {
      const id = toast.error('Error!');
      expect(id).toBeDefined();
    });

    test('should create loading toast', () => {
      const id = toast.loading('Loading...');
      expect(id).toBeDefined();
    });

    test('should create custom toast', () => {
      const id = toast.custom('Custom');
      expect(id).toBeDefined();
    });

    test('should dismiss toast', () => {
      const id = toast('Test');
      expect(() => toast.dismiss(id)).not.toThrow();
    });

    test('should remove toast', () => {
      const id = toast('Test');
      expect(() => toast.remove(id)).not.toThrow();
    });

    test('should handle promise', async () => {
      const promise = Promise.resolve('data');
      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
      });

      await expect(result).resolves.toBe('data');
    });
  });

  describe('resolveValue', () => {
    test('should export resolveValue function', () => {
      expect(typeof resolveValue).toBe('function');
    });

    test('should return value when given a non-function value', () => {
      const result = resolveValue('hello', null);
      expect(result).toBe('hello');
    });

    test('should call function when given a function value', () => {
      const fn = jest.fn(() => 'result');
      const result = resolveValue(fn, 'arg');

      expect(fn).toHaveBeenCalledWith('arg');
      expect(result).toBe('result');
    });

    test('should pass argument to function', () => {
      const fn = (x: number) => x * 2;
      const result = resolveValue(fn, 5);

      expect(result).toBe(10);
    });

    test('should handle complex types', () => {
      interface Data {
        name: string;
        value: number;
      }

      const data: Data = { name: 'test', value: 42 };
      const result = resolveValue(data, null);

      expect(result).toEqual(data);
    });

    test('should handle function returning complex types', () => {
      interface Arg {
        id: number;
      }
      interface Result {
        message: string;
      }

      const fn = (arg: Arg): Result => ({ message: `ID: ${arg.id}` });
      const result = resolveValue(fn, { id: 123 });

      expect(result).toEqual({ message: 'ID: 123' });
    });
  });

  describe('useToaster', () => {
    test('should export useToaster hook', () => {
      expect(typeof useToaster).toBe('function');
    });

    test('useToaster should return expected structure', () => {
      const result = useToaster();

      expect(result).toHaveProperty('toasts');
      expect(result).toHaveProperty('handlers');
      expect(Array.isArray(result.toasts)).toBe(true);
      expect(typeof result.handlers.startPause).toBe('function');
      expect(typeof result.handlers.endPause).toBe('function');
      expect(typeof result.handlers.updateHeight).toBe('function');
      expect(typeof result.handlers.calculateOffset).toBe('function');
    });
  });

  describe('useToasterStore', () => {
    test('should export useToasterStore hook', () => {
      expect(typeof useToasterStore).toBe('function');
    });

    test('useToasterStore should return state with toasts', () => {
      const result = useToasterStore();

      expect(result).toHaveProperty('toasts');
      expect(result).toHaveProperty('pausedAt');
      expect(Array.isArray(result.toasts)).toBe(true);
    });

    test('useToasterStore should accept toastOptions', () => {
      const result = useToasterStore({
        duration: 5000,
        success: {
          duration: 2000,
        },
      });

      expect(result).toHaveProperty('toasts');
    });

    test('useToasterStore should accept toasterId', () => {
      const result = useToasterStore({}, 'custom-toaster');

      expect(result).toHaveProperty('toasts');
    });
  });
});

// Re-export tests to ensure all types are properly exported
describe('type exports', () => {
  test('all hooks are functions', () => {
    // These are type exports, we just verify the hooks are callable
    expect(typeof useToaster).toBe('function');
    expect(typeof useToasterStore).toBe('function');
  });
});
