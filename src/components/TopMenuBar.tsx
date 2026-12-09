// ============================================================
//  顶部悬浮液态玻璃菜单栏（品牌胶囊 + 三大下拉菜单 + 模式/主题 + 快捷导出）
//  · 灵感预设：8 款完整封面方案一键套用
//  · 方案与素材：上传海报、示例海报、导入/导出外观 JSON、清空与重置
//  · 舞台与视图：自适应 / 1:1 原寸 / Emby 实景、参考线、画布直拖与流光背景
// ============================================================
import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { frameCount } from '../export/frameMath';
import { SCENE_PRESETS } from '../presets/scenePresets';
import { selectFillState, useStore } from '../store/useStore';
import type { StageViewMode } from '../types';
import { filesToPosters } from '../utils/imageLoad';
import {
  IconCheck,
  IconChevronDown,
  IconExport,
  IconEye,
  IconMenuFolder,
  IconPosters,
  IconShuffle,
  IconSparkles,
  IconTrash,
  IconUpload,
} from './icons';
import { ModeToggle } from './ModeToggle';
import { ThemeToggle } from './ThemeToggle';

type MenuKey = 'presets' | 'project' | 'view' | null;

export function TopMenuBar() {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const barRef = useRef<HTMLElement>(null);
  const batchInputRef = useRef<HTMLInputElement>(null);
  const importLookRef = useRef<HTMLInputElement>(null);

  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const fps = useStore((s) => s.fps);
  const duration = useStore((s) => s.duration);
  const stageView = useStore((s) => s.stageView);
  const showGuides = useStore((s) => s.showGuides);
  const dragTitles = useStore((s) => s.dragTitles);
  const showPivot = useStore((s) => s.showPivot);
  const ambientGlow = useStore((s) => s.ambientGlow);
  const exportBusy = useStore((s) => s.exportBusy);
  const exportProgress = useStore((s) => s.exportProgress);

  const setField = useStore((s) => s.setField);
  const applyLook = useStore((s) => s.applyLook);
  const getLook = useStore((s) => s.getLook);
  const uploadBatch = useStore((s) => s.uploadBatch);
  const fillDemoPosters = useStore((s) => s.fillDemoPosters);
  const shufflePosters = useStore((s) => s.shufflePosters);
  const clearAllPosters = useStore((s) => s.clearAllPosters);
  const resetAll = useStore((s) => s.resetAll);
  const runExport = useStore((s) => s.runExport);

  const { total, filled, complete } = useStore(useShallow(selectFillState));
  const frames = frameCount(duration, fps);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  const toggleMenu = (key: Exclude<MenuKey, null>) => {
    setOpenMenu((cur) => (cur === key ? null : key));
  };

  const onExportLook = () => {
    const blob = new Blob([JSON.stringify(getLook(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emby-cover-look-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    setOpenMenu(null);
  };

  const onImportLook = async (file: File | undefined) => {
    if (importLookRef.current) importLookRef.current.value = '';
    if (!file) return;
    try {
      applyLook(JSON.parse(await file.text()));
      setOpenMenu(null);
    } catch (err) {
      alert(`外观文件导入失败：${err instanceof SyntaxError ? '不是有效的 JSON' : err instanceof Error ? err.message : String(err)}`);
    }
  };

  const onBatchUpload = async (files: FileList | null) => {
    if (batchInputRef.current) batchInputRef.current.value = '';
    if (!files || !files.length) return;
    const { posters } = await filesToPosters(files);
    uploadBatch(posters);
    setField('activeTab', 'posters');
    setOpenMenu(null);
  };

  const setView = (v: StageViewMode) => {
    setField('stageView', v);
    setOpenMenu(null);
  };

  return (
    <>
      <header className="top-glass-bar glass-surface" ref={barRef}>
        <div className="brand-cluster">
          <div className="brand-logo-wrap">
            <img className="app-logo" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={34} height={34} />
          </div>
          <div className="brand-titles">
            <div className="brand-title-row">
              <h1>Emby Cover Maker</h1>
              <span className="spec-badge">
                {width}×{height} · {fps}fps · {frames}帧
              </span>
            </div>
            <p className="brand-subtitle">海报斜播动态封面工作台 · 纯本地无缝 GIF 合成</p>
          </div>
        </div>

        {/* 中央三大液态玻璃下拉菜单 */}
        <nav className="menu-bar-center" aria-label="主工具菜单">
          {/* 1. 灵感预设菜单 */}
          <div className="menu-dropdown-wrap">
            <button
              type="button"
              className={`glass-menu-trigger ${openMenu === 'presets' ? 'is-open' : ''}`}
              onClick={() => toggleMenu('presets')}
              aria-expanded={openMenu === 'presets'}
            >
              <IconSparkles size={14} />
              <span>灵感预设</span>
              <IconChevronDown size={13} className="chev-icon" />
            </button>
            {openMenu === 'presets' && (
              <div className="glass-popover is-wide" role="menu">
                <div className="popover-section-label">一键套用主题风格（配色 · 字体 · 装饰 · 投影）</div>
                <div className="preset-grid">
                  {SCENE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="preset-card"
                      onClick={() => {
                        applyLook(preset.look);
                        setOpenMenu(null);
                      }}
                    >
                      <span className="preset-swatch" style={{ background: preset.preview }} />
                      <span className="preset-meta">
                        <strong>{preset.name}</strong>
                        <span>{preset.subtitle}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. 方案与素材菜单 */}
          <div className="menu-dropdown-wrap">
            <button
              type="button"
              className={`glass-menu-trigger ${openMenu === 'project' ? 'is-open' : ''}`}
              onClick={() => toggleMenu('project')}
              aria-expanded={openMenu === 'project'}
            >
              <IconMenuFolder size={14} />
              <span>方案与素材</span>
              <IconChevronDown size={13} className="chev-icon" />
            </button>
            {openMenu === 'project' && (
              <div className="glass-popover" role="menu">
                <div className="popover-section-label">海报素材</div>
                <button
                  type="button"
                  className="popover-item"
                  onClick={() => batchInputRef.current?.click()}
                >
                  <span className="popover-item-left">
                    <IconUpload size={14} />
                    <span>批量上传海报图片…</span>
                  </span>
                  <span className="popover-kbd">{filled}/{total}</span>
                </button>
                <button
                  type="button"
                  className="popover-item"
                  onClick={async () => {
                    await fillDemoPosters(complete);
                    setOpenMenu(null);
                  }}
                >
                  <span className="popover-item-left">
                    <IconSparkles size={14} />
                    <span>{complete ? '换一批内置示例海报' : '一键填满示例海报'}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="popover-item"
                  disabled={filled < 2}
                  onClick={() => {
                    shufflePosters();
                    setOpenMenu(null);
                  }}
                >
                  <span className="popover-item-left">
                    <IconShuffle size={14} />
                    <span>随机打乱已传海报</span>
                  </span>
                </button>

                <div className="popover-divider" />
                <div className="popover-section-label">外观预设配置</div>
                <button
                  type="button"
                  className="popover-item"
                  onClick={() => importLookRef.current?.click()}
                >
                  <span className="popover-item-left">
                    <IconMenuFolder size={14} />
                    <span>导入外观方案 (.json)…</span>
                  </span>
                </button>
                <button type="button" className="popover-item" onClick={onExportLook}>
                  <span className="popover-item-left">
                    <IconExport size={14} />
                    <span>导出当前外观 (.json)</span>
                  </span>
                </button>

                <div className="popover-divider" />
                <button
                  type="button"
                  className="popover-item is-danger"
                  disabled={filled === 0 || exportBusy}
                  onClick={() => {
                    clearAllPosters();
                    setOpenMenu(null);
                  }}
                >
                  <span className="popover-item-left">
                    <IconTrash size={14} />
                    <span>清空全部已传海报</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="popover-item is-danger"
                  disabled={exportBusy}
                  onClick={() => {
                    setOpenMenu(null);
                    setConfirmReset(true);
                  }}
                >
                  <span className="popover-item-left">
                    <IconTrash size={14} />
                    <span>恢复出厂默认设置…</span>
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* 3. 舞台与视图菜单 */}
          <div className="menu-dropdown-wrap">
            <button
              type="button"
              className={`glass-menu-trigger ${openMenu === 'view' ? 'is-open' : ''}`}
              onClick={() => toggleMenu('view')}
              aria-expanded={openMenu === 'view'}
            >
              <IconEye size={14} />
              <span>舞台视图</span>
              <IconChevronDown size={13} className="chev-icon" />
            </button>
            {openMenu === 'view' && (
              <div className="glass-popover align-right" role="menu">
                <div className="popover-section-label">预览舞台模式</div>
                <button type="button" className="popover-item" onClick={() => setView('fit')}>
                  <span>自适应放大舞台</span>
                  {stageView === 'fit' && <IconCheck size={14} />}
                </button>
                <button type="button" className="popover-item" onClick={() => setView('actual')}>
                  <span>1:1 原始像素尺寸</span>
                  {stageView === 'actual' && <IconCheck size={14} />}
                </button>
                <button type="button" className="popover-item" onClick={() => setView('emby')}>
                  <span>Emby 媒体库实景预览</span>
                  {stageView === 'emby' && <IconCheck size={14} />}
                </button>

                <div className="popover-divider" />
                <div className="popover-section-label">画布交互与氛围</div>
                <button
                  type="button"
                  className="popover-item"
                  onClick={() => setField('showGuides', !showGuides)}
                >
                  <span>显示构图参考线与文字边界</span>
                  {showGuides ? <IconCheck size={14} /> : <span className="popover-kbd">G</span>}
                </button>
                <button
                  type="button"
                  className="popover-item"
                  onClick={() => setField('dragTitles', !dragTitles)}
                >
                  <span>画布直接拖动中英标题</span>
                  {dragTitles && <IconCheck size={14} />}
                </button>
                <button
                  type="button"
                  className="popover-item"
                  onClick={() => setField('showPivot', !showPivot)}
                >
                  <span>画布直接拖动旋转轴心</span>
                  {showPivot && <IconCheck size={14} />}
                </button>
                <button
                  type="button"
                  className="popover-item"
                  onClick={() => setField('ambientGlow', !ambientGlow)}
                >
                  <span>动态流光色彩环境背景</span>
                  {ambientGlow && <IconCheck size={14} />}
                </button>
              </div>
            )}
          </div>
        </nav>

        <input
          ref={batchInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => onBatchUpload(e.target.files)}
        />
        <input
          ref={importLookRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => onImportLook(e.target.files?.[0])}
        />

        {/* 右侧：繁简切换 / 明暗切换 / 智能主行动按钮 */}
        <div className="top-bar-right">
          <ModeToggle />
          <ThemeToggle />
          {complete || exportBusy ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={runExport}
              disabled={!complete || exportBusy}
              title="立即合成并导出 GIF"
            >
              <IconExport size={14} />
              <span>{exportBusy ? `导出 ${Math.round(exportProgress * 100)}%` : '导出 GIF'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => setField('activeTab', 'posters')}
              title="槽位填满后即可导出 GIF，点击前往上传或一键填入示例海报"
            >
              <IconPosters size={14} />
              <span>上传海报 ({filled}/{total})</span>
            </button>
          )}
        </div>
      </header>

      {/* 液态玻璃确认重置弹窗 */}
      {confirmReset && (
        <div className="glass-modal-backdrop" onClick={() => setConfirmReset(false)}>
          <div
            className="glass-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="reset-dialog-title">恢复出厂默认设置？</h3>
            <p>
              这会将背景、标题、布局与动画参数全部重置为默认状态，并清空当前已上传的海报与背景图片（界面明暗主题与简易/专业模式将保留）。
            </p>
            <div className="glass-modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
                取消
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  resetAll();
                  setConfirmReset(false);
                }}
              >
                确认恢复默认
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
