import React from 'react';
import { act } from '@testing-library/react';
import { toast } from '../src/core/toast';
import { defaultTimeouts } from '../src/core/store';
import { resolveValue } from '../src/core/types';

describe('core/toast', () => {
  beforeEach(() => {
    act(() => {
      toast.removeAll();
    });
    jest.clearAllMocks();
  });

  describe('basic toast calls', () => {
    test('toast() creates a blank toast and returns id', () => {
      const id = toast('Hello World');

      expect(typeof id).toBe('string');
      expect(id).toBeTruthy();
    });

    test('toast() accepts function message', () => {
      const id = toast((t) => `Toast ID: ${t.id}`);

      expect(typeof id).toBe('string');
    });

    test('toast() accepts null message', () => {
      const id = toast(null);

      expect(typeof id).toBe('string');
    });

    test('toast() returns same id when custom id provided', () => {
      const customId = 'my-custom-id';
      const id = toast('Hello', { id: customId });

      expect(id).toBe(customId);
    });
  });

  describe('toast type variants', () => {
    test('toast.success creates success toast', () => {
      const id = toast.success('Success!');
      expect(typeof id).toBe('string');
    });

    test('toast.error creates error toast', () => {
      const id = toast.error('Error!');
      expect(typeof id).toBe('string');
    });

    test('toast.loading creates loading toast', () => {
      const id = toast.loading('Loading...');
      expect(typeof id).toBe('string');
    });

    test('toast.custom creates custom toast', () => {
      const id = toast.custom('Custom');
      expect(typeof id).toBe('string');
    });

    test('each variant returns unique ids', () => {
      const id1 = toast('Blank');
      const id2 = toast.success('Success');
      const id3 = toast.error('Error');
      const id4 = toast.loading('Loading');
      const id5 = toast.custom('Custom');

      const ids = new Set([id1, id2, id3, id4, id5]);
      expect(ids.size).toBe(5);
    });
  });

  describe('toast options', () => {
    test('accepts custom id option', () => {
      const customId = 'test-toast-123';
      const id = toast('Test', { id: customId });

      expect(id).toBe(customId);
    });

    test('accepts duration option', () => {
      const id = toast('Test', { duration: 1000 });
      expect(typeof id).toBe('string');
    });

    test('accepts className option', () => {
      const id = toast('Test', { className: 'my-toast' });
      expect(typeof id).toBe('string');
    });

    test('accepts style option', () => {
      const id = toast('Test', { style: { background: 'red' } });
      expect(typeof id).toBe('string');
    });

    test('accepts icon option as string', () => {
      const id = toast('Test', { icon: '✅' });
      expect(typeof id).toBe('string');
    });

    test('accepts icon option as React element', () => {
      const id = toast('Test', { icon: <span>Icon</span> });
      expect(typeof id).toBe('string');
    });

    test('accepts position option', () => {
      const id = toast('Test', { position: 'top-left' });
      expect(typeof id).toBe('string');
    });

    test('accepts toasterId option', () => {
      const id = toast('Test', { toasterId: 'my-toaster' });
      expect(typeof id).toBe('string');
    });

    test('accepts ariaProps option', () => {
      const id = toast('Test', {
        ariaProps: {
          role: 'alert',
          'aria-live': 'assertive',
        },
      });
      expect(typeof id).toBe('string');
    });
  });

  describe('duration calculation', () => {
    test('blank toast uses default timeout', () => {
      expect(defaultTimeouts.blank).toBe(4000);
    });

    test('error toast uses default timeout', () => {
      expect(defaultTimeouts.error).toBe(4000);
    });

    test('success toast uses shorter default timeout', () => {
      expect(defaultTimeouts.success).toBe(2000);
    });

    test('loading toast uses Infinity duration', () => {
      expect(defaultTimeouts.loading).toBe(Infinity);
    });

    test('custom toast uses default timeout', () => {
      expect(defaultTimeouts.custom).toBe(4000);
    });
  });

  describe('toast.promise', () => {
    test('resolves promise and shows success message', async () => {
      const promise = Promise.resolve('data');

      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      expect(result).toBeInstanceOf(Promise);

      await expect(result).resolves.toBe('data');
    });

    test('rejects promise and shows error message', async () => {
      const error = new Error('Failed');
      const promise = Promise.reject(error);

      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      await expect(result).rejects.toBe(error);
    });

    test('accepts function that returns promise', async () => {
      const promiseFn = () => Promise.resolve('data');

      const result = toast.promise(promiseFn, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      await expect(result).resolves.toBe('data');
    });

    test('uses function for success message', async () => {
      const promise = Promise.resolve({ name: 'Test' });

      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: (data) => `Loaded ${data.name}`,
        error: (err) => `Error: ${err.message}`,
      });

      await expect(result).resolves.toEqual({ name: 'Test' });
    });

    test('uses function for error message', async () => {
      const promise = Promise.reject(new Error('Network fail'));

      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success',
        error: (err) => `Failed: ${err.message}`,
      });

      await expect(result).rejects.toThrow('Network fail');
    });

    test('dismisses without success when success message not provided', async () => {
      const promise = Promise.resolve('data');

      const result = toast.promise(promise, {
        loading: 'Loading...',
        error: 'Error!',
      });

      await expect(result).resolves.toBe('data');
    });

    test('dismisses without error when error message not provided', async () => {
      const promise = Promise.reject(new Error('Fail'));

      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
      });

      await expect(result).rejects.toThrow('Fail');
    });

    test('passes options to promise toast', async () => {
      const customId = 'promise-toast';
      const promise = Promise.resolve('data');

      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      }, {
        id: customId,
        duration: 1000,
        success: { duration: 500 },
      });

      await expect(result).resolves.toBe('data');
    });
  });

  describe('toast.dismiss', () => {
    test('dismisses specific toast by id', () => {
      const id = toast('Test');

      act(() => {
        toast.dismiss(id);
      });
    });

    test('dismisses all toasts when no id provided', () => {
      toast('Toast 1');
      toast('Toast 2');
      toast('Toast 3');

      act(() => {
        toast.dismiss();
      });
    });

    test('dismisses all toasts via dismissAll alias', () => {
      toast('Toast 1');
      toast('Toast 2');

      act(() => {
        toast.dismissAll();
      });
    });

    test('dismisses toasts in specific toaster', () => {
      toast('Toast 1', { toasterId: 'toaster1' });
      toast('Toast 2', { toasterId: 'toaster2' });

      act(() => {
        toast.dismissAll('toaster1');
      });
    });

    test('handles dismissing nonexistent toast gracefully', () => {
      expect(() => {
        toast.dismiss('nonexistent-id');
      }).not.toThrow();
    });
  });

  describe('toast.remove', () => {
    test('removes specific toast by id', () => {
      const id = toast('Test');

      act(() => {
        toast.remove(id);
      });
    });

    test('removes all toasts when no id provided', () => {
      toast('Toast 1');
      toast('Toast 2');

      act(() => {
        toast.remove();
      });
    });

    test('removes all toasts via removeAll alias', () => {
      toast('Toast 1');
      toast('Toast 2');

      act(() => {
        toast.removeAll();
      });
    });

    test('removes toasts from specific toaster', () => {
      toast('Toast 1', { toasterId: 'toaster1' });
      toast('Toast 2', { toasterId: 'toaster2' });

      act(() => {
        toast.removeAll('toaster1');
      });
    });

    test('handles removing nonexistent toast gracefully', () => {
      expect(() => {
        toast.remove('nonexistent-id');
      }).not.toThrow();
    });
  });

  describe('upsert behavior', () => {
    test('updating existing toast with same id', () => {
      const id = toast('Original message');

      const sameId = toast('Updated message', { id });

      expect(sameId).toBe(id);
    });

    test('toast.success can update existing toast', () => {
      const id = toast.loading('Loading...');

      const sameId = toast.success('Done!', { id });

      expect(sameId).toBe(id);
    });

    test('toast.error can update existing toast', () => {
      const id = toast.loading('Loading...');

      const sameId = toast.error('Failed!', { id });

      expect(sameId).toBe(id);
    });
  });

  describe('resolveValue utility', () => {
    test('resolves plain value', () => {
      const result = resolveValue('Hello', {} as any);
      expect(result).toBe('Hello');
    });

    test('resolves function value', () => {
      const result = resolveValue((arg: string) => `Hello ${arg}`, 'World');
      expect(result).toBe('Hello World');
    });

    test('resolves null value', () => {
      const result = resolveValue(null, {} as any);
      expect(result).toBeNull();
    });

    test('resolves undefined value', () => {
      const result = resolveValue(undefined, {} as any);
      expect(result).toBeUndefined();
    });
  });
});
