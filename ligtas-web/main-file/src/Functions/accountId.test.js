import { copyTextToClipboard, shortenFirebaseUid } from './accountId.js';

test('shortens only long Firebase UIDs and preserves short readable IDs', () => {
  expect(shortenFirebaseUid('7EEmxk2SgHez8A3h7OfT297')).toBe('7EEmxk2S…');
  expect(shortenFirebaseUid('USR0042')).toBe('USR0042');
  expect(shortenFirebaseUid('')).toBe('');
});

test('copies the full identifier through the browser clipboard API', async () => {
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

  await expect(copyTextToClipboard('7EEmxk2SgHez8A3h7OfT297')).resolves.toBe(true);
  expect(writeText).toHaveBeenCalledWith('7EEmxk2SgHez8A3h7OfT297');
});
