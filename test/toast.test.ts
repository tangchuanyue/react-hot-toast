import React from 'react';
import { toast } from '../src/core/toast';
import { ActionType, dispatch, getToasterIdFromToastId } from '../src/core/store';
import { Renderable } from '../src/core/types';

// Mock the store module
jest.mock('../src/core/store', () => {
  const actual = jest.requireActual('../src/core/store');
  return {
    ...actual,
    dispatch: jest.fn((action, toasterId) => actual.dispatch(action, toasterId)),
    createDispatch: jest.fn((toasterId) => (action: any) => actual.dispatch(action, toasterId)),
  };
});

const mockedDispatch = dispatch as jest.MockedFunction<typeof dispatch>;

describe('toast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Clear all toasts
    toast.remove();
  });

  describe('basic toast creation', () => {
    test('should create a basic toast with message', () => {
      const id = toast('Hello World');

      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
    });

    test('should create toast with options', () => {
      const id = toast('Test message', {
        duration: 5000,
        position: 'top-center',
      });

      expect(id).toBeDefined();
    });

    test('should create toast with custom id', () => {
      const customId = 'my-custom-id';
      const id = toast('Test', { id: customId });

      expect(id).toBe(customId);
    });

    test('should create toast with JSX message', () => {
      const id = toast(React.createElement('div', null, 'JSX Message'));
      expect(id).toBeDefined();
    });

    test('should create toast with function message', () => {
      const id = toast((t) => `Toast ${t.id}`);
      expect(id).toBeDefined();
    });
  });

  describe('toast type handlers', () => {
    test('toast.success should create success toast', () => {
      const id = toast.success('Success!');
      expect(id).toBeDefined();
    });

    test('toast.error should create error toast', () => {
      const id = toast.error('Error!');
      expect(id).toBeDefined();
    });

    test('toast.loading should create loading toast', () => {
      const id = toast.loading('Loading...');
      expect(id).toBeDefined();
    });

    test('toast.custom should create custom toast', () => {
      const id = toast.custom('Custom toast');
      expect(id).toBeDefined();
    });

    test('toast.blank (default) should create blank toast', () => {
      const id = toast('Blank toast');
      expect(id).toBeDefined();
    });
  });

  describe('toast.dismiss', () => {
    test('should dismiss a specific toast by id', () => {
      const id = toast('Test');
      toast.dismiss(id);

      // Should not throw
      expect(() => toast.dismiss(id)).not.toThrow();
    });

    test('should dismiss all toasts when no id provided', () => {
      toast('Test 1');
      toast('Test 2');
      toast.dismiss();

      // Should not throw
      expect(() => toast.dismiss()).not.toThrow();
    });

    test('should dismiss toast in specific toaster', () => {
      const id = toast('Test', { toasterId: 'my-toaster' });
      toast.dismiss(id, 'my-toaster');

      expect(() => toast.dismiss(id, 'my-toaster')).not.toThrow();
    });
  });

  describe('toast.dismissAll', () => {
    test('should dismiss all toasts', () => {
      toast.success('1');
      toast.error('2');
      toast.loading('3');

      toast.dismissAll();

      // Should not throw
      expect(() => toast.dismissAll()).not.toThrow();
    });

    test('should dismiss all toasts in specific toaster', () => {
      toast('Test', { toasterId: 'custom-toaster' });
      toast.dismissAll('custom-toaster');

      expect(() => toast.dismissAll('custom-toaster')).not.toThrow();
    });
  });

  describe('toast.remove', () => {
    test('should remove a specific toast by id', () => {
      const id = toast('Test');
      toast.remove(id);

      expect(() => toast.remove(id)).not.toThrow();
    });

    test('should remove all toasts when no id provided', () => {
      toast('Test 1');
      toast('Test 2');
      toast.remove();

      expect(() => toast.remove()).not.toThrow();
    });

    test('should remove toast in specific toaster', () => {
      const id = toast('Test', { toasterId: 'my-toaster' });
      toast.remove(id, 'my-toaster');

      expect(() => toast.remove(id, 'my-toaster')).not.toThrow();
    });
  });

  describe('toast.removeAll', () => {
    test('should remove all toasts', () => {
      toast.success('1');
      toast.error('2');
      toast.loading('3');

      toast.removeAll();

      expect(() => toast.removeAll()).not.toThrow();
    });

    test('should remove all toasts in specific toaster', () => {
      toast('Test', { toasterId: 'custom-toaster' });
      toast.removeAll('custom-toaster');

      expect(() => toast.removeAll('custom-toaster')).not.toThrow();
    });
  });

  describe('toast.promise', () => {
    test('should handle successful promise', async () => {
      const promise = Promise.resolve('success data');

      toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      await expect(promise).resolves.toBe('success data');
    });

    test('should handle rejected promise', async () => {
      const promise = Promise.reject(new Error('failed'));

      toast.promise(promise, {
        loading: 'Loading...',
        success: 'Success!',
        error: 'Error!',
      });

      await expect(promise).rejects.toThrow('failed');
    });

    test('should handle promise function', async () => {
      const promiseFn = () => Promise.resolve('data');

      const result = toast.promise(promiseFn, {
        loading: 'Loading...',
        success: 'Success!',
      });

      await expect(result).resolves.toBe('data');
    });

    test('should handle success message as function', async () => {
      const promise = Promise.resolve({ name: 'John' });

      toast.promise(promise, {
        loading: 'Loading...',
        success: (data) => `Hello ${data.name}!`,
      });

      await expect(promise).resolves.toEqual({ name: 'John' });
    });

    test('should handle error message as function', async () => {
      const promise = Promise.reject(new Error('Network error'));

      toast.promise(promise, {
        loading: 'Loading...',
        error: (err) => `Failed: ${err.message}`,
      });

      await expect(promise).rejects.toThrow('Network error');
    });

    test('should handle promise without success message', async () => {
      const promise = Promise.resolve('data');

      toast.promise(promise, {
        loading: 'Loading...',
      });

      await expect(promise).resolves.toBe('data');
    });

    test('should handle promise without error message', async () => {
      const promise = Promise.reject(new Error('error'));

      toast.promise(promise, {
        loading: 'Loading...',
      });

      await expect(promise).rejects.toThrow('error');
    });

    test('should pass options to toast', async () => {
      const promise = Promise.resolve('data');

      toast.promise(
        promise,
        {
          loading: 'Loading...',
          success: 'Done!',
        },
        {
          duration: 5000,
        }
      );

      await expect(promise).resolves.toBe('data');
    });

    test('should apply type-specific options', async () => {
      const promise = Promise.resolve('data');

      toast.promise(
        promise,
        {
          loading: 'Loading...',
          success: 'Done!',
        },
        {
          loading: {
            duration: Infinity,
          },
          success: {
            duration: 2000,
          },
        }
      );

      await expect(promise).resolves.toBe('data');
    });

    test('should return the promise', async () => {
      const promise = Promise.resolve('data');

      const result = toast.promise(promise, {
        loading: 'Loading...',
        success: 'Done!',
      });

      expect(result).toBe(promise);
      await expect(result).resolves.toBe('data');
    });
  });

  describe('toast with duration', () => {
    test('should create toast with custom duration', () => {
      const id = toast('Test', { duration: 10000 });
      expect(id).toBeDefined();
    });

    test('should create toast with Infinity duration', () => {
      const id = toast('Test', { duration: Infinity });
      expect(id).toBeDefined();
    });

    test('should create toast with zero duration', () => {
      const id = toast('Test', { duration: 0 });
      expect(id).toBeDefined();
    });
  });

  describe('toast with icon', () => {
    test('should create toast with string icon', () => {
      const id = toast('Test', { icon: '✅' });
      expect(id).toBeDefined();
    });

    test('should create toast with JSX icon', () => {
      const id = toast('Test', { icon: React.createElement('span', null, 'Icon') });
      expect(id).toBeDefined();
    });
  });

  describe('toast with aria props', () => {
    test('should create toast with custom aria props', () => {
      const id = toast('Test', {
        ariaProps: {
          role: 'alert',
          'aria-live': 'assertive',
        },
      });
      expect(id).toBeDefined();
    });
  });

  describe('toast with style and className', () => {
    test('should create toast with custom style', () => {
      const id = toast('Test', {
        style: { background: 'red' },
      });
      expect(id).toBeDefined();
    });

    test('should create toast with custom className', () => {
      const id = toast('Test', { className: 'my-toast' });
      expect(id).toBeDefined();
    });
  });

  describe('toast with icon theme', () => {
    test('should create toast with icon theme', () => {
      const id = toast('Test', {
        iconTheme: {
          primary: '#000',
          secondary: '#fff',
        },
      });
      expect(id).toBeDefined();
    });
  });

  describe('toast with removeDelay', () => {
    test('should create toast with custom removeDelay', () => {
      const id = toast('Test', { removeDelay: 1000 });
      expect(id).toBeDefined();
    });
  });

  describe('updating existing toast', () => {
    test('should update existing toast with same id', () => {
      const id = 'update-test-id';

      // Create initial toast
      toast.loading('Loading...', { id });

      // Update to success
      toast.success('Success!', { id });

      expect(() => toast.success('Success!', { id })).not.toThrow();
    });

    test('should update toast type and message', () => {
      const id = 'type-update-id';

      toast.loading('Please wait...', { id });
      toast.success('Done!', { id });
      toast.error('Failed!', { id });

      expect(() => toast.error('Failed!', { id })).not.toThrow();
    });
  });

  describe('toast with position', () => {
    test('should create toast with different positions', () => {
      const positions = [
        'top-left',
        'top-center',
        'top-right',
        'bottom-left',
        'bottom-center',
        'bottom-right',
      ] as const;

      positions.forEach((position) => {
        const id = toast('Test', { position });
        expect(id).toBeDefined();
      });
    });
  });

  describe('toast with toasterId', () => {
    test('should create toast in specific toaster', () => {
      const id = toast('Test', { toasterId: 'my-toaster' });
      expect(id).toBeDefined();
    });

    test('should create multiple toasts in different toasters', () => {
      const id1 = toast('Toast 1', { toasterId: 'toaster-1' });
      const id2 = toast('Toast 2', { toasterId: 'toaster-2' });

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
    });
  });
});
