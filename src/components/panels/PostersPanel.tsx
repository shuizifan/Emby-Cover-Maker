// ============================================================
//  面板：海报（核心素材面板）
//  · 支持拖拽图片直传 / 批量上传 / 一键生成内置示例海报 / 随机打乱 / 全部清空
//  · 槽位支持点击上传、悬停一键替换或删除、拖拽互换位置
//  · 支持调节海报圆角与立体落影（专业模式）
// ============================================================
import { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { selectFillState, useStore } from '../../store/useStore';
import { filesToPosters, fileToPoster } from '../../utils/imageLoad';
import { AngleDial } from '../AngleDial';
import { Collapsible, GlassCard, HelpText, Slider, SliderNum, Toggle } from '../controls';
import { IconShuffle, IconSparkles, IconTrash, IconUpload } from '../icons';

export function PostersPanel() {
  const cols = useStore((s) => s.cols);
  const columns = useStore((s) => s.columns);
  const postersByCol = useStore((s) => s.postersByCol);
  const posterRadius = useStore((s) => s.posterRadius);
  const posterShadow = useStore((s) => s.posterShadow);

  const setField = useStore((s) => s.setField);
  const uploadToSlot = useStore((s) => s.uploadToSlot);
  const uploadBatch = useStore((s) => s.uploadBatch);
  const fillDemoPosters = useStore((s) => s.fillDemoPosters);
  const removePoster = useStore((s) => s.removePoster);
  const swapPosters = useStore((s) => s.swapPosters);
  const shufflePosters = useStore((s) => s.shufflePosters);
  const clearAllPosters = useStore((s) => s.clearAllPosters);
  const setPosterShadow = useStore((s) => s.setPosterShadow);
  const pro = useStore((s) => s.uiMode === 'pro');

  const batchRef = useRef<HTMLInputElement>(null);
  const singleRef = useRef<HTMLInputElement>(null);
  const singleTarget = useRef<number>(-1);
  const [note, setNote] = useState<string>('');
  const [dropOver, setDropOver] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  const bases: number[] = [];
  for (let c = 0, acc = 0; c < cols; c++) {
    bases.push(acc);
    acc += columns[c]?.count ?? 0;
  }
  const { total: totalSlots, filled, missing, complete } = useStore(useShallow(selectFillState));
  const fillPct = totalSlots > 0 ? Math.round((filled / totalSlots) * 100) : 0;

  const onBatch = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const list = Array.from(files);
    if (batchRef.current) batchRef.current.value = '';
    setNote(`正在解码 ${list.length} 个文件…`);
    const { posters, failed, skipped } = await filesToPosters(list);
    const overflow = uploadBatch(posters);
    const parts = [`已填入 ${posters.length - overflow} 张`];
    if (overflow > 0) parts.push(`溢出忽略 ${overflow} 张（槽位已满）`);
    if (failed.length > 0) {
      const names = failed.slice(0, 3).join('、') + (failed.length > 3 ? ' 等' : '');
      parts.push(`${failed.length} 张读取失败（${names}）`);
    }
    if (skipped > 0) parts.push(`跳过 ${skipped} 个非图片文件`);
    setNote(parts.join('，'));
  };

  const onSingle = async (file: File | undefined) => {
    const target = singleTarget.current;
    singleTarget.current = -1;
    if (singleRef.current) singleRef.current.value = '';
    if (!file || target < 0) return;
    try {
      uploadToSlot(target, await fileToPoster(file));
    } catch (err) {
      setNote(err instanceof Error ? err.message : String(err));
    }
  };

  const openSinglePicker = (globalIndex: number) => {
    singleTarget.current = globalIndex;
    singleRef.current?.click();
  };

  const onFillDemos = async () => {
    if (demoBusy) return;
    setDemoBusy(true);
    try {
      const added = await fillDemoPosters(complete);
      setNote(complete ? `已刷新全套 ${added} 张内置电影示例海报` : `已自动补齐 ${added} 张示例海报，现在可直接导出 GIF`);
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="panel">
      {/* 顶部拖拽与批量操作卡 */}
      <div
        className={`poster-dropzone ${dropOver ? 'is-over' : ''}`}
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer.types).includes('Files')) {
            e.preventDefault();
            setDropOver(true);
          }
        }}
        onDragLeave={() => setDropOver(false)}
        onDrop={(e) => {
          if (Array.from(e.dataTransfer.types).includes('Files')) {
            e.preventDefault();
            setDropOver(false);
            void onBatch(e.dataTransfer.files);
          }
        }}
      >
        <div className="fill-progress-wrap">
          <div className="fill-progress-head">
            <span className={`fill-indicator ${missing === 0 ? 'is-ok' : 'is-warn'}`}>
              {missing === 0 ? `✓ 全部就绪（${filled}/${totalSlots} 张）` : `已上传 ${filled} / ${totalSlots} 张`}
              {missing > 0 && <em> · 还差 {missing} 张可导出</em>}
            </span>
            <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>{fillPct}%</span>
          </div>
          <div className="fill-progress-track">
            <div
              className={`fill-progress-bar ${missing === 0 ? 'is-ok' : ''}`}
              style={{ width: `${fillPct}%` }}
            />
          </div>
        </div>

        <div className="posters-actions-row">
          <button type="button" className="btn btn-primary" onClick={() => batchRef.current?.click()}>
            <IconUpload size={14} />
            <span>批量上传</span>
          </button>
          <button type="button" className="btn btn-soft" onClick={onFillDemos} disabled={demoBusy}>
            <IconSparkles size={14} />
            <span>{demoBusy ? '生成中…' : complete ? '换一批示例' : '填满示例'}</span>
          </button>
          {filled >= 2 && (
            <button type="button" className="btn btn-soft" onClick={shufflePosters} title="随机打乱已上传海报的位置">
              <IconShuffle size={14} />
              <span>打乱</span>
            </button>
          )}
          {filled > 0 && (
            <button
              type="button"
              className="btn btn-ghost danger"
              onClick={() => {
                clearAllPosters();
                setNote('');
              }}
              title="清空全部海报槽位"
            >
              <IconTrash size={13} />
              <span>清空</span>
            </button>
          )}
        </div>
        {note ? (
          <HelpText>{note}</HelpText>
        ) : (
          <HelpText>支持把本地电影海报直接拖进此处或左侧预览舞台；已填槽位之间可拖拽交换顺序。</HelpText>
        )}
      </div>

      {/* 海报圆角与投影样式 */}
      <GlassCard>
        <Slider label="海报圆角" value={posterRadius} min={0} max={28} onChange={(v) => setField('posterRadius', v)} suffix="px" />
        {pro && (
          <>
            <Toggle label="启用海报立体投影" checked={posterShadow.enabled} onChange={(enabled) => setPosterShadow({ enabled })} />
            {posterShadow.enabled && (
              <Collapsible title="投影细节调节" defaultOpen>
                <AngleDial label="落影方向角度" angle={posterShadow.angle} onChange={(angle) => setPosterShadow({ angle })} />
                <SliderNum
                  label="不透明度"
                  value={posterShadow.opacity}
                  min={0}
                  max={100}
                  onChange={(opacity) => setPosterShadow({ opacity })}
                  suffix="%"
                />
                <SliderNum
                  label="偏移距离"
                  value={posterShadow.distance}
                  min={0}
                  max={30}
                  onChange={(distance) => setPosterShadow({ distance })}
                  suffix="px"
                />
                <SliderNum
                  label="模糊半径"
                  value={posterShadow.blur}
                  min={0}
                  max={40}
                  onChange={(blur) => setPosterShadow({ blur })}
                  suffix="px"
                />
                <SliderNum
                  label="扩散范围"
                  value={posterShadow.spread}
                  min={0}
                  max={16}
                  onChange={(spread) => setPosterShadow({ spread })}
                  suffix="px"
                />
              </Collapsible>
            )}
          </>
        )}
      </GlassCard>

      <input ref={batchRef} type="file" accept="image/*" multiple hidden onChange={(e) => onBatch(e.target.files)} />
      <input ref={singleRef} type="file" accept="image/*" hidden onChange={(e) => onSingle(e.target.files?.[0])} />

      {/* 按列分组海报槽位网格 */}
      <div className="poster-columns">
        {Array.from({ length: cols }).map((_, c) => {
          const count = columns[c]?.count ?? 0;
          const arr = postersByCol[c] ?? [];
          const colFilled = arr.filter(Boolean).length;
          return (
            <GlassCard key={c}>
              <div className="poster-col-title">
                <strong>列 {c + 1}</strong>
                <span>
                  已填 {colFilled} / {count} 张
                </span>
              </div>
              <div className="poster-slot-grid">
                {Array.from({ length: count }).map((__, i) => {
                  const globalIndex = bases[c] + i;
                  const poster = arr[i];
                  return (
                    <PosterSlot
                      key={i}
                      globalIndex={globalIndex}
                      number={globalIndex + 1}
                      src={poster?.thumbUrl ?? null}
                      onOpen={() => openSinglePicker(globalIndex)}
                      onDelete={() => removePoster(globalIndex)}
                      onSwap={(from) => swapPosters(from, globalIndex)}
                    />
                  );
                })}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}

interface SlotProps {
  globalIndex: number;
  number: number;
  src: string | null;
  onOpen: () => void;
  onDelete: () => void;
  onSwap: (fromIndex: number) => void;
}

function PosterSlot({ globalIndex, number, src, onOpen, onDelete, onSwap }: SlotProps) {
  const [dragOver, setDragOver] = useState(false);
  return (
    <div
      className={`poster-slot ${src ? 'is-filled' : 'is-empty'} ${dragOver ? 'is-drop' : ''}`}
      draggable={!!src}
      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(globalIndex))}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const raw = e.dataTransfer.getData('text/plain');
        if (!raw) return;
        const from = Number(raw);
        if (!Number.isNaN(from) && from !== globalIndex) onSwap(from);
      }}
      onClick={() => {
        if (!src) onOpen();
      }}
      title={src ? `槽位 #${number}（拖拽到其它槽位互换）` : `槽位 #${number}（点击上传海报）`}
    >
      {src ? (
        <>
          <img src={src} alt={`海报 ${number}`} draggable={false} />
          <span className="slot-badge-num">#{number}</span>
          <div className="slot-actions">
            <button
              type="button"
              className="slot-action-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              title="替换此海报"
            >
              ↻
            </button>
            <button
              type="button"
              className="slot-action-btn is-del"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="移除此海报"
            >
              ×
            </button>
          </div>
        </>
      ) : (
        <span className="slot-empty-hint">
          <em>+</em>
          #{number}
        </span>
      )}
    </div>
  );
}
