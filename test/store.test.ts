import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  reducer,
  dispatch,
  dispatchAll,
  createDispatch,
  getToasterIdFromToastId,
  ActionType,
  defaultTimeouts,
  TOAST_LIMIT,
  DEFAULT_TOASTER_ID,
} from '../src/core/store';
import { Toast } from '../src/core/types';

const createMockToast = (id: string, overrides: Partial<Toast> = {}): Toast => ({
  id,
  type: 'blank',
  message: `Toast ${id}`,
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

describe('store constants', () => {
  it('should have correct TOAST_LIMIT', () => {
    expect(TOAST_LIMIT).toBe(20);
  });

  it('should have correct DEFAULT_TOASTER_ID', () => {
    expect(DEFAULT_TOASTER_ID).toBe('default');
  });

  it('should have correct defaultTimeouts', () => {
    expect(defaultTimeouts.blank).toBe(4000);
    expect(defaultTimeouts.error).toBe(4000);
    expect(defaultTimeouts.success).toBe(2000);
    expect(defaultTimeouts.loading).toBe(Infinity);
    expect(defaultTimeouts.custom).toBe(4000);
  });
});

describe('ActionType enum', () => {
  it('should have all action types', () => {
    expect(ActionType.ADD_TOAST).toBeDefined();
    expect(ActionType.UPDATE_TOAST).toBeDefined();
    expect(ActionType.UPSERT_TOAST).toBeDefined();
    expect(ActionType.DISMISS_TOAST).toBeDefined();
    expect(ActionType.REMOVE_TOAST).toBeDefined();
    expect(ActionType.START_PAUSE).toBeDefined();
    expect(ActionType.END_PAUSE).toBeDefined();
  });
});

describe('reducer', () => {
  const defaultState = {
    toasts: [],
    pausedAt: undefined,
    settings: { toastLimit: TOAST_LIMIT },
  };

  describe('ADD_TOAST', () => {
    it('should add a toast to the beginning of the list', () => {
      const toast1 = createMockToast('1');
      const toast2 = createMockToast('2');

      let state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast: toast1,
      });
      state = reducer(state, {
        type: ActionType.ADD_TOAST,
        toast: toast2,
      });

      expect(state.toasts).toHaveLength(2);
      expect(state.toasts[0].id).toBe('2');
      expect(state.toasts[1].id).toBe('1');
    });

    it('should respect toast limit', () => {
      const customState = {
        ...defaultState,
        settings: { toastLimit: 3 },
      };

      let state = customState;
      for (let i = 1; i <= 5; i++) {
        state = reducer(state, {
          type: ActionType.ADD_TOAST,
          toast: createMockToast(i.toString()),
        });
      }

      expect(state.toasts).toHaveLength(3);
      expect(state.toasts[0].id).toBe('5');
      expect(state.toasts[2].id).toBe('3');
    });

    it('should handle adding toast to empty state', () => {
      const toast = createMockToast('first');
      const state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast,
      });

      expect(state.toasts).toHaveLength(1);
      expect(state.toasts[0].id).toBe('first');
    });
  });

  describe('UPDATE_TOAST', () => {
    it('should update existing toast', () => {
      const toast1 = createMockToast('1', { message: 'Original' });
      let state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast: toast1,
      });

      state = reducer(state, {
        type: ActionType.UPDATE_TOAST,
        toast: { id: '1', message: 'Updated' },
      });

      expect(state.toasts[0].message).toBe('Updated');
    });

    it('should not modify other toasts', () => {
      const toast1 = createMockToast('1', { message: 'Toast 1' });
      const toast2 = createMockToast('2', { message: 'Toast 2' });

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast2 });

      state = reducer(state, {
        type: ActionType.UPDATE_TOAST,
        toast: { id: '1', message: 'Updated Toast 1' },
      });

      expect(state.toasts[0].message).toBe('Toast 2');
      expect(state.toasts[1].message).toBe('Updated Toast 1');
    });

    it('should handle updating non-existent toast gracefully', () => {
      const toast1 = createMockToast('1');
      let state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast: toast1,
      });

      state = reducer(state, {
        type: ActionType.UPDATE_TOAST,
        toast: { id: 'non-existent', message: 'Updated' },
      });

      expect(state.toasts).toHaveLength(1);
      expect(state.toasts[0].id).toBe('1');
    });
  });

  describe('UPSERT_TOAST', () => {
    it('should add toast if it does not exist', () => {
      const toast = createMockToast('new');
      const state = reducer(defaultState, {
        type: ActionType.UPSERT_TOAST,
        toast,
      });

      expect(state.toasts).toHaveLength(1);
      expect(state.toasts[0].id).toBe('new');
    });

    it('should update toast if it already exists', () => {
      const toast = createMockToast('1', { message: 'Original' });
      let state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast,
      });

      state = reducer(state, {
        type: ActionType.UPSERT_TOAST,
        toast: createMockToast('1', { message: 'Updated' }),
      });

      expect(state.toasts).toHaveLength(1);
      expect(state.toasts[0].message).toBe('Updated');
    });

    it('should handle duplicate ID correctly', () => {
      const toast1 = createMockToast('same-id', { message: 'First' });
      let state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast: toast1,
      });

      const toast2 = createMockToast('same-id', { message: 'Second' });
      state = reducer(state, {
        type: ActionType.UPSERT_TOAST,
        toast: toast2,
      });

      expect(state.toasts).toHaveLength(1);
      expect(state.toasts[0].message).toBe('Second');
    });
  });

  describe('DISMISS_TOAST', () => {
    it('should dismiss a specific toast by id', () => {
      const toast1 = createMockToast('1');
      const toast2 = createMockToast('2');

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast2 });

      state = reducer(state, {
        type: ActionType.DISMISS_TOAST,
        toastId: '1',
      });

      expect(state.toasts[0].dismissed).toBe(false);
      expect(state.toasts[1].dismissed).toBe(true);
      expect(state.toasts[1].visible).toBe(false);
    });

    it('should dismiss all toasts when toastId is undefined', () => {
      const toast1 = createMockToast('1');
      const toast2 = createMockToast('2');

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast2 });

      state = reducer(state, {
        type: ActionType.DISMISS_TOAST,
        toastId: undefined,
      });

      expect(state.toasts[0].dismissed).toBe(true);
      expect(state.toasts[0].visible).toBe(false);
      expect(state.toasts[1].dismissed).toBe(true);
      expect(state.toasts[1].visible).toBe(false);
    });

    it('should handle dismissing non-existent toast gracefully', () => {
      const toast1 = createMockToast('1');
      let state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast: toast1,
      });

      state = reducer(state, {
        type: ActionType.DISMISS_TOAST,
        toastId: 'non-existent',
      });

      expect(state.toasts[0].dismissed).toBe(false);
      expect(state.toasts[0].visible).toBe(true);
    });
  });

  describe('REMOVE_TOAST', () => {
    it('should remove a specific toast by id', () => {
      const toast1 = createMockToast('1');
      const toast2 = createMockToast('2');

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast2 });

      state = reducer(state, {
        type: ActionType.REMOVE_TOAST,
        toastId: '1',
      });

      expect(state.toasts).toHaveLength(1);
      expect(state.toasts[0].id).toBe('2');
    });

    it('should remove all toasts when toastId is undefined', () => {
      const toast1 = createMockToast('1');
      const toast2 = createMockToast('2');

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast2 });

      state = reducer(state, {
        type: ActionType.REMOVE_TOAST,
        toastId: undefined,
      });

      expect(state.toasts).toHaveLength(0);
    });

    it('should handle removing from empty toast list', () => {
      const state = reducer(defaultState, {
        type: ActionType.REMOVE_TOAST,
        toastId: 'non-existent',
      });

      expect(state.toasts).toHaveLength(0);
    });

    it('should handle removing non-existent toast gracefully', () => {
      const toast1 = createMockToast('1');
      let state = reducer(defaultState, {
        type: ActionType.ADD_TOAST,
        toast: toast1,
      });

      state = reducer(state, {
        type: ActionType.REMOVE_TOAST,
        toastId: 'non-existent',
      });

      expect(state.toasts).toHaveLength(1);
    });
  });

  describe('START_PAUSE', () => {
    it('should set pausedAt time', () => {
      const state = reducer(defaultState, {
        type: ActionType.START_PAUSE,
        time: 1000,
      });

      expect(state.pausedAt).toBe(1000);
    });

    it('should update pausedAt if already paused', () => {
      let state = reducer(defaultState, {
        type: ActionType.START_PAUSE,
        time: 1000,
      });
      state = reducer(state, {
        type: ActionType.START_PAUSE,
        time: 2000,
      });

      expect(state.pausedAt).toBe(2000);
    });
  });

  describe('END_PAUSE', () => {
    it('should clear pausedAt', () => {
      let state = reducer(defaultState, {
        type: ActionType.START_PAUSE,
        time: 1000,
      });
      state = reducer(state, {
        type: ActionType.END_PAUSE,
        time: 2000,
      });

      expect(state.pausedAt).toBeUndefined();
    });

    it('should update pauseDuration for all toasts', () => {
      const toast1 = createMockToast('1');
      const toast2 = createMockToast('2');

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast2 });
      state = reducer(state, { type: ActionType.START_PAUSE, time: 1000 });
      state = reducer(state, { type: ActionType.END_PAUSE, time: 3000 });

      expect(state.toasts[0].pauseDuration).toBe(2000);
      expect(state.toasts[1].pauseDuration).toBe(2000);
    });

    it('should accumulate pauseDuration across multiple pauses', () => {
      const toast1 = createMockToast('1');

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.START_PAUSE, time: 1000 });
      state = reducer(state, { type: ActionType.END_PAUSE, time: 2000 });
      state = reducer(state, { type: ActionType.START_PAUSE, time: 3000 });
      state = reducer(state, { type: ActionType.END_PAUSE, time: 5000 });

      expect(state.toasts[0].pauseDuration).toBe(3000);
    });

    it('should handle END_PAUSE without START_PAUSE', () => {
      const toast1 = createMockToast('1');

      let state = defaultState;
      state = reducer(state, { type: ActionType.ADD_TOAST, toast: toast1 });
      state = reducer(state, { type: ActionType.END_PAUSE, time: 2000 });

      expect(state.pausedAt).toBeUndefined();
      expect(state.toasts[0].pauseDuration).toBe(2000);
    });
  });
});

describe('dispatch', () => {
  beforeEach(() => {
    dispatch({ type: ActionType.REMOVE_TOAST, toastId: undefined });
  });

  it('should dispatch action to default toaster', () => {
    dispatch({
      type: ActionType.ADD_TOAST,
      toast: createMockToast('test'),
    });
  });

  it('should dispatch action to specific toaster', () => {
    dispatch(
      {
        type: ActionType.ADD_TOAST,
        toast: createMockToast('test'),
      },
      'custom-toaster'
    );
  });
});

describe('createDispatch', () => {
  it('should create a dispatch function for default toaster', () => {
    const toasterDispatch = createDispatch();
    expect(typeof toasterDispatch).toBe('function');
  });

  it('should create a dispatch function for specific toaster', () => {
    const toasterDispatch = createDispatch('my-toaster');
    expect(typeof toasterDispatch).toBe('function');
  });

  it('should dispatch action when called', () => {
    const toasterDispatch = createDispatch();
    toasterDispatch({
      type: ActionType.ADD_TOAST,
      toast: createMockToast('test'),
    });
  });
});

describe('dispatchAll', () => {
  beforeEach(() => {
    dispatch({ type: ActionType.REMOVE_TOAST, toastId: undefined });
  });

  it('should dispatch action to all toasters', () => {
    dispatch({
      type: ActionType.ADD_TOAST,
      toast: createMockToast('test'),
    });
    dispatch(
      {
        type: ActionType.ADD_TOAST,
        toast: createMockToast('test2'),
      },
      'toaster-2'
    );

    dispatchAll({ type: ActionType.DISMISS_TOAST });
  });
});

describe('getToasterIdFromToastId', () => {
  beforeEach(() => {
    dispatch({ type: ActionType.REMOVE_TOAST, toastId: undefined });
    dispatch(
      { type: ActionType.REMOVE_TOAST, toastId: undefined },
      'other-toaster'
    );
  });

  it('should return toaster id for existing toast', () => {
    dispatch(
      {
        type: ActionType.ADD_TOAST,
        toast: createMockToast('toast-1'),
      },
      'my-toaster'
    );

    const toasterId = getToasterIdFromToastId('toast-1');
    expect(toasterId).toBe('my-toaster');
  });

  it('should return undefined for non-existent toast', () => {
    const toasterId = getToasterIdFromToastId('non-existent');
    expect(toasterId).toBeUndefined();
  });

  it('should find toast in default toaster', () => {
    dispatch({
      type: ActionType.ADD_TOAST,
      toast: createMockToast('default-toast'),
    });

    const toasterId = getToasterIdFromToastId('default-toast');
    expect(toasterId).toBe(DEFAULT_TOASTER_ID);
  });
});
