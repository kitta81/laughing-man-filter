import {
  Alert,
  Button,
  Card,
  Container,
  Group,
  MantineProvider,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useRef } from 'react';
import { useLaughingManFilter } from './hooks/useLaughingManFilter';

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gifLayerRef = useRef<HTMLDivElement>(null);
  const filter = useLaughingManFilter({ videoRef, canvasRef, gifLayerRef });
  const running = filter.status === 'running';
  const starting = filter.status === 'starting';

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="md" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>笑い男フィルター</Title>
            <Text c="dimmed">
              カメラをONにすると、検出した全ての顔に笑い男風ロゴ（自作描画）を重ねて表示します。
              アップロードしたGIF（アニメーションGIF含む）を代わりに重ねることもできます。
              映像もGIFもブラウザ内でのみ処理し、サーバーには送りません。
            </Text>
          </div>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Group wrap="wrap">
                {running ? (
                  <Button color="red" onClick={filter.stop}>
                    カメラを停止
                  </Button>
                ) : (
                  <Button onClick={() => void filter.start()} disabled={starting}>
                    {starting ? 'カメラを開始中…' : 'カメラを開始'}
                  </Button>
                )}
                <Text aria-live="polite">
                  {running
                    ? `検出中：顔 ${filter.faceCount} 人`
                    : starting
                      ? 'カメラと顔検出モデルを準備しています'
                      : 'カメラは停止中です'}
                </Text>
              </Group>

              {filter.error && (
                <Alert color="red" title="カメラを開始できませんでした">
                  {filter.error}
                </Alert>
              )}

              <Group align="flex-end" wrap="wrap">
                <div>
                  <Text size="sm" fw={500} mb={4}>
                    顔に重ねるGIF（任意）
                  </Text>
                  <input
                    type="file"
                    accept="image/gif"
                    aria-label="GIFファイルを選択"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) filter.setGifFile(file);
                      event.target.value = '';
                    }}
                  />
                </div>
                {filter.gifUrl && (
                  <>
                    <img
                      src={filter.gifUrl}
                      alt="選択中のGIFプレビュー"
                      style={{ height: 64, width: 64, objectFit: 'contain' }}
                    />
                    <div>
                      <Text size="sm">{filter.gifName}</Text>
                      <Button variant="default" size="xs" onClick={filter.clearGif}>
                        GIFを解除
                      </Button>
                    </div>
                  </>
                )}
              </Group>
              {filter.gifError && (
                <Alert color="red" title="GIFを使えませんでした">
                  {filter.gifError}
                </Alert>
              )}
              <Text size="sm" c="dimmed">
                GIFは保存されません（この画面を開いている間だけ使えます）。リロードすると消えます。
              </Text>
            </Stack>
          </Card>

          <Card withBorder padding="sm">
            <div style={{ position: 'relative', background: '#111', overflow: 'hidden' }}>
              <video
                ref={videoRef}
                aria-label="カメラ映像"
                muted
                playsInline
                style={{
                  display: 'block',
                  width: '100%',
                  height: 'auto',
                  transform: 'scaleX(-1)',
                }}
              />
              <canvas
                ref={canvasRef}
                aria-label="笑い男ロゴの重ね表示"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                }}
              />
              <div
                ref={gifLayerRef}
                aria-hidden="true"
                style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
              />
            </div>
          </Card>

          <Text size="sm" c="dimmed">
            顔検出はブラウザ内で実行します（MediaPipe FaceDetector）。
            検出用ランタイムとモデルはCDN（jsDelivr／Google）から取得するため、
            その取得リクエストはCDN側に見えますが、カメラ映像や検出結果が送信されることはありません。
            ロゴは公式画像を使わず、このアプリで描画しています。
          </Text>
        </Stack>
      </Container>
    </MantineProvider>
  );
}
