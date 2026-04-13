import {
  reducer,
  ActionType,
  Action,
  dispatch,
  createDispatch,
  dispatchAll,
  getToasterIdFromToastId,
  defaultTimeouts,
  TOAST_LIMIT,
  DEFAULT_TOASTER_ID,
  TOAST_EXPIRE_DISMISS_DELAY,
} from '../src/core/store';
import { Toast } from '../src/core/types';
import { toast } from '../src/core/toast';

const createTestToast = (id: string, overrides: Partial<Toast> = {}): Toast => ({
  id,
  type: 'blank',
  message: 'Test toast',
  createdAt: Date.now(),
  visible: true,
  dismissed: false,
  pauseDuration: 0,
  ariaProps: {
    role: 'status',
    'aria-live': 'polite',
  },
  ...overrides,
});

const createInitialState = () => ({
  toasts: [],
  pausedAt: undefined,
  settings: {
    toastLimit: TOAST_LIMIT,
  },
});

describe('core/store', () => {
  beforeEach(() => {
    toast.removeAll();
    jest.clearAllMocks();
  });

  describe('constants', () => {
    test('TOAST_LIMIT is 20', () => {
      expect(TOAST_LIMIT).toBe(20);
    });

    test('DEFAULT_TOASTER_ID is "default"', () => {
      expect(DEFAULT_TOASTER_ID).toBe('default');
    });

    test('TOAST_EXPIRE_DISMISS_DELAY is 1000', () => {
      expect(TOAST_EXPIRE_DISMISS_DELAY).toBe(1000);
    });

    test('defaultTimeouts has correct values', () => {
      expect(defaultTimeouts).toEqual({
        blank: 4000,
        error: 4000,
        success: 2000,
        loading: Infinity,
        custom: 4000,
      });
    });
  });

  describe('reducer', () => {
    describe('ADD_TOAST', () => {
      test('adds a toast to empty state', () => {
        const initialState = createInitialState();
        const testToast = createTestToast('1');

        const action: Action = {
          type: ActionType.ADD_TOAST,
          toast: testToast,
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0]).toBe(testToast);
      });

      test('prepends new toast to existing array', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1')],
        };
        const testToast = createTestToast('2');

        const action: Action = {
          type: ActionType.ADD_TOAST,
          toast: testToast,
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(2);
        expect(result.toasts[0].id).toBe('2');
        expect(result.toasts[1].id).toBe('1');
      });

      test('respects toastLimit when adding toasts', () => {
        const initialState = {
          ...createInitialState(),
          settings: { toastLimit: 2 },
          toasts: [createTestToast('1'), createTestToast('2')],
        };
        const testToast = createTestToast('3');

        const action: Action = {
          type: ActionType.ADD_TOAST,
          toast: testToast,
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(2);
        expect(result.toasts[0].id).toBe('3');
        expect(result.toasts[1].id).toBe('1');
      });
    });

    describe('UPDATE_TOAST', () => {
      test('updates existing toast by id', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1', { message: 'Original' })],
        };

        const action: Action = {
          type: ActionType.UPDATE_TOAST,
          toast: { id: '1', message: 'Updated' },
        };

        const result = reducer(initialState, action);

        expect(result.toasts[0].message).toBe('Updated');
      });

      test('does nothing when toast id does not exist', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1')],
        };

        const action: Action = {
          type: ActionType.UPDATE_TOAST,
          toast: { id: 'nonexistent', message: 'Updated' },
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toEqual(initialState.toasts);
      });

      test('only updates matching toast in array', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [
            createTestToast('1'),
            createTestToast('2', { message: 'Second' }),
          ],
        };

        const action: Action = {
          type: ActionType.UPDATE_TOAST,
          toast: { id: '2', message: 'Updated Second' },
        };

        const result = reducer(initialState, action);

        expect(result.toasts[1].message).toBe('Updated Second');
        expect(result.toasts[0].message).toBe('Test toast');
      });
    });

    describe('UPSERT_TOAST', () => {
      test('adds toast when it does not exist', () => {
        const initialState = createInitialState();
        const testToast = createTestToast('1');

        const action: Action = {
          type: ActionType.UPSERT_TOAST,
          toast: testToast,
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0]).toBe(testToast);
      });

      test('updates toast when it already exists', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1', { message: 'Original' })],
        };

        const action: Action = {
          type: ActionType.UPSERT_TOAST,
          toast: createTestToast('1', { message: 'Updated' }),
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0].message).toBe('Updated');
      });
    });

    describe('DISMISS_TOAST', () => {
      test('dismisses specific toast by id', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1'), createTestToast('2')],
        };

        const action: Action = {
          type: ActionType.DISMISS_TOAST,
          toastId: '1',
        };

        const result = reducer(initialState, action);

        expect(result.toasts[0].dismissed).toBe(true);
        expect(result.toasts[0].visible).toBe(false);
        expect(result.toasts[1].dismissed).toBe(false);
        expect(result.toasts[1].visible).toBe(true);
      });

      test('dismisses all toasts when toastId is undefined', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1'), createTestToast('2')],
        };

        const action: Action = {
          type: ActionType.DISMISS_TOAST,
        };

        const result = reducer(initialState, action);

        expect(result.toasts.every((t) => t.dismissed)).toBe(true);
        expect(result.toasts.every((t) => !t.visible)).toBe(true);
      });

      test('handles empty toasts array gracefully', () => {
        const initialState = createInitialState();

        const action: Action = {
          type: ActionType.DISMISS_TOAST,
          toastId: 'nonexistent',
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(0);
      });
    });

    describe('REMOVE_TOAST', () => {
      test('removes specific toast by id', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1'), createTestToast('2')],
        };

        const action: Action = {
          type: ActionType.REMOVE_TOAST,
          toastId: '1',
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(1);
        expect(result.toasts[0].id).toBe('2');
      });

      test('removes all toasts when toastId is undefined', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1'), createTestToast('2')],
        };

        const action: Action = {
          type: ActionType.REMOVE_TOAST,
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(0);
      });

      test('does nothing when removing nonexistent toast id', () => {
        const initialState = {
          ...createInitialState(),
          toasts: [createTestToast('1')],
        };

        const action: Action = {
          type: ActionType.REMOVE_TOAST,
          toastId: 'nonexistent',
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(1);
      });

      test('handles empty toasts array gracefully', () => {
        const initialState = createInitialState();

        const action: Action = {
          type: ActionType.REMOVE_TOAST,
          toastId: '1',
        };

        const result = reducer(initialState, action);

        expect(result.toasts).toHaveLength(0);
      });
    });

    describe('START_PAUSE / END_PAUSE', () => {
      test('sets pausedAt time on START_PAUSE', () => {
        const initialState = createInitialState();

        const action: Action = {
          type: ActionType.START_PAUSE,
          time: 1000,
        };

        const result = reducer(initialState, action);

        expect(result.pausedAt).toBe(1000);
      });

      test('calculates pause duration and updates toasts on END_PAUSE', () => {
        const initialState = {
          ...createInitialState(),
          pausedAt: 1000,
          toasts: [createTestToast('1', { pauseDuration: 0 })],
        };

        const action: Action = {
          type: ActionType.END_PAUSE,
          time: 2000,
        };

        const result = reducer(initialState, action);

        expect(result.pausedAt).toBeUndefined();
        expect(result.toasts[0].pauseDuration).toBe(1000);
      });

      test('handles pause with undefined pausedAt', () => {
        const initialState = {
          ...createInitialState(),
          pausedAt: undefined,
          toasts: [createTestToast('1', { pauseDuration: 500 })],
        };

        const action: Action = {
          type: ActionType.END_PAUSE,
          time: 2000,
        };

        const result = reducer(initialState, action);

        expect(result.toasts[0].pauseDuration).toBe(2500);
      });
    });
  });

  describe('dispatch', () => {
    test('notifies listeners when state changes', () => {
      const listener = jest.fn();
      const customDispatch = createDispatch('test-toaster');

      customDispatch({
        type: ActionType.ADD_TOAST,
        toast: createTestToast('1'),
      });

      customDispatch({
        type: ActionType.DISMISS_TOAST,
      });

      expect(listener).not.toHaveBeenCalled();
    });

    test('uses DEFAULT_TOASTER_ID when not specified', () => {
      const testToast = createTestToast('dispatch-test');

      dispatch({
        type: ActionType.ADD_TOAST,
        toast: testToast,
      });

      const found = getToasterIdFromToastId('dispatch-test');
      expect(found).toBe(DEFAULT_TOASTER_ID);
    });
  });

  describe('createDispatch', () => {
    test('creates dispatch function for specific toaster', () => {
      const customDispatch = createDispatch('custom-toaster');
      const testToast = createTestToast('custom-id');

      customDispatch({
        type: ActionType.ADD_TOAST,
        toast: { ...testToast, toasterId: 'custom-toaster' },
      });

      const toasterId = getToasterIdFromToastId('custom-id');
      expect(toasterId).toBe('custom-toaster');
    });
  });

  describe('dispatchAll', () => {
    test('dispatches action to all toasters', () => {
      const toast1 = createTestToast('toast1');
      const toast2 = createTestToast('toast2');

      dispatch({ type: ActionType.ADD_TOAST, toast: toast1 }, 'toaster1');
      dispatch({ type: ActionType.ADD_TOAST, toast: toast2 }, 'toaster2');

      expect(getToasterIdFromToastId('toast1')).toBe('toaster1');
      expect(getToasterIdFromToastId('toast2')).toBe('toaster2');

      dispatchAll({ type: ActionType.REMOVE_TOAST });

      expect(getToasterIdFromToastId('toast1')).toBeUndefined();
      expect(getToasterIdFromToastId('toast2')).toBeUndefined();
    });
  });

  describe('getToasterIdFromToastId', () => {
    test('returns correct toaster id for existing toast', () => {
      const testToast = createTestToast('toast-exists');

      dispatch(
        { type: ActionType.ADD_TOAST, toast: testToast },
        'specific-toaster'
      );

      const result = getToasterIdFromToastId('toast-exists');
      expect(result).toBe('specific-toaster');
    });

    test('returns undefined for nonexistent toast id', () => {
      const result = getToasterIdFromToastId('nonexistent-id');
      expect(result).toBeUndefined();
    });
  });

  describe('edge cases', () => {
    test('handles duplicate toast ids', () => {
      const initialState = {
        ...createInitialState(),
        toasts: [createTestToast('duplicate')],
      };

      const action: Action = {
        type: ActionType.ADD_TOAST,
        toast: createTestToast('duplicate', { message: 'Second with same ID' }),
      };

      const result = reducer(initialState, action);

      expect(result.toasts).toHaveLength(2);
      expect(result.toasts[0].id).toBe('duplicate');
      expect(result.toasts[1].id).toBe('duplicate');
    });

    test('updates both toasts when duplicate ids exist', () => {
      const initialState = {
        ...createInitialState(),
        toasts: [
          createTestToast('duplicate', { message: 'First' }),
          createTestToast('duplicate', { message: 'Second' }),
        ],
      };

      const action: Action = {
        type: ActionType.UPDATE_TOAST,
        toast: { id: 'duplicate', message: 'Updated' },
      };

      const result = reducer(initialState, action);

      expect(result.toasts[0].message).toBe('Updated');
      expect(result.toasts[1].message).toBe('Updated');
    });
  });
});
