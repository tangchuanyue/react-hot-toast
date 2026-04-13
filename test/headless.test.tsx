import React, { useEffect } from 'react';
import { render, renderHook, act, screen } from '@testing-library/react';
import toast, { useToasterStore, useToaster, resolveValue } from '../src/headless';
import { Toast } from '../src/core/types';

describe('headless mode', () => {
  beforeEach(() => {
    act(() => {
      toast.removeAll();
    });
    jest.clearAllMocks();
  });

  describe('exports', () => {
    test('exports toast as default', () => {
      expect(toast).toBeDefined();
      expect(typeof toast).toBe('function');
    });

    test('exports useToasterStore', () => {
      expect(useToasterStore).toBeDefined();
      expect(typeof useToasterStore).toBe('function');
    });

    test('exports useToaster', () => {
      expect(useToaster).toBeDefined();
      expect(typeof useToaster).toBe('function');
    });

    test('exports resolveValue', () => {
      expect(resolveValue).toBeDefined();
      expect(typeof resolveValue).toBe('function');
    });
  });

  describe('useToasterStore', () => {
    test('returns initial state with empty toasts', () => {
      const { result } = renderHook(() => useToasterStore());

      expect(result.current).toBeDefined();
      expect(result.current.toasts).toEqual([]);
      expect(result.current.pausedAt).toBeUndefined();
      expect(result.current.settings).toBeDefined();
    });

    test('updates when toast is added', () => {
      const { result } = renderHook(() => useToasterStore());

      expect(result.current.toasts).toHaveLength(0);

      act(() => {
        toast('Hello from headless');
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0].message).toBe('Hello from headless');
    });

    test('updates when toast is dismissed', () => {
      const { result } = renderHook(() => useToasterStore());

      let toastId: string;
      act(() => {
        toastId = toast('Test toast');
      });

      expect(result.current.toasts[0].visible).toBe(true);
      expect(result.current.toasts[0].dismissed).toBe(false);

      act(() => {
        toast.dismiss(toastId);
      });

      expect(result.current.toasts[0].visible).toBe(false);
      expect(result.current.toasts[0].dismissed).toBe(true);
    });

    test('updates when toast is removed', () => {
      const { result } = renderHook(() => useToasterStore());

      let toastId: string;
      act(() => {
        toastId = toast('Test toast');
      });

      expect(result.current.toasts).toHaveLength(1);

      act(() => {
        toast.remove(toastId);
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    test('handles multiple toasts', () => {
      const { result } = renderHook(() => useToasterStore());

      act(() => {
        toast('Toast 1');
        toast.success('Toast 2');
        toast.error('Toast 3');
      });

      expect(result.current.toasts).toHaveLength(3);
      expect(result.current.toasts[0].type).toBe('error');
      expect(result.current.toasts[1].type).toBe('success');
      expect(result.current.toasts[2].type).toBe('blank');
    });

    test('respects custom toasterId', () => {
      const { result: defaultResult } = renderHook(() => useToasterStore());
      const { result: customResult } = renderHook(() =>
        useToasterStore({}, 'custom-toaster')
      );

      act(() => {
        toast('Default toaster');
        toast('Custom toaster', { toasterId: 'custom-toaster' });
      });

      expect(defaultResult.current.toasts.length).toBeGreaterThanOrEqual(1);
      expect(customResult.current.toasts).toHaveLength(1);
      expect(customResult.current.toasts[0].message).toBe('Custom toaster');
    });

    test('merges default toast options', () => {
      const { result } = renderHook(() =>
        useToasterStore({
          duration: 5000,
          className: 'custom-class',
          success: {
            duration: 1000,
          },
        })
      );

      act(() => {
        toast('Test toast');
        toast.success('Success toast');
      });

      expect(result.current.toasts[1].duration).toBe(5000);
      expect(result.current.toasts[1].className).toBe('custom-class');
      expect(result.current.toasts[0].duration).toBe(1000);
    });

    test('toast specific options override defaults', () => {
      const { result } = renderHook(() =>
        useToasterStore({
          duration: 5000,
        })
      );

      act(() => {
        toast('Test toast', { duration: 1000 });
      });

      expect(result.current.toasts[0].duration).toBe(1000);
    });
  });

  describe('useToaster', () => {
    test('returns toasts and handlers', () => {
      const { result } = renderHook(() => useToaster());

      expect(result.current.toasts).toBeDefined();
      expect(result.current.handlers).toBeDefined();
      expect(typeof result.current.handlers.startPause).toBe('function');
      expect(typeof result.current.handlers.endPause).toBe('function');
      expect(typeof result.current.handlers.calculateOffset).toBe('function');
    });

    test('returns merged toasts with options', () => {
      const { result } = renderHook(() =>
        useToaster({
          className: 'toaster-class',
        })
      );

      act(() => {
        toast('Test toast');
      });

      expect(result.current.toasts[0].className).toBe('toaster-class');
    });

    test('calculateOffset respects reverseOrder option', () => {
      const { result } = renderHook(() => useToaster());

      act(() => {
        toast('Toast 1');
        toast('Toast 2');
      });

      const toast1 = result.current.toasts[1];
      const offsetNormal = result.current.handlers.calculateOffset(toast1, { reverseOrder: false });
      const offsetReversed = result.current.handlers.calculateOffset(toast1, { reverseOrder: true });

      expect(offsetNormal).toBeDefined();
      expect(offsetReversed).toBeDefined();
    });
  });

  describe('state subscription and notifications', () => {
    test('component re-renders when toast state changes', () => {
      let renderCount = 0;

      const TestComponent = () => {
        renderCount++;
        const { toasts } = useToasterStore();
        return <div data-testid="count">{toasts.length}</div>;
      };

      render(<TestComponent />);

      const initialRenderCount = renderCount;

      act(() => {
        toast('First');
      });

      act(() => {
        toast('Second');
      });

      expect(renderCount).toBeGreaterThan(initialRenderCount);
      expect(screen.getByTestId('count').textContent).toBe('2');
    });

    test('useEffect reacts to toast state changes', () => {
      const effectCallback = jest.fn();

      const TestComponent = () => {
        const { toasts } = useToasterStore();

        useEffect(() => {
          effectCallback(toasts.length);
        }, [toasts.length]);

        return null;
      };

      render(<TestComponent />);

      expect(effectCallback).toHaveBeenLastCalledWith(0);

      act(() => {
        toast('Test');
      });

      expect(effectCallback).toHaveBeenLastCalledWith(1);
    });

    test('multiple components subscribe independently', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      const Component1 = () => {
        const { toasts } = useToasterStore();
        useEffect(() => callback1(toasts.length), [toasts.length]);
        return null;
      };

      const Component2 = () => {
        const { toasts } = useToasterStore();
        useEffect(() => callback2(toasts.length), [toasts.length]);
        return null;
      };

      render(
        <>
          <Component1 />
          <Component2 />
        </>
      );

      act(() => {
        toast('Shared toast');
      });

      expect(callback1).toHaveBeenLastCalledWith(1);
      expect(callback2).toHaveBeenLastCalledWith(1);
    });

    test('unsubscribes when component unmounts', () => {
      const effectCallback = jest.fn();

      const TestComponent = () => {
        const { toasts } = useToasterStore();
        useEffect(() => {
          effectCallback(toasts.length);
        }, [toasts.length]);
        return null;
      };

      const { unmount } = render(<TestComponent />);

      act(() => {
        toast('Before unmount');
      });

      const callsBeforeUnmount = effectCallback.mock.calls.length;
      unmount();

      act(() => {
        toast('After unmount');
      });

      expect(effectCallback.mock.calls.length).toBe(callsBeforeUnmount);
    });
  });

  describe('headless toast operations', () => {
    test('toast types work correctly in headless mode', () => {
      const { result } = renderHook(() => useToasterStore());

      act(() => {
        toast('Blank');
        toast.success('Success');
        toast.error('Error');
        toast.loading('Loading');
        toast.custom('Custom');
      });

      const types = result.current.toasts.map((t) => t.type);
      expect(types).toContain('blank');
      expect(types).toContain('success');
      expect(types).toContain('error');
      expect(types).toContain('loading');
      expect(types).toContain('custom');
    });

    test('toast.promise works in headless mode', async () => {
      const { result } = renderHook(() => useToasterStore());

      const promise = Promise.resolve('data');

      await act(async () => {
        await toast.promise(promise, {
          loading: 'Loading...',
          success: 'Done!',
          error: 'Failed!',
        });
      });

      const messages = result.current.toasts.map((t) => t.message);
      expect(messages).toContain('Done!');
    });

    test('toast updates work in headless mode', () => {
      const { result } = renderHook(() => useToasterStore());

      let toastId: string;
      act(() => {
        toastId = toast.loading('Loading...');
      });

      expect(result.current.toasts[0].message).toBe('Loading...');
      expect(result.current.toasts[0].type).toBe('loading');

      act(() => {
        toast.success('Complete!', { id: toastId });
      });

      expect(result.current.toasts[0].message).toBe('Complete!');
      expect(result.current.toasts[0].type).toBe('success');
    });
  });

  describe('custom headless rendering', () => {
    test('can render toasts custom UI using store', () => {
      const CustomToaster = () => {
        const { toasts } = useToasterStore();
        return (
          <div className="custom-container">
            {toasts.map((toast: Toast) => (
              <div key={toast.id} className={`toast-${toast.type}`}>
                {resolveValue(toast.message, toast)}
              </div>
            ))}
          </div>
        );
      };

      render(<CustomToaster />);

      act(() => {
        toast.success('Custom success');
        toast.error('Custom error');
      });

      const container = document.querySelector('.custom-container');
      expect(container).toBeInTheDocument();
      expect(container?.querySelector('.toast-success')).toBeInTheDocument();
      expect(container?.querySelector('.toast-error')).toBeInTheDocument();
    });
  });
});
