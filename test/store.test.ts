import {
  reducer,
  ActionType,
  dispatch,
  dispatchAll,
  createDispatch,
  getToasterIdFromToastId,
  useStore,
  defaultTimeouts,
  TOAST_LIMIT,
  DEFAULT_TOASTER_ID,
  TOAST_EXPIRE_DISMISS_DELAY,
  Action,
} from '../src/core/store';
import { Toast, ToastType } from '../src/core/types';

// Mock React's useState and useEffect for useStore tests
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: jest.fn((initial) => [initial, jest.fn()]),
  useEffect: jest.fn((fn) => fn()),
  useRef: jest.fn((initial) => ({ current: initial })),
}));

const createMockToast = (overrides: Partial<Toast> = {}): Toast => ({
  id: 'test-id',
  type: 'blank' as ToastType,
  message: 'Test message',
  visible: true,
  dismissed: false,
  createdAt: Date.now(),
  pauseDuration: 0,
  ariaProps: {
    role: 'status',
    'aria-live': 'polite',
  },
  ...overrides,
});

describe('reducer', () => {
  const initialState = {
    toasts: [],
    pausedAt: undefined as number | undefined,
    settings: {
      toastLimit: TOAST_LIMIT,
    },
  };

  describe('ADD_TOAST', () => {
    test('should add a toast to the beginning of the list', () => {
      const toast = createMockToast({ id: '1' });
      const action: Action = { type: ActionType.ADD_TOAST, toast };
      const newState = reducer(initialState, action);

      expect(newState.toasts).toHaveLength(1);
      expect(newState.toasts[0].id).toBe('1');
    });

    test('should limit toasts to toastLimit', () => {
      const state = {
        ...initialState,
        toasts: Array(TOAST_LIMIT)
          .fill(null)
          .map((_, i) => createMockToast({ id: String(i) })),
      };

      const newToast = createMockToast({ id: 'new' });
      const action: Action = { type: ActionType.ADD_TOAST, toast: newToast };
      const newState = reducer(state, action);

      expect(newState.toasts).toHaveLength(TOAST_LIMIT);
      expect(newState.toasts[0].id).toBe('new');
      expect(newState.toasts[TOAST_LIMIT - 1].id).toBe(String(TOAST_LIMIT - 2));
    });
  });

  describe('UPDATE_TOAST', () => {
    test('should update an existing toast', () => {
      const state = {
        ...initialState,
        toasts: [createMockToast({ id: '1', message: 'Original' })],
      };

      const action: Action = {
        type: ActionType.UPDATE_TOAST,
        toast: { id: '1', message: 'Updated' },
      };
      const newState = reducer(state, action);

      expect(newState.toasts[0].message).toBe('Updated');
    });

    test('should not modify other toasts', () => {
      const state = {
        ...initialState,
        toasts: [
          createMockToast({ id: '1', message: 'First' }),
          createMockToast({ id: '2', message: 'Second' }),
        ],
      };

      const action: Action = {
        type: ActionType.UPDATE_TOAST,
        toast: { id: '1', message: 'Updated' },
      };
      const newState = reducer(state, action);

      expect(newState.toasts[0].message).toBe('Updated');
      expect(newState.toasts[1].message).toBe('Second');
    });

    test('should handle updating non-existent toast gracefully', () => {
      const state = {
        ...initialState,
        toasts: [createMockToast({ id: '1' })],
      };

      const action: Action = {
        type: ActionType.UPDATE_TOAST,
        toast: { id: 'non-existent', message: 'Updated' },
      };
      const newState = reducer(state, action);

      expect(newState.toasts).toHaveLength(1);
      expect(newState.toasts[0].id).toBe('1');
    });
  });

  describe('UPSERT_TOAST', () => {
    test('should add toast if it does not exist', () => {
      const toast = createMockToast({ id: '1' });
      const action: Action = { type: ActionType.UPSERT_TOAST, toast };
      const newState = reducer(initialState, action);

      expect(newState.toasts).toHaveLength(1);
      expect(newState.toasts[0].id).toBe('1');
    });

    test('should update toast if it exists', () => {
      const state = {
        ...initialState,
        toasts: [createMockToast({ id: '1', message: 'Original' })],
      };

      const toast = createMockToast({ id: '1', message: 'Updated' });
      const action: Action = { type: ActionType.UPSERT_TOAST, toast };
      const newState = reducer(state, action);

      expect(newState.toasts).toHaveLength(1);
      expect(newState.toasts[0].message).toBe('Updated');
    });
  });

  describe('DISMISS_TOAST', () => {
    test('should dismiss a specific toast by id', () => {
      const state = {
        ...initialState,
        toasts: [
          createMockToast({ id: '1', visible: true, dismissed: false }),
          createMockToast({ id: '2', visible: true, dismissed: false }),
        ],
      };

      const action: Action = { type: ActionType.DISMISS_TOAST, toastId: '1' };
      const newState = reducer(state, action);

      expect(newState.toasts[0].visible).toBe(false);
      expect(newState.toasts[0].dismissed).toBe(true);
      expect(newState.toasts[1].visible).toBe(true);
      expect(newState.toasts[1].dismissed).toBe(false);
    });

    test('should dismiss all toasts when toastId is undefined', () => {
      const state = {
        ...initialState,
        toasts: [
          createMockToast({ id: '1', visible: true, dismissed: false }),
          createMockToast({ id: '2', visible: true, dismissed: false }),
        ],
      };

      const action: Action = { type: ActionType.DISMISS_TOAST, toastId: undefined };
      const newState = reducer(state, action);

      expect(newState.toasts[0].visible).toBe(false);
      expect(newState.toasts[0].dismissed).toBe(true);
      expect(newState.toasts[1].visible).toBe(false);
      expect(newState.toasts[1].dismissed).toBe(true);
    });
  });

  describe('REMOVE_TOAST', () => {
    test('should remove a specific toast by id', () => {
      const state = {
        ...initialState,
        toasts: [
          createMockToast({ id: '1' }),
          createMockToast({ id: '2' }),
        ],
      };

      const action: Action = { type: ActionType.REMOVE_TOAST, toastId: '1' };
      const newState = reducer(state, action);

      expect(newState.toasts).toHaveLength(1);
      expect(newState.toasts[0].id).toBe('2');
    });

    test('should remove all toasts when toastId is undefined', () => {
      const state = {
        ...initialState,
        toasts: [
          createMockToast({ id: '1' }),
          createMockToast({ id: '2' }),
        ],
      };

      const action: Action = { type: ActionType.REMOVE_TOAST, toastId: undefined };
      const newState = reducer(state, action);

      expect(newState.toasts).toHaveLength(0);
    });

    test('should handle removing from empty queue', () => {
      const action: Action = { type: ActionType.REMOVE_TOAST, toastId: '1' };
      const newState = reducer(initialState, action);

      expect(newState.toasts).toHaveLength(0);
    });

    test('should handle removing non-existent toast id', () => {
      const state = {
        ...initialState,
        toasts: [createMockToast({ id: '1' })],
      };

      const action: Action = { type: ActionType.REMOVE_TOAST, toastId: 'non-existent' };
      const newState = reducer(state, action);

      expect(newState.toasts).toHaveLength(1);
    });
  });

  describe('START_PAUSE', () => {
    test('should set pausedAt to the given time', () => {
      const action: Action = { type: ActionType.START_PAUSE, time: 1000 };
      const newState = reducer(initialState, action);

      expect(newState.pausedAt).toBe(1000);
    });
  });

  describe('END_PAUSE', () => {
    test('should clear pausedAt and update pauseDuration for all toasts', () => {
      const state = {
        ...initialState,
        pausedAt: 1000,
        toasts: [
          createMockToast({ id: '1', pauseDuration: 0 }),
          createMockToast({ id: '2', pauseDuration: 500 }),
        ],
      };

      const action: Action = { type: ActionType.END_PAUSE, time: 2000 };
      const newState = reducer(state, action);

      expect(newState.pausedAt).toBeUndefined();
      expect(newState.toasts[0].pauseDuration).toBe(1000);
      expect(newState.toasts[1].pauseDuration).toBe(1500);
    });

    test('should handle end pause without start pause', () => {
      const state = {
        ...initialState,
        pausedAt: undefined,
        toasts: [createMockToast({ id: '1', pauseDuration: 0 })],
      };

      const action: Action = { type: ActionType.END_PAUSE, time: 1000 };
      const newState = reducer(state, action);

      expect(newState.toasts[0].pauseDuration).toBe(1000);
    });
  });
});

describe('dispatch', () => {
  beforeEach(() => {
    dispatch({ type: ActionType.REMOVE_TOAST, toastId: undefined });
  });

  test('should dispatch action to specific toaster', () => {
    const toast = createMockToast({ id: 'dispatch-test-1' });
    dispatch({ type: ActionType.ADD_TOAST, toast }, 'custom-toaster');

    const toasterId = getToasterIdFromToastId('dispatch-test-1');
    expect(toasterId).toBe('custom-toaster');
  });

  test('should use default toaster id when not specified', () => {
    const toast = createMockToast({ id: 'dispatch-test-2' });
    dispatch({ type: ActionType.ADD_TOAST, toast });

    const toasterId = getToasterIdFromToastId('dispatch-test-2');
    expect(toasterId).toBe(DEFAULT_TOASTER_ID);
  });
});

describe('dispatchAll', () => {
  beforeEach(() => {
    dispatch({ type: ActionType.REMOVE_TOAST, toastId: undefined });
  });

  test('should dispatch action to all toasters', () => {
    dispatch(
      { type: ActionType.ADD_TOAST, toast: createMockToast({ id: 'dispatchall-test-1' }) },
      'toaster-1'
    );
    dispatch(
      { type: ActionType.ADD_TOAST, toast: createMockToast({ id: 'dispatchall-test-2' }) },
      'toaster-2'
    );

    dispatchAll({ type: ActionType.DISMISS_TOAST, toastId: undefined });

    expect(getToasterIdFromToastId('dispatchall-test-1')).toBe('toaster-1');
    expect(getToasterIdFromToastId('dispatchall-test-2')).toBe('toaster-2');
  });
});

describe('createDispatch', () => {
  beforeEach(() => {
    dispatch({ type: ActionType.REMOVE_TOAST, toastId: undefined });
  });

  test('should create a dispatch function for a specific toaster', () => {
    const customDispatch = createDispatch('my-toaster');
    customDispatch({ type: ActionType.ADD_TOAST, toast: createMockToast({ id: 'createdispatch-test-1' }) });

    const toasterId = getToasterIdFromToastId('createdispatch-test-1');
    expect(toasterId).toBe('my-toaster');
  });

  test('should use default toaster when no id provided', () => {
    const defaultDispatch = createDispatch();
    defaultDispatch({ type: ActionType.ADD_TOAST, toast: createMockToast({ id: 'createdispatch-test-2' }) });

    const toasterId = getToasterIdFromToastId('createdispatch-test-2');
    expect(toasterId).toBe(DEFAULT_TOASTER_ID);
  });
});

describe('getToasterIdFromToastId', () => {
  beforeEach(() => {
    dispatch({ type: ActionType.REMOVE_TOAST, toastId: undefined });
  });

  test('should return toaster id for existing toast', () => {
    dispatch(
      { type: ActionType.ADD_TOAST, toast: createMockToast({ id: 'gettoaster-test-1' }) },
      'my-toaster'
    );

    const result = getToasterIdFromToastId('gettoaster-test-1');
    expect(result).toBe('my-toaster');
  });

  test('should return undefined for non-existent toast', () => {
    const result = getToasterIdFromToastId('non-existent-toast-id');
    expect(result).toBeUndefined();
  });
});

describe('defaultTimeouts', () => {
  test('should have correct default timeouts for each type', () => {
    expect(defaultTimeouts.blank).toBe(4000);
    expect(defaultTimeouts.error).toBe(4000);
    expect(defaultTimeouts.success).toBe(2000);
    expect(defaultTimeouts.loading).toBe(Infinity);
    expect(defaultTimeouts.custom).toBe(4000);
  });
});

describe('constants', () => {
  test('should export correct constants', () => {
    expect(TOAST_LIMIT).toBe(20);
    expect(DEFAULT_TOASTER_ID).toBe('default');
    expect(TOAST_EXPIRE_DISMISS_DELAY).toBe(1000);
  });
});
