// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { useAccess } from '../auth/client';
import { useTheme } from '../state/theme';
import LandingPage from './LandingPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from '../App';

let reduced = false;
let change: (() => void) | undefined;
let notify: IntersectionObserverCallback | undefined;
const observe = vi.fn(),
  unobserve = vi.fn(),
  disconnect = vi.fn();
beforeEach(() => {
  useAccess.setState({ status: 'anonymous', token: null });
  reduced = false;
  change = undefined;
  notify = undefined;
  observe.mockClear();
  unobserve.mockClear();
  disconnect.mockClear();
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return reduced;
    },
    addEventListener: (_: string, fn: () => void) => {
      change = fn;
    },
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(fn: IntersectionObserverCallback) {
        notify = fn;
      }
      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;
    },
  );
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 1),
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function show() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

it('offers real auth destinations, anchored sections and an explicit illustrative preview without account requests', () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  show();
  expect(screen.getByRole('link', { name: 'Sign up' }).getAttribute('href')).toBe('/auth/register');
  expect(screen.getAllByRole('link', { name: 'Sign in' })[0]?.getAttribute('href')).toBe(
    '/auth/login',
  );
  expect(screen.getByRole('link', { name: /Create your account/ }).getAttribute('href')).toBe(
    '/auth/register',
  );
  expect(screen.getByRole('link', { name: 'Privacy' }).getAttribute('href')).toBe('/privacy');
  expect(screen.getByText(/Illustrative product preview/)).toBeTruthy();
  expect(screen.getByRole('link', { name: /Explore the platform/ }).getAttribute('href')).toBe(
    '#platform',
  );
  expect(fetcher).not.toHaveBeenCalled();
});
it('pauses/resumes decorative motion and leaves account theme preferences unchanged', () => {
  useTheme.getState().setTheme('light');
  show();
  expect(document.querySelector('.folio-landing')?.getAttribute('data-theme')).toBe('dark');
  expect(useTheme.getState().theme).toBe('light');
  expect(document.documentElement.style.scrollBehavior).toBe('smooth');
  fireEvent.click(screen.getByRole('button', { name: 'Pause animations' }));
  expect(document.querySelector('.folio-landing')?.getAttribute('data-motion')).toBe('paused');
  expect(document.documentElement.style.scrollBehavior).toBe('auto');
  fireEvent.click(screen.getByRole('button', { name: 'Resume animations' }));
  expect(document.querySelector('.folio-landing')?.getAttribute('data-motion')).toBe('playing');
  expect(useTheme.getState().theme).toBe('light');
});
it('respects system reduced motion and preference changes without hiding content', () => {
  reduced = true;
  show();
  expect(
    screen
      .getByRole('button', { name: 'Motion disabled by your system preference' })
      .hasAttribute('disabled'),
  ).toBe(true);
  expect(document.querySelectorAll('[data-reveal]:not(.is-visible)')).toHaveLength(0);
  expect(observe).not.toHaveBeenCalled();
  act(() => {
    reduced = false;
    change?.();
  });
  expect(document.querySelector('.folio-landing')?.getAttribute('data-motion')).toBe('playing');
  expect(observe).toHaveBeenCalled();
});
it('reveals intersecting content once and disconnects observers/restores page state on navigation', () => {
  const previousTitle = document.title,
    previousScroll = document.documentElement.style.scrollBehavior;
  const view = show();
  const target = document.querySelector('[data-reveal]')!;
  act(() =>
    notify?.(
      [{ target, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    ),
  );
  expect(target.classList.contains('is-visible')).toBe(true);
  expect(unobserve).toHaveBeenCalledWith(target);
  expect(document.title).toContain('Folio');
  view.unmount();
  expect(disconnect).toHaveBeenCalled();
  expect(document.title).toBe(previousTitle);
  expect(document.documentElement.style.scrollBehavior).toBe(previousScroll);
});
it('gives signed-in visitors a direct owned-dashboard entry without exposing any portfolio data', () => {
  useAccess.setState({ status: 'authenticated', token: 'unit-test-only' });
  show();
  expect(screen.getByRole('link', { name: /Open dashboard/ }).getAttribute('href')).toBe(
    '/dashboard',
  );
  expect(screen.queryByRole('link', { name: 'Sign up' })).toBeNull();
  expect(screen.getByText(/Your account shows your actual data/)).toBeTruthy();
});
it('connects the public root, app logo and real sign-in screen while keeping the landing outside the app shell', async () => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={['/missing']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('link', { name: 'Folio home' }));
  await screen.findByRole('heading', { name: /Every investment/ });
  expect(document.querySelector('.sidebar')).toBeNull();
  fireEvent.click(screen.getAllByRole('link', { name: 'Sign in' })[0]!);
  await screen.findByRole('heading', { name: 'Sign in to your account' });
  fireEvent.click(screen.getByRole('link', { name: 'Folio home' }));
  await screen.findByRole('heading', { name: /Every investment/ });
});
