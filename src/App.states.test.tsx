import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { useLaughingManFilter } from './hooks/useLaughingManFilter';

vi.mock('./hooks/useLaughingManFilter', () => ({
  useLaughingManFilter: vi.fn(),
}));

const mocked = vi.mocked(useLaughingManFilter);

function baseState() {
  return {
    status: 'idle' as const,
    error: null,
    faceCount: 0,
    gifUrl: null,
    gifName: null,
    gifError: null,
    start: vi.fn(async () => undefined),
    stop: vi.fn(),
    setGifFile: vi.fn(),
    clearGif: vi.fn(),
  };
}

describe('App の状態表示', () => {
  it('検出中は顔数と停止ボタンを表示し、停止できる', async () => {
    const state = { ...baseState(), status: 'running' as const, faceCount: 3 };
    mocked.mockReturnValue(state);
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText('検出中：顔 3 人')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'カメラを停止' }));
    expect(state.stop).toHaveBeenCalledTimes(1);
  });

  it('開始中は準備中の表示で開始ボタンが無効になる', () => {
    mocked.mockReturnValue({ ...baseState(), status: 'starting' as const });
    render(<App />);
    expect(screen.getByText(/準備しています/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'カメラを開始中…' })).toBeDisabled();
  });
});
