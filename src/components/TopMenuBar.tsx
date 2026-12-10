import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { IconChevronDown, IconMenuFolder, IconSparkles } from './icons';
import { ModeToggle } from './ModeToggle';
import { ScenePresets } from './ScenePresets';
import { ThemeToggle } from './ThemeToggle';

export function TopMenuBar() {
  const [openMenu, setOpenMenu] = useState<'project' | 'presets' | null>(null);
  const nav = useRef<HTMLElement>(null);
  const importLookRef = useRef<HTMLInputElement>(null);
  const pro = useStore((s) => s.uiMode === 'pro');
  const busy = useStore((s) => s.exportBusy);
  const ambient = useStore((s) => s.ambientGlow);
  const { setField, applyLook, getLook, resetAll } = useStore.getState();

  useEffect(() => {
    if (!openMenu) return;
    const closeOutside = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      nav.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
      setOpenMenu(null);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', escape);
    };
  }, [openMenu]);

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
      alert(
        `外观文件导入失败：${err instanceof SyntaxError ? '不是有效的 JSON' : err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  return (
    <header className="top-glass-bar glass-surface">
      <div className="brand-cluster">
        <img className="app-logo" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={34} height={34} />
        <h1>Emby Cover Maker</h1>
      </div>
      <nav ref={nav} className="menu-bar-center" aria-label="方案">
        {pro && (
          <div className="menu-dropdown-wrap">
            <button
              className="glass-menu-trigger"
              aria-expanded={openMenu === 'presets'}
              onClick={() => setOpenMenu(openMenu === 'presets' ? null : 'presets')}
            >
              <IconSparkles size={15} /> 风格 <IconChevronDown size={12} />
            </button>
            {openMenu === 'presets' && (
              <div className="glass-popover is-wide">
                <ScenePresets onPick={() => setOpenMenu(null)} />
              </div>
            )}
          </div>
        )}
        <div className="menu-dropdown-wrap">
          <button
            className="glass-menu-trigger"
            aria-expanded={openMenu === 'project'}
            onClick={() => setOpenMenu(openMenu === 'project' ? null : 'project')}
          >
            <IconMenuFolder size={15} /> 方案 <IconChevronDown size={12} />
          </button>
          {openMenu === 'project' && (
            <div className="glass-popover project-menu">
              <button className="popover-item" onClick={() => importLookRef.current?.click()}>
                导入外观
              </button>
              <button className="popover-item" onClick={onExportLook}>
                导出外观
              </button>
              <button className="popover-item" aria-pressed={ambient} onClick={() => setField('ambientGlow', !ambient)}>
                环境光 <span>{ambient ? '开' : '关'}</span>
              </button>
              <div className="popover-divider" />
              <button
                className="popover-item is-danger"
                disabled={busy}
                onClick={() => {
                  setOpenMenu(null);
                  if (window.confirm('清空所有图片并恢复默认参数？')) resetAll();
                }}
              >
                重置封面
              </button>
            </div>
          )}
        </div>
      </nav>
      <input
        ref={importLookRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => void onImportLook(e.target.files?.[0])}
      />
      <div className="top-bar-right">
        <ModeToggle />
        <ThemeToggle />
      </div>
    </header>
  );
}
