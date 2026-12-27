// @vitest-environment jsdom
import { afterEach, it, expect } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { RollingNumber, numericDirection } from './RollingNumber';
afterEach(cleanup);
it('compares exact decimal display strings for motion without Number conversion or intermediate values', () => {
  for (const [a, b, result] of [
    ['₹9.99', '₹10.00', 'up'],
    ['₹100.10', '₹99.99', 'down'],
    ['-2.01', '-2.02', 'down'],
    ['-2', '1', 'up'],
    ['1', '-1', 'down'],
    ['1.00', '1', 'none'],
    ['—', '1', 'none'],
    ['9007199254740993', '9007199254740992', 'down'],
    ['1.01', '1.02', 'up'],
  ])
    expect(numericDirection(a!, b!)).toBe(result);
});
it('exposes one exact accessible value with no live-region announcement per tick', () => {
  const view = render(<RollingNumber value="₹100.00" />);
  expect(screen.getByLabelText('₹100.00').getAttribute('aria-live')).toBe('off');
  view.rerender(<RollingNumber value="₹101.05" />);
  expect(screen.getByLabelText('₹101.05')).toBeTruthy();
  expect(view.container.querySelectorAll('.rolling-up').length).toBeGreaterThan(0);
  expect(view.container.querySelector('[aria-hidden="true"]')?.textContent).toBe('');
});
