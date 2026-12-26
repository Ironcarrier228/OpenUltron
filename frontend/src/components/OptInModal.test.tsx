import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  joined: false,
  fetchIdentity: vi.fn(),
  savePreference: vi.fn(),
  setOptIn: vi.fn(),
}));
vi.mock('../lib/store', () => ({
  useAppStore: (selector: (state: Record<string, unknown>) => unknown) => selector({
    setOptIn: mocks.setOptIn,
    optInDisplayName: '',
    optInEmail: '',
    optInEnabled: mocks.joined,
  }),
}));
vi.mock('../lib/analytics', () => ({
  fetchAnalyticsIdentity: mocks.fetchIdentity,
  saveAnalyticsPreference: mocks.savePreference,
}));

import { OptInModal } from './OptInModal';

beforeEach(() => {
  mocks.joined = false;
  vi.clearAllMocks();
});

describe('existing sharing modal', () => {
  it('offers explicit analytics actions without a checkbox or side effects on render', () => {
    const html = renderToStaticMarkup(<OptInModal onClose={vi.fn()} />);
    expect(html).not.toContain('type="checkbox"');
    expect(html).toContain('Включить аналитику и войти в рейтинг');
    expect(html).toContain('Только рейтинг');
    expect(html).toContain('Только аналитика');
    expect(html).toContain('Продолжить без общего доступа');
    expect(html).toContain('Поделитесь своей экономией');
    expect(html).toContain('Ваше имя и экономия видны всем');
    expect(mocks.savePreference).not.toHaveBeenCalled();
    expect(mocks.setOptIn).not.toHaveBeenCalled();
  });

  it('allows existing leaderboard members to change analytics independently', () => {
    mocks.joined = true;
    const html = renderToStaticMarkup(<OptInModal onClose={vi.fn()} />);
    expect(html).toContain('Включить аналитику');
    expect(html).toContain('Прекратить обновления в рейтинге');
    expect(mocks.savePreference).not.toHaveBeenCalled();
  });
});
