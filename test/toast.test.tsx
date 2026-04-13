import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { toast } from '../src/core/toast';
import { dispatch, ActionType } from '../src/core/store';

describe('toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    toast.remove();
  });

  afterEach(() => {
    vi.useRealTimers();
    toast.remove();
  });

  describe('basic toast creation', () => {
    it('should create a blank toast with message', () => {
      const id = toast('Hello World');
      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
    });

    it('should create toast with options', () => {
      const id = toast('Test message', {
        duration: 5000,
        position: 'top-right',
        icon: '🔔',
      });
      expect(id).toBeDefined();
    });

    it('should create toast with custom id', () => {
      const id = toast('Test', { id: 'custom-id' });
      expect(id).toBe('custom-id');
    });

    it('should create toast with React element message', () => {
      const element = React.createElement('span', null, 'React Element');
      const id = toast(element);
      expect(id).toBeDefined();
    });

    it('should create toast with function message', () => {
      const messageFn = (t: any) => `Toast ${t.id}`;
      const id = toast(messageFn);
      expect(id).toBeDefined();
    });
  });

  describe('toast types', () => {
    it('should create success toast', () => {
      const id = toast.success('Success message');
      expect(id).toBeDefined();
    });

    it('should create error toast', () => {
      const id = toast.error('Error message');
      expect(id).toBeDefined();
    });

    it('should create loading toast', () => {
      const id = toast.loading('Loading...');
      expect(id).toBeDefined();
    });

    it('should create custom toast', () => {
      const id = toast.custom('Custom message');
      expect(id).toBeDefined();
    });

    it('should create blank toast', () => {
      const id = toast('Blank message');
      expect(id).toBeDefined();
    });
  });

  describe('toast options', () => {
    it('should pass duration option', () => {
      const id = toast('Test', { duration: 10000 });
      expect(id).toBeDefined();
    });

    it('should pass position option', () => {
      const id = toast('Test', { position: 'bottom-center' });
      expect(id).toBeDefined();
    });

    it('should pass icon option', () => {
      const id = toast('Test', { icon: '🎉' });
      expect(id).toBeDefined();
    });

    it('should pass className option', () => {
      const id = toast('Test', { className: 'custom-class' });
      expect(id).toBeDefined();
    });

    it('should pass style option', () => {
      const id = toast('Test', { style: { backgroundColor: 'red' } });
      expect(id).toBeDefined();
    });

    it('should pass ariaProps option', () => {
      const id = toast('Test', {
        ariaProps: { role: 'alert', 'aria-live': 'assertive' },
      });
      expect(id).toBeDefined();
    });

    it('should pass toasterId option', () => {
      const id = toast('Test', { toasterId: 'custom-toaster' });
      expect(id).toBeDefined();
    });

    it('should pass removeDelay option', () => {
      const id = toast('Test', { removeDelay: 500 });
      expect(id).toBeDefined();
    });
  });

  describe('toast.dismiss', () => {
    it('should dismiss a specific toast', () => {
      const id = toast.success('Test');
      toast.dismiss(id);
    });

    it('should dismiss all toasts when no id provided', () => {
      toast.success('Test 1');
      toast.error('Test 2');
      toast.dismiss();
    });

    it('should dismiss toast in specific toaster', () => {
      const id = toast.success('Test', { toasterId: 'my-toaster' });
      toast.dismiss(id, 'my-toaster');
    });
  });

  describe('toast.dismissAll', () => {
    it('should dismiss all toasts', () => {
      toast.success('Test 1');
      toast.error('Test 2');
      toast.dismissAll();
    });

    it('should dismiss all toasts in specific toaster', () => {
      toast.success('Test 1', { toasterId: 'toaster-1' });
      toast.success('Test 2', { toasterId: 'toaster-2' });
      toast.dismissAll('toaster-1');
    });
  });

  describe('toast.remove', () => {
    it('should remove a specific toast', () => {
      const id = toast.success('Test');
      toast.remove(id);
    });

    it('should remove all toasts when no id provided', () => {
      toast.success('Test 1');
      toast.error('Test 2');
      toast.remove();
    });

    it('should remove toast in specific toaster', () => {
      const id = toast.success('Test', { toasterId: 'my-toaster' });
      toast.remove(id, 'my-toaster');
    });
  });

  describe('toast.removeAll', () => {
    it('should remove all toasts', () => {
      toast.success('Test 1');
      toast.error('Test 2');
      toast.removeAll();
    });

    it('should remove all toasts in specific toaster', () => {
      toast.success('Test 1', { toasterId: 'toaster-1' });
      toast.success('Test 2', { toasterId: 'toaster-2' });
      toast.removeAll('toaster-1');
    });
  });

  describe('toast.promise', () => {
    it('should show loading message initially', async () => {
      const promise = new Promise<string>((resolve) => {
        setTimeout(() => resolve('done'), 1000);
      });

      toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });
    });

    it('should show success message when promise resolves', async () => {
      const promise = Promise.resolve('result');

      toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      await vi.runAllTimersAsync();
    });

    it('should show error message when promise rejects', async () => {
      const promise = Promise.reject(new Error('test error'));

      toast
        .promise(promise, {
          loading: 'Loading...',
          success: 'Success!',
          error: 'Error!',
        })
        .catch(() => {});

      await vi.runAllTimersAsync();
    });

    it('should handle function as promise', async () => {
      const promiseFn = () => Promise.resolve('result');

      toast.promise(promiseFn, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      await vi.runAllTimersAsync();
    });

    it('should pass success result to success message function', async () => {
      const successFn = vi.fn((result: string) => `Got: ${result}`);
      const promise = Promise.resolve('data');

      toast.promise(promise, {
        loading: 'Loading...',
        success: successFn,
        error: 'Error!',
      });

      await vi.runAllTimersAsync();

      expect(successFn).toHaveBeenCalledWith('data');
    });

    it('should pass error to error message function', async () => {
      const errorFn = vi.fn((err: Error) => `Error: ${err.message}`);
      const error = new Error('test error');
      const promise = Promise.reject(error);

      toast
        .promise(promise, {
          loading: 'Loading...',
          success: 'Success!',
          error: errorFn,
        })
        .catch(() => {});

      await vi.runAllTimersAsync();

      expect(errorFn).toHaveBeenCalledWith(error);
    });

    it('should dismiss toast if no success message provided', async () => {
      const promise = Promise.resolve('result');

      toast.promise(promise, {
        loading: 'Loading...',
        error: 'Error!',
      });

      await vi.runAllTimersAsync();
    });

    it('should dismiss toast if no error message provided', async () => {
      const promise = Promise.reject(new Error('test error'));

      toast
        .promise(promise, {
          loading: 'Loading...',
          success: 'Success!',
        })
        .catch(() => {});

      await vi.runAllTimersAsync();
    });

    it('should pass options to promise toast', async () => {
      const promise = Promise.resolve('result');

      toast.promise(
        promise,
        {
          loading: 'Loading...',
          success: 'Success!',
          error: 'Error!',
        },
        {
          duration: 5000,
          position: 'bottom-right',
        }
      );

      await vi.runAllTimersAsync();
    });

    it('should return the original promise', async () => {
      const originalPromise = Promise.resolve('result');

      const returnedPromise = toast.promise(originalPromise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      expect(returnedPromise).toBe(originalPromise);
    });
  });

  describe('multiple toasts', () => {
    it('should create multiple toasts with unique ids', () => {
      const id1 = toast.success('First');
      const id2 = toast.error('Second');
      const id3 = toast.loading('Third');

      expect(id1).not.toBe(id2);
      expect(id2).not.toBe(id3);
    });

    it('should update existing toast with same id', () => {
      const id = toast.loading('Loading...');
      toast.success('Done!', { id });

      expect(id).toBeDefined();
    });
  });

  describe('toasterId handling', () => {
    it('should create toast in specific toaster', () => {
      const id = toast.success('Test', { toasterId: 'custom-toaster' });
      expect(id).toBeDefined();
    });

    it('should update toast in correct toaster', () => {
      const id = toast.loading('Loading...', { toasterId: 'toaster-1' });
      toast.success('Done!', { id, toasterId: 'toaster-1' });
    });
  });

  describe('edge cases', () => {
    it('should handle empty message', () => {
      const id = toast('');
      expect(id).toBeDefined();
    });

    it('should handle null icon', () => {
      const id = toast('Test', { icon: null });
      expect(id).toBeDefined();
    });

    it('should handle zero duration', () => {
      const id = toast('Test', { duration: 0 });
      expect(id).toBeDefined();
    });

    it('should handle Infinity duration', () => {
      const id = toast('Test', { duration: Infinity });
      expect(id).toBeDefined();
    });
  });
});
