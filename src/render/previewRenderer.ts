import type { RenderState } from '../types';
import { drawBackground } from './background';
import { drawMovingPosters, render } from './renderFrame';
import { drawTextOverlay } from './textOverlay';

export function createPreviewRenderer(ctx: CanvasRenderingContext2D) {
  const background = document.createElement('canvas').getContext('2d');
  const titles = document.createElement('canvas').getContext('2d');
  let cached: RenderState | null = null;

  return (scene: RenderState, time: number) => {
    const canvas = ctx.canvas;
    if (canvas.width !== scene.width) canvas.width = scene.width;
    if (canvas.height !== scene.height) canvas.height = scene.height;
    if (!background || !titles) {
      render(ctx, scene, time);
      return;
    }
    if (cached !== scene) {
      for (const layer of [background, titles]) {
        if (layer.canvas.width !== scene.width) layer.canvas.width = scene.width;
        if (layer.canvas.height !== scene.height) layer.canvas.height = scene.height;
        layer.clearRect(0, 0, scene.width, scene.height);
      }
      drawBackground(background, scene);
      drawTextOverlay(titles, scene);
      cached = scene;
    }
    ctx.clearRect(0, 0, scene.width, scene.height);
    ctx.drawImage(background.canvas, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    drawMovingPosters(ctx, scene, time);
    ctx.drawImage(titles.canvas, 0, 0);
  };
}
