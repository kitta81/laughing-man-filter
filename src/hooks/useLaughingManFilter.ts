import { useEffect, useRef, useState, type RefObject } from 'react';
import { drawLaughingManLogo } from '../components/laughingManLogo';
import {
  cameraErrorMessage,
  computeOverlayPlacement,
  isCameraSupported,
  placementToPercent,
  rotationAngle,
  validateGifFile,
} from '../domain/logic';
import type { CameraStatus, FaceBox, FrameSize } from '../domain/types';
import { createMediaPipeFaceDetector, type FaceDetectorAdapter } from '../lib/faceDetector';

export interface UseLaughingManFilterOptions {
  /** テスト用の差し替え口。既定は MediaPipe 実装。 */
  createDetector?: () => Promise<FaceDetectorAdapter>;
  /** テスト用の差し替え口。既定は navigator.mediaDevices.getUserMedia。 */
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
}

interface StageRefs {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  gifLayerRef: RefObject<HTMLDivElement | null>;
}

/**
 * カメラ開始・顔検出ループ・ロゴ/GIF重ね表示を担うフック。
 * 映像・GIFともブラウザ内でのみ扱い、どこにも送信・保存しない。
 * GIFは localStorage に保存せずセッション内（Object URL）のみで保持する。
 */
export function useLaughingManFilter(
  { videoRef, canvasRef, gifLayerRef }: StageRefs,
  options: UseLaughingManFilterOptions = {},
) {
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [faceCount, setFaceCount] = useState(0);
  const [gifUrl, setGifUrl] = useState<string | null>(null);
  const [gifName, setGifName] = useState<string | null>(null);
  const [gifError, setGifError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<FaceDetectorAdapter | null>(null);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const gifUrlRef = useRef<string | null>(null);
  const faceCountRef = useRef(0);

  function syncGifImages(faces: FaceBox[], frame: FrameSize) {
    const layer = gifLayerRef.current;
    if (!layer) return;
    const url = gifUrlRef.current;
    if (!url) {
      layer.replaceChildren();
      return;
    }
    while (layer.childElementCount < faces.length) {
      const img = document.createElement('img');
      img.alt = '';
      img.style.position = 'absolute';
      img.style.aspectRatio = '1';
      img.style.objectFit = 'contain';
      img.style.pointerEvents = 'none';
      layer.appendChild(img);
    }
    while (layer.childElementCount > faces.length) {
      layer.lastElementChild?.remove();
    }
    faces.forEach((face, index) => {
      const img = layer.children[index] as HTMLImageElement;
      if (img.getAttribute('src') !== url) img.setAttribute('src', url);
      const percent = placementToPercent(computeOverlayPlacement(face), frame);
      img.style.left = `${percent.left}%`;
      img.style.top = `${percent.top}%`;
      img.style.width = `${percent.width}%`;
    });
  }

  function tick(timestamp: number) {
    if (!runningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const detector = detectorRef.current;
    if (video && canvas && detector && video.videoWidth > 0) {
      const frame: FrameSize = { width: video.videoWidth, height: video.videoHeight };
      if (canvas.width !== frame.width || canvas.height !== frame.height) {
        canvas.width = frame.width;
        canvas.height = frame.height;
      }
      const faces = detector.detect(video, timestamp);
      if (faces.length !== faceCountRef.current) {
        faceCountRef.current = faces.length;
        setFaceCount(faces.length);
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, frame.width, frame.height);
        if (!gifUrlRef.current) {
          for (const face of faces) {
            const placement = computeOverlayPlacement(face);
            // 映像は鏡像表示のため、ロゴも左右反転した位置に描く
            drawLaughingManLogo(
              ctx,
              { ...placement, x: frame.width - placement.x - placement.size },
              rotationAngle(timestamp),
            );
          }
        }
      }
      syncGifImages(faces, frame);
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function teardown() {
    runningRef.current = false;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    detectorRef.current?.close();
    detectorRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    gifLayerRef.current?.replaceChildren();
    faceCountRef.current = 0;
  }

  async function start() {
    if (runningRef.current || status === 'starting') return;
    const getUserMedia =
      options.getUserMedia ??
      (isCameraSupported(navigator)
        ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        : null);
    if (!getUserMedia) {
      setStatus('error');
      setError(
        'このブラウザはカメラ（getUserMedia）に対応していません。対応ブラウザで開いてください。',
      );
      return;
    }
    setStatus('starting');
    setError(null);
    let phase: 'camera' | 'detector' = 'camera';
    try {
      const stream = await getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      phase = 'detector';
      const createDetector = options.createDetector ?? createMediaPipeFaceDetector;
      detectorRef.current = await createDetector();
      runningRef.current = true;
      setStatus('running');
      rafRef.current = requestAnimationFrame(tick);
    } catch (caught) {
      teardown();
      setFaceCount(0);
      setStatus('error');
      setError(
        phase === 'detector'
          ? '顔検出モデルを読み込めませんでした。ネットワーク接続を確認して、もう一度お試しください。'
          : cameraErrorMessage(caught instanceof Error ? caught.name : ''),
      );
    }
  }

  function stop() {
    teardown();
    setFaceCount(0);
    setStatus('idle');
    setError(null);
  }

  function setGifFile(file: File) {
    const problem = validateGifFile(file);
    if (problem) {
      setGifError(problem);
      return;
    }
    if (gifUrlRef.current) URL.revokeObjectURL(gifUrlRef.current);
    const url = URL.createObjectURL(file);
    gifUrlRef.current = url;
    setGifUrl(url);
    setGifName(file.name);
    setGifError(null);
  }

  function clearGif() {
    if (gifUrlRef.current) URL.revokeObjectURL(gifUrlRef.current);
    gifUrlRef.current = null;
    setGifUrl(null);
    setGifName(null);
    setGifError(null);
    gifLayerRef.current?.replaceChildren();
  }

  useEffect(() => {
    return () => {
      teardown();
      if (gifUrlRef.current) URL.revokeObjectURL(gifUrlRef.current);
    };
    // teardown は ref のみ触るため初回マウント時の登録でよい
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    status,
    error,
    faceCount,
    gifUrl,
    gifName,
    gifError,
    start,
    stop,
    setGifFile,
    clearGif,
  };
}
