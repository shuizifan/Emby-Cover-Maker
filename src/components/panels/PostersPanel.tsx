import { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { selectFillState, useStore } from '../../store/useStore';
import { importPosters, fileToPoster } from '../../utils/imageLoad';
import { AngleDial } from '../AngleDial';
import { Collapsible, GlassCard, SliderNum, Toggle } from '../controls';
import { IconShuffle, IconSparkles, IconTrash, IconUpload } from '../icons';

export function PostersPanel() {
  const cols = useStore((s) => s.cols);
  const columns = useStore((s) => s.columns);
  const postersByCol = useStore((s) => s.postersByCol);
  const posterShadow = useStore((s) => s.posterShadow);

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
  const hasDemos = postersByCol.slice(0, cols).some((column) => column.some((p) => p?.demo));
  const [showSlots, setShowSlots] = useState(false);
  const fillPct = totalSlots > 0 ? Math.round((filled / totalSlots) * 100) : 0;

  const onBatch = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const list = Array.from(files);
    if (batchRef.current) batchRef.current.value = '';
    setNote(`正在解码 ${list.length} 个文件…`);
    setNote(await importPosters(list, uploadBatch));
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
      setNote(added ? '' : '海报已变更，请重试');
    } catch {
      setNote('示例海报生成失败，请重试');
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
              {filled} / {totalSlots} 张
            </span>
            {missing > 0 && <span>还差 {missing} 张</span>}
          </div>
          <div className="fill-progress-track">
            <div className={`fill-progress-bar ${missing === 0 ? 'is-ok' : ''}`} style={{ width: `${fillPct}%` }} />
          </div>
        </div>

        <div className="posters-actions-row">
          <button
            type="button"
            className="btn btn-soft upload-btn"
            disabled={complete && !hasDemos}
            onClick={() => batchRef.current?.click()}
          >
            <IconUpload size={14} />
            <span>上传海报</span>
          </button>
          <button
            type="button"
            className="btn btn-soft"
            onClick={onFillDemos}
            disabled={demoBusy || (complete && !hasDemos)}
          >
            <IconSparkles size={14} />
            <span>{demoBusy ? '生成中…' : complete ? '换一批示例' : '填入示例'}</span>
          </button>
        </div>
        {note && (
          <div role="status" className="upload-note">
            {note}
          </div>
        )}
      </div>

      {/* 海报圆角与投影样式 */}
      {pro && (
        <GlassCard>
          <Toggle
            label="启用海报立体投影"
            checked={posterShadow.enabled}
            onChange={(enabled) => setPosterShadow({ enabled })}
          />
          {posterShadow.enabled && (
            <Collapsible title="投影细节调节" defaultOpen>
              <AngleDial
                label="落影方向角度"
                angle={posterShadow.angle}
                onChange={(angle) => setPosterShadow({ angle })}
              />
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
        </GlassCard>
      )}

      <input ref={batchRef} type="file" accept="image/*" multiple hidden onChange={(e) => onBatch(e.target.files)} />
      <input ref={singleRef} type="file" accept="image/*" hidden onChange={(e) => onSingle(e.target.files?.[0])} />

      {/* 按列分组海报槽位网格 */}
      {!pro && (
        <button
          type="button"
          className="slots-toggle"
          aria-expanded={showSlots}
          onClick={() => setShowSlots(!showSlots)}
        >
          海报位置 <span aria-hidden="true">{showSlots ? '−' : '+'}</span>
        </button>
      )}
      {(pro || showSlots) && (
        <div className="poster-columns">
          {filled > 0 && (
            <div className="posters-actions-row">
              {filled >= 2 && (
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={shufflePosters}
                  title="随机打乱已上传海报的位置"
                >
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
          )}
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
      )}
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
      title={src ? `海报 ${number}` : `上传海报 ${number}`}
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
        <button type="button" className="slot-empty-hint" aria-label={`上传海报 ${number}`} onClick={onOpen}>
          <em>+</em>#{number}
        </button>
      )}
    </div>
  );
}
