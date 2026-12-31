'use strict';

async function openHandModel(assetBase) {
  // 只在主动开启手势后加载。也可由部署者自托管这些资源。
  const base = new URL(assetBase || 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/');
  const model = assetBase
    ? new URL('hand_landmarker.task', base).href
    : 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  const { FilesetResolver, HandLandmarker } = await import(new URL('vision_bundle.mjs', base).href);
  const files = await FilesetResolver.forVisionTasks(new URL('wasm', base).href);
  return HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: model, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: 0.48,
    minHandPresenceConfidence: 0.48,
    minTrackingConfidence: 0.48,
  });
}
