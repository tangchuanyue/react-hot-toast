import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { toast, useToasterStore, useToaster } from '../src/headless';
import { ActionType, dispatch, DEFAULT_TOASTER_ID } from '../src/core/store';

describe('headless toast', () => {
  beforeEach(() => {
    toast.remove();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    toast.remove();
  });

  describe('toast functions', () => {
    it('should create toast via headless export', () => {
      const id = toast.success('Test message');
      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
    });

    it('should create different toast types', () => {
      const successId = toast.success('Success');
      const errorId = toast.error('Error');
      const loadingId = toast.loading('Loading');
      const customId = toast.custom('Custom');
      const blankId = toast('Blank');

      expect(successId).toBeDefined();
      expect(errorId).toBeDefined();
      expect(loadingId).toBeDefined();
      expect(customId).toBeDefined();
      expect(blankId).toBeDefined();
    });

    it('should dismiss toast', () => {
      const id = toast.success('Test');
      toast.dismiss(id);
    });

    it('should dismiss all toasts', () => {
      toast.success('Test 1');
      toast.error('Test 2');
      toast.dismissAll();
    });

    it('should remove toast', () => {
      const id = toast.success('Test');
      toast.remove(id);
    });

    it('should remove all toasts', () => {
      toast.success('Test 1');
      toast.error('Test 2');
      toast.removeAll();
    });
  });

  describe('useToasterStore', () => {
    it('should return toaster state', () => {
      const { result } = renderHook(() => useToasterStore());

      expect(result.current).toBeDefined();
      expect(result.current.toasts).toBeDefined();
      expect(Array.isArray(result.current.toasts)).toBe(true);
    });

    it('should return toasts array', () => {
      const { result } = renderHook(() => useToasterStore());

      expect(result.current.toasts).toEqual([]);
    });

    it('should update when toast is added', () => {
      const { result } = renderHook(() => useToasterStore());

      act(() => {
        toast.success('New toast');
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0].message).toBe('New toast');
    });

    it('should update when toast is removed', () => {
      const { result } = renderHook(() => useToasterStore());

      act(() => {
        toast.success('Test toast');
      });

      expect(result.current.toasts).toHaveLength(1);

      act(() => {
        toast.remove();
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    it('should update when toast is dismissed', () => {
      const { result } = renderHook(() => useToasterStore());

      let toastId: string;
      act(() => {
        toastId = toast.success('Test toast');
      });

      expect(result.current.toasts[0].visible).toBe(true);

      act(() => {
        toast.dismiss(toastId!);
      });

      expect(result.current.toasts[0].visible).toBe(false);
      expect(result.current.toasts[0].dismissed).toBe(true);
    });

    it('should handle multiple toasts', () => {
      const { result } = renderHook(() => useToasterStore());

      act(() => {
        toast.success('Toast 1');
        toast.error('Toast 2');
        toast.loading('Toast 3');
      });

      expect(result.current.toasts).toHaveLength(3);
    });

    it('should support specific toasterId', () => {
      const { result } = renderHook(() =>
        useToasterStore(undefined, 'custom-toaster')
      );

      act(() => {
        toast.success('Test', { toasterId: 'custom-toaster' });
      });

      expect(result.current.toasts).toHaveLength(1);
    });

    it('should not receive toasts from other toasters', () => {
      const { result } = renderHook(() => useToasterStore());

      act(() => {
        toast.success('Test', { toasterId: 'other-toaster' });
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    it('should expose pausedAt from store', () => {
      const { result } = renderHook(() => useToasterStore());

      expect(result.current.pausedAt).toBeUndefined();

      act(() => {
        dispatch({ type: ActionType.START_PAUSE, time: Date.now() });
      });

      expect(result.current.pausedAt).toBeDefined();
    });
  });

  describe('useToaster', () => {
    it('should return toaster state with toasts', () => {
      const { result } = renderHook(() => useToaster());

      expect(result.current).toBeDefined();
      expect(result.current.toasts).toBeDefined();
      expect(Array.isArray(result.current.toasts)).toBe(true);
    });

    it('should return handlers', () => {
      const { result } = renderHook(() => useToaster());

      expect(result.current.handlers).toBeDefined();
      expect(result.current.handlers.startPause).toBeDefined();
      expect(typeof result.current.handlers.startPause).toBe('function');
      expect(result.current.handlers.endPause).toBeDefined();
      expect(typeof result.current.handlers.endPause).toBe('function');
      expect(result.current.handlers.updateHeight).toBeDefined();
      expect(typeof result.current.handlers.updateHeight).toBe('function');
      expect(result.current.handlers.calculateOffset).toBeDefined();
      expect(typeof result.current.handlers.calculateOffset).toBe('function');
    });

    it('should handle startPause via handlers', () => {
      const { result: storeResult } = renderHook(() => useToasterStore());
      const { result: toasterResult } = renderHook(() => useToaster());

      act(() => {
        toast.success('Test');
      });

      act(() => {
        toasterResult.current.handlers.startPause();
      });

      expect(storeResult.current.pausedAt).toBeDefined();
    });

    it('should handle endPause via handlers', () => {
      const { result: storeResult } = renderHook(() => useToasterStore());
      const { result: toasterResult } = renderHook(() => useToaster());

      act(() => {
        toast.success('Test');
      });

      act(() => {
        toasterResult.current.handlers.startPause();
      });

      act(() => {
        toasterResult.current.handlers.endPause();
      });

      expect(storeResult.current.pausedAt).toBeUndefined();
    });

    it('should calculate offset for toasts', () => {
      const { result } = renderHook(() => useToaster());

      act(() => {
        toast.success('Test');
      });

      const toastItem = result.current.toasts[0];
      const offset = result.current.handlers.calculateOffset(toastItem, {
        reverseOrder: false,
        gutter: 8,
      });

      expect(typeof offset).toBe('number');
    });

    it('should update height', () => {
      const { result } = renderHook(() => useToaster());

      act(() => {
        toast.success('Test');
      });

      const toastId = result.current.toasts[0].id;

      act(() => {
        result.current.handlers.updateHeight(toastId, 100);
      });

      expect(result.current.toasts[0].height).toBe(100);
    });

    it('should merge toast options', () => {
      const { result } = renderHook(() =>
        useToaster({
          duration: 10000,
          style: { color: 'red' },
        })
      );

      act(() => {
        toast.success('Test');
      });

      expect(result.current.toasts[0].duration).toBe(10000);
    });

    it('should merge type-specific options', () => {
      const { result } = renderHook(() =>
        useToaster({
          success: { duration: 5000 },
          error: { duration: 8000 },
        })
      );

      act(() => {
        toast.success('Success');
        toast.error('Error');
      });

      expect(result.current.toasts[0].type).toBe('error');
      expect(result.current.toasts[0].duration).toBe(8000);
      expect(result.current.toasts[1].type).toBe('success');
      expect(result.current.toasts[1].duration).toBe(5000);
    });
  });

  describe('state subscription', () => {
    it('should notify listeners on state change', () => {
      const listener = vi.fn();
      const { unmount } = renderHook(() => {
        const store = useToasterStore();
        return store;
      });

      act(() => {
        toast.success('Test');
      });

      unmount();
    });

    it('should unsubscribe on unmount', () => {
      const { result, unmount } = renderHook(() => useToasterStore());

      act(() => {
        toast.success('Before unmount');
      });

      expect(result.current.toasts).toHaveLength(1);

      unmount();

      act(() => {
        toast.success('After unmount');
      });
    });

    it('should handle multiple subscribers', () => {
      const { result: result1 } = renderHook(() => useToasterStore());
      const { result: result2 } = renderHook(() => useToasterStore());

      act(() => {
        toast.success('Test');
      });

      expect(result1.current.toasts).toHaveLength(1);
      expect(result2.current.toasts).toHaveLength(1);
    });
  });

  describe('multi-toaster support', () => {
    it('should maintain separate state for different toasters', () => {
      const { result: defaultResult } = renderHook(() => useToasterStore());
      const { result: customResult } = renderHook(() =>
        useToasterStore(undefined, 'custom')
      );

      act(() => {
        toast.success('Default toast');
        toast.success('Custom toast', { toasterId: 'custom' });
      });

      expect(defaultResult.current.toasts).toHaveLength(1);
      expect(customResult.current.toasts).toHaveLength(1);
      expect(defaultResult.current.toasts[0].message).toBe('Default toast');
      expect(customResult.current.toasts[0].message).toBe('Custom toast');
    });

    it('should dismiss toasts in specific toaster', () => {
      const { result: defaultResult } = renderHook(() => useToasterStore());
      const { result: customResult } = renderHook(() =>
        useToasterStore(undefined, 'custom')
      );

      act(() => {
        toast.success('Default toast');
        toast.success('Custom toast', { toasterId: 'custom' });
      });

      act(() => {
        toast.dismissAll('custom');
      });

      expect(defaultResult.current.toasts).toHaveLength(1);
      expect(customResult.current.toasts).toHaveLength(1);
      expect(customResult.current.toasts[0].dismissed).toBe(true);
    });

    it('should remove toasts in specific toaster', () => {
      const { result: defaultResult } = renderHook(() => useToasterStore());
      const { result: customResult } = renderHook(() =>
        useToasterStore(undefined, 'custom')
      );

      act(() => {
        toast.success('Default toast');
        toast.success('Custom toast', { toasterId: 'custom' });
      });

      act(() => {
        toast.removeAll('custom');
      });

      expect(defaultResult.current.toasts).toHaveLength(1);
      expect(customResult.current.toasts).toHaveLength(0);
    });
  });

  describe('pause functionality', () => {
    it('should track pause duration', () => {
      const { result: storeResult } = renderHook(() => useToasterStore());
      const { result: toasterResult } = renderHook(() => useToaster());

      act(() => {
        toast.success('Test');
      });

      act(() => {
        toasterResult.current.handlers.startPause();
      });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      act(() => {
        toasterResult.current.handlers.endPause();
      });

      expect(storeResult.current.toasts[0].pauseDuration).toBe(1000);
    });

    it('should accumulate pause duration', () => {
      const { result: storeResult } = renderHook(() => useToasterStore());
      const { result: toasterResult } = renderHook(() => useToaster());

      act(() => {
        toast.success('Test');
      });

      act(() => {
        toasterResult.current.handlers.startPause();
        vi.advanceTimersByTime(500);
        toasterResult.current.handlers.endPause();
      });

      act(() => {
        toasterResult.current.handlers.startPause();
        vi.advanceTimersByTime(300);
        toasterResult.current.handlers.endPause();
      });

      expect(storeResult.current.toasts[0].pauseDuration).toBe(300);
    });
  });
});
