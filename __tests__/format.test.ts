import { formatBytes, savedPercent } from '../src/utils/format';

test('formatBytes', () => {
  expect(formatBytes(512)).toBe('512 B');
  expect(formatBytes(1536)).toBe('1.5 KB');
  expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  expect(formatBytes(250 * 1024 * 1024)).toBe('250 MB');
  expect(formatBytes(-1)).toBe('—');
});

test('savedPercent', () => {
  expect(savedPercent(1000, 380)).toBe(62);
  expect(savedPercent(1000, 1200)).toBe(0);
  expect(savedPercent(0, 0)).toBe(0);
});
