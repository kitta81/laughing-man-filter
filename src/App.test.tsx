import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:gif-url');
  URL.revokeObjectURL = vi.fn();
});

describe('App', () => {
  it('タイトルとカメラ開始ボタン、プライバシー説明を表示する', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: '笑い男フィルター' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'カメラを開始' })).toBeInTheDocument();
    expect(screen.getByText(/サーバーには送りません/)).toBeInTheDocument();
    expect(screen.getByText(/GIFは保存されません/)).toBeInTheDocument();
    expect(screen.getByLabelText('カメラ映像')).toBeInTheDocument();
  });

  it('カメラ未対応ブラウザでは開始時にその旨を表示する', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'カメラを開始' }));
    expect(await screen.findByText(/対応していません/)).toBeInTheDocument();
  });

  it('GIFを選ぶとプレビューが出て、解除できる', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText('GIFファイルを選択');
    await user.upload(input, new File(['gif'], 'face.gif', { type: 'image/gif' }));
    expect(screen.getByAltText('選択中のGIFプレビュー')).toBeInTheDocument();
    expect(screen.getByText('face.gif')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'GIFを解除' }));
    expect(screen.queryByAltText('選択中のGIFプレビュー')).not.toBeInTheDocument();
  });

  it('GIF以外を選ぶと理由を表示する', () => {
    render(<App />);
    const input = screen.getByLabelText('GIFファイルを選択');
    fireEvent.change(input, {
      target: { files: [new File(['png'], 'face.png', { type: 'image/png' })] },
    });
    expect(screen.getByText(/GIFファイル（.gif）を選んでください/)).toBeInTheDocument();
  });
});
