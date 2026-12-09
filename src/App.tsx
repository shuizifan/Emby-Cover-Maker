// ============================================================
//  应用空间外壳：
//  · 动态流光底幕（随当前封面背景色相平滑呼吸折射）
//  · 顶部悬浮液态玻璃菜单栏（TopMenuBar）
//  · 左侧空间预览舞台（PreviewCanvas）+ 底部播控时间轴坞（Toolbar）
//  · 右侧双区悬浮检视器（纵向图标导航坞 + 参数面板 Tabs）
//  · 全局快捷键：Space 播放/暂停，←/→ 逐帧，G 参考线，1~7 切面板
// ============================================================
import { useEffect, useSyncExternalStore } from 'react';
import { PreviewCanvas } from './components/PreviewCanvas';
import { Tabs, TAB_ORDER } from './components/Tabs';
import { Toolbar } from './components/Toolbar';
import { TopMenuBar } from './components/TopMenuBar';
import { requestFont } from './fonts/loadFonts';
import { fontFamilyOf, getFontsVersion, subscribeFonts } from './fonts/registry';
import { useStore } from './store/useStore';

/** 按需加载标题当前用到的字体（切换字体 / 字重 / 用户字体清单到达时触发） */
function useTitleFonts() {
  const fontsVersion = useSyncExternalStore(subscribeFonts, getFontsVersion);
  const cnFont = useStore((s) => (s.showText ? `${s.cn.weight} 16px ${fontFamilyOf(s.cn.fontId)}` : ''));
  const enFont = useStore((s) => (s.showText ? `${s.en.weight} 16px ${fontFamilyOf(s.en.fontId)}` : ''));
  useEffect(() => {
    const { cn, en } = useStore.getState();
    if (cnFont) requestFont(cnFont, cn.text);
    if (enFont) requestFont(enFont, en.upper ? en.text.toUpperCase() : en.text);
  }, [cnFont, enFont, fontsVersion]);
}

export default function App() {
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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const s = useStore.getState();
      if (s.exportBusy) return;

      if (e.code === 'Space') {
        e.preventDefault();
        s.togglePreviewPlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        s.stepPreviewFrame(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        s.stepPreviewFrame(1);
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        s.setField('showGuides', !s.showGuides);
      } else if (e.key >= '1' && e.key <= '7') {
        const tab = TAB_ORDER[Number(e.key) - 1];
        if (tab) s.setField('activeTab', tab);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <div className={`liquid-ambient ${ambientGlow ? '' : 'is-muted'}`} aria-hidden="true">
        <div className="ambient-orb orb-1" />
        <div className="ambient-orb orb-2" />
        <div className="ambient-orb orb-3" />
      </div>

      <div className="app-shell">
        <TopMenuBar />
        <main className="workspace-grid">
          <section className="stage-column" aria-label="实时预览舞台区">
            <PreviewCanvas />
            <Toolbar />
          </section>
          <Tabs />
        </main>
      </div>
    </>
  );
}
