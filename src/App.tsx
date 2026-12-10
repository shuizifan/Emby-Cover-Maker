import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { PreviewCanvas } from './components/PreviewCanvas';
import { SimplePanel } from './components/panels/SimplePanel';
import { TAB_ORDER } from './types';
import { Toolbar } from './components/Toolbar';
import { TopMenuBar } from './components/TopMenuBar';
import { requestFont } from './fonts/loadFonts';
import { fontFamilyOf, getFontsVersion, subscribeFonts } from './fonts/registry';
import { useStore } from './store/useStore';

const Tabs = lazy(() => import('./components/Tabs'));

/** 按需加载标题当前用到的字体（切换字体 / 字重 / 用户字体清单到达时触发） */
function useTitleFonts() {
  const fontsVersion = useSyncExternalStore(subscribeFonts, getFontsVersion);
  const cnFont = useStore((s) => (s.showText ? `${s.cn.weight} 16px ${fontFamilyOf(s.cn.fontId)}` : ''));
  const enFont = useStore((s) => (s.showText ? `${s.en.weight} 16px ${fontFamilyOf(s.en.fontId)}` : ''));
  const cnText = useStore((s) => s.cn.text);
  const enText = useStore((s) => s.en.upper ? s.en.text.toUpperCase() : s.en.text);
  useEffect(() => {
    if (cnFont) requestFont(cnFont, cnText);
    if (enFont) requestFont(enFont, enText);
  }, [cnFont, enFont, cnText, enText, fontsVersion]);
}

export default function App() {
  const simple = useStore((s) => s.uiMode === 'simple');
  const uiTheme = useStore((s) => s.uiTheme);
  const ambientGlow = useStore((s) => s.ambientGlow);
  const c1 = useStore((s) => s.bgFill.c1);
  const c2 = useStore((s) => (s.bgFill.mode === 'solid' ? s.bgFill.c1 : s.bgFill.c2));
  useTitleFonts();

  // 明暗主题同步
  useEffect(() => {
    const root = document.documentElement;
    const mql = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const resolved = uiTheme === 'system' ? (mql.matches ? 'light' : 'dark') : uiTheme;
      root.dataset.theme = resolved;
    };
    apply();
    if (uiTheme === 'system') {
      mql.addEventListener('change', apply);
      return () => mql.removeEventListener('change', apply);
    }
  }, [uiTheme]);

  // 动态流光底幕色相与当前封面背景色同步
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--ambient-c1', c1);
    root.style.setProperty('--ambient-c2', c2);
  }, [c1, c2]);

  // 全局工作台键盘快捷键（输入框聚焦时不拦截）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || document.querySelector('.glass-popover') || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        ((e.code === 'Space' && !!target.closest('button, a, summary')) ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const s = useStore.getState();
      if (s.exportBusy || (e.repeat && e.code === 'Space')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        s.togglePreviewPlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        s.stepPreviewFrame(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        s.stepPreviewFrame(1);
      } else if (s.uiMode === 'pro' && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        s.setField('showGuides', !s.showGuides);
      } else if (s.uiMode === 'pro' && e.key >= '1' && e.key <= '7') {
        const tab = TAB_ORDER[Number(e.key) - 1];
        if (tab) s.setField('activeTab', tab);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <div className={`liquid-ambient ${ambientGlow ? '' : 'is-muted'}`} aria-hidden="true" />
      <div className="app-shell">
        <TopMenuBar />
        <main className="workspace-grid">
          <section className="stage-column" aria-label="实时预览舞台区">
            <PreviewCanvas />
            <Toolbar />
          </section>
          {simple ? <SimplePanel /> : (
            <Suspense fallback={<aside className="inspector-shell" aria-busy="true" />}>
              <Tabs />
            </Suspense>
          )}
        </main>
      </div>
    </>
  );
}
