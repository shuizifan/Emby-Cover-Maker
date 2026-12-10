// ============================================================
//  轻量预览时钟广播：让播控坞的进度条与帧数读数直接更新 DOM，
//  不在 20~25fps 循环中触发 React 组件重渲染。
// ============================================================

export interface PreviewTick {
  frame: number;
  total: number;
  t: number;
}

type TickListener = (tick: PreviewTick) => void;

let currentTick: PreviewTick = { frame: 0, total: 260, t: 0 };
const listeners = new Set<TickListener>();

export function getPreviewTick(): PreviewTick {
  return currentTick;
}

export function publishPreviewTick(frame: number, total: number, t: number): void {
  currentTick = { frame, total, t };
  listeners.forEach((fn) => fn(currentTick));
}

export function subscribePreviewTick(fn: TickListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
