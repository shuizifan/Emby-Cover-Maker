// ============================================================
//  面板：背景
//  单一公式化安全渐变入口 + 实时色值胶囊预览 + 7 款色系预设 + 角度快选 + 自定义色盘
// ============================================================
import { useRef } from 'react';
import { fillToCss } from '../../render/fill';
import { useStore } from '../../store/useStore';
import type { BgMood, BgPickerMode, BgPickerState, GradKind } from '../../types';
import { colorsFor, hslToHex, lightnessPair, MOOD } from '../../utils/bgPicker';
import { hexToRgbObj, normalizeHex, rgbObjToHex, rgbToHsl } from '../../utils/color';
import { fileToBackground } from '../../utils/imageLoad';
import { AngleDial } from '../AngleDial';
import { ColorPopover } from '../ColorPopover';
import { Collapsible, GlassCard, GroupTitle, HelpText, SectionHead, Segmented, Toggle } from '../controls';

const PRESETS = [
  { hue: 10, name: '日落珊瑚' },
  { hue: 40, name: '琥珀金' },
  { hue: 145, name: '森林绿' },
  { hue: 190, name: '深海青' },
  { hue: 217, name: '海洋蓝' },
  { hue: 265, name: '皇家紫' },
  { hue: 325, name: '玫瑰粉' },
];

const QUICK_ANGLES = [
  { angle: 0, label: '0° ↑' },
  { angle: 45, label: '45° ↗' },
  { angle: 90, label: '90° →' },
  { angle: 135, label: '135° ↘' },
  { angle: 180, label: '180° ↓' },
];

function hueGap(h1: number, h2: number): number {
  const d = Math.abs(h1 - h2);
  return d > 180 ? 360 - d : d;
}

function lightnessStatus(span: number): { kind: 'weak' | 'safe' | 'strong' | 'danger'; text: string } {
  if (span < 20) return { kind: 'weak', text: '层次偏弱，接近纯色' };
  if (span <= 55) return { kind: 'safe', text: '安全范围，层次自然柔和' };
  if (span <= 65) return { kind: 'strong', text: '对比偏强，注意避免抢走海报焦点' };
  return { kind: 'danger', text: '高危跨度，渐变过陡容易突兀' };
}

function presetCss(hue: number, state: BgPickerState): string {
  const m = MOOD[state.mood];
  const l = lightnessPair(state.lightnessSpan);
  const a = hslToHex(hue, m.sd, l.dark);
  const b = hslToHex(hue, m.sl, l.light);
  return `linear-gradient(180deg, ${a}, ${b})`;
}

function warningsForCustom(state: BgPickerState): string[] {
  if (!state.smartCorrection || !state.customStart || !state.customEnd || state.mode === 'solid') return [];
  const start = normalizeHex(state.customStart);
  const end = normalizeHex(state.customEnd);
  if (!start || !end) return [];
  const sH = rgbToHsl(hexToRgbObj(start));
  const eH = rgbToHsl(hexToRgbObj(end));
  const gap = hueGap(sH.h, eH.h);
  const warnings: string[] = [];
  if (gap > 120) {
    const safe = hslToHex(eH.h, MOOD.standard.sd, lightnessPair(43).dark);
    warnings.push(`色相跨度 ${Math.round(gap)}° 偏大，建议起始色靠近 ${safe}。`);
  }
  if (sH.s < 0.15) warnings.push(`起始色饱和度 ${Math.round(sH.s * 100)}%，可能显得褪色。`);
  if (eH.s < 0.15) warnings.push(`结束色饱和度 ${Math.round(eH.s * 100)}%，可能显得褪色。`);
  if (Math.abs(sH.l - eH.l) < 0.15) warnings.push(`深浅差异不足 ${Math.round(Math.abs(sH.l - eH.l) * 100)}%，渐变会不明显。`);
  return warnings;
}

function warningForDual(state: BgPickerState): string {
  if (state.mode !== 'dual') return '';
  const { start, end } = colorsFor(state);
  if (!end) return '';
  const s = hexToRgbObj(start);
  const e = hexToRgbObj(end);
  const mid = rgbObjToHex({ r: (s.r + e.r) / 2, g: (s.g + e.g) / 2, b: (s.b + e.b) / 2 });
  const midHsl = rgbToHsl(hexToRgbObj(mid));
  const gap = hueGap(state.hue1, state.hue2);
  if (gap > 100 && midHsl.s < 0.25) return `色相差 ${Math.round(gap)}°，中点饱和度仅 ${Math.round(midHsl.s * 100)}%，中段会偏灰。`;
  if (gap > 100) return `色相差 ${Math.round(gap)}°，已经进入双色相临界区。`;
  return '';
}

function HueSlider(props: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="bg-control">
      <div className="bg-control-head">
        <span>{props.label}</span>
        <b>{Math.round(props.value)}°</b>
      </div>
      <div className="bg-hue-wrap">
        <div className="bg-hue-rainbow" />
        <input
          type="range"
          min={0}
          max={360}
          value={props.value}
          onChange={(e) => props.onChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}

function LightnessSlider(props: { value: number; onChange: (v: number) => void }) {
  const status = lightnessStatus(props.value);
  return (
    <div className="bg-control">
      <div className="bg-control-head">
        <span>明暗层次跨度</span>
        <b>{props.value}</b>
      </div>
      <input
        className={`bg-lightness-range is-${status.kind}`}
        type="range"
        min={10}
        max={75}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      <div className="risk-bar">
        <span className="risk-weak" />
        <span className="risk-safe" />
        <span className="risk-strong" />
        <span className="risk-danger" />
        <i style={{ left: `${((props.value - 10) / 65) * 100}%` }} />
      </div>
      <div className={`risk-label is-${status.kind}`}>{status.text}</div>
    </div>
  );
}

export function BackgroundPanel() {
  const hasBgImage = useStore((s) => s.bgImage != null);
  const picker = useStore((s) => s.bgPicker);
  const bgFill = useStore((s) => s.bgFill);
  const setBgPicker = useStore((s) => s.setBgPicker);
  const setBgImage = useStore((s) => s.setBgImage);
  const getLook = useStore((s) => s.getLook);
  const applyLook = useStore((s) => s.applyLook);
  const pro = useStore((s) => s.uiMode === 'pro');

  const imgRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const cssText = picker.mode === 'image' ? '/* 图片背景 */' : fillToCss(bgFill);
  const dualWarning = warningForDual(picker);
  const customWarnings = warningsForCustom(picker);
  const currentColors = colorsFor(picker);

  const patchPicker = (patch: Partial<BgPickerState>) => setBgPicker({ ...useStore.getState().bgPicker, ...patch });

  const onPickPreset = (hue: number) => {
    patchPicker({ hue1: hue, hue2: hue, customStart: '', customEnd: '' });
  };

  const onPickImage = async (file: File | undefined) => {
    if (imgRef.current) imgRef.current.value = '';
    if (!file) return;
    try {
      setBgImage(await fileToBackground(file));
      patchPicker({ mode: 'image' });
    } catch (err) {
      alert(err instanceof Error ? err.message : '背景图片加载失败');
    }
  };

  const onExport = () => {
    const blob = new Blob([JSON.stringify(getLook(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cover-look-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const onImport = async (file: File | undefined) => {
    if (importRef.current) importRef.current.value = '';
    if (!file) return;
    try {
      applyLook(JSON.parse(await file.text()));
    } catch (err) {
      alert(`外观文件导入失败：${err instanceof SyntaxError ? '不是有效的 JSON' : err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="panel">
      <GlassCard>
        <SectionHead
          title="背景模式"
          actions={
            pro ? (
              <>
                <button type="button" className="link-btn" onClick={() => importRef.current?.click()}>
                  导入外观
                </button>
                <button type="button" className="link-btn" onClick={onExport}>
                  导出外观
                </button>
              </>
            ) : undefined
          }
        />
        <input ref={importRef} type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />

        <Segmented<BgPickerMode>
          full
          value={picker.mode}
          onChange={(mode) => patchPicker({ mode })}
          options={[
            { value: 'single', label: '单色相' },
            { value: 'dual', label: '双色相' },
            { value: 'solid', label: '纯色' },
            { value: 'image', label: '图片' },
          ]}
        />

        <div
          className="bg-gradient-preview"
          style={{
            background:
              picker.mode === 'image'
                ? 'repeating-linear-gradient(45deg, var(--surface-3), var(--surface-3) 8px, var(--surface-2) 8px, var(--surface-2) 16px)'
                : cssText,
          }}
        >
          {picker.mode === 'image' ? (
            <span className="preview-hex-chip">{hasBgImage ? '自定义背景图已启用' : '等待选择背景图'}</span>
          ) : (
            <>
              <span className="preview-hex-chip">{bgFill.c1.toUpperCase()}</span>
              {bgFill.mode === 'gradient' && (
                <span className="preview-hex-chip">
                  {bgFill.gradType === 'linear' ? `${bgFill.angle}° → ` : '径向 → '}
                  {bgFill.c2.toUpperCase()}
                </span>
              )}
            </>
          )}
        </div>

        {picker.mode === 'image' && (
          <div className="inline-upload">
            <button type="button" className="btn btn-soft full" onClick={() => imgRef.current?.click()}>
              {hasBgImage ? '更换背景图片（cover 铺满）' : '选择背景图片（cover 铺满）'}
            </button>
            <input ref={imgRef} type="file" accept="image/*" hidden onChange={(e) => onPickImage(e.target.files?.[0])} />
            <HelpText>{hasBgImage ? '已加载自定义背景图片（刷新页面后不保留本地图片）' : '未选择图片时会显示占位斜纹底色'}</HelpText>
          </div>
        )}
      </GlassCard>

      {picker.mode !== 'image' && (
        <>
          <GlassCard>
            <GroupTitle>快速色系预设</GroupTitle>
            <div className="hue-preset-row">
              {PRESETS.map((p) => (
                <button
                  key={p.hue}
                  type="button"
                  className={`hue-preset ${Math.round(picker.hue1) === p.hue && !picker.customStart ? 'is-active' : ''}`}
                  style={{ background: presetCss(p.hue, picker) }}
                  title={p.name}
                  onClick={() => onPickPreset(p.hue)}
                />
              ))}
            </div>

            <HueSlider
              label={picker.mode === 'dual' ? '深色端色相' : '主题色相'}
              value={picker.hue1}
              onChange={(hue1) => patchPicker({ hue1, customStart: '', customEnd: '' })}
            />
            {picker.mode === 'dual' && (
              <>
                <HueSlider
                  label="浅色端色相"
                  value={picker.hue2}
                  onChange={(hue2) => patchPicker({ hue2, customStart: '', customEnd: '' })}
                />
                {dualWarning && <div className="warn-text">{dualWarning}</div>}
              </>
            )}
            {picker.mode !== 'solid' && (
              <LightnessSlider
                value={picker.lightnessSpan}
                onChange={(lightnessSpan) => patchPicker({ lightnessSpan, customStart: '', customEnd: '' })}
              />
            )}

            {pro && (
              <>
                <GroupTitle>色彩调子（饱和度平衡）</GroupTitle>
                <Segmented<BgMood>
                  full
                  value={picker.mood}
                  onChange={(mood) => patchPicker({ mood })}
                  options={[
                    { value: 'soft', label: '柔和低饱和' },
                    { value: 'standard', label: '标准均衡' },
                    { value: 'rich', label: '浓郁鲜明' },
                  ]}
                />
              </>
            )}
          </GlassCard>

          {pro && picker.mode !== 'solid' && (
            <GlassCard>
              <GroupTitle>渐变形态与角度</GroupTitle>
              <Segmented<GradKind>
                full
                value={picker.gradType}
                onChange={(gradType) => patchPicker({ gradType })}
                options={[
                  { value: 'linear', label: '线性渐变' },
                  { value: 'radial', label: '径向扩散' },
                ]}
              />
              {picker.gradType === 'linear' ? (
                <>
                  <AngleDial label="线性角度" angle={picker.angle} onChange={(angle) => patchPicker({ angle })} />
                  <div className="quick-chips">
                    {QUICK_ANGLES.map((item) => (
                      <button
                        key={item.angle}
                        type="button"
                        className={`quick-chip ${picker.angle === item.angle ? 'is-active' : ''}`}
                        onClick={() => patchPicker({ angle: item.angle })}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <HelpText>径向渐变从画布中心向外柔和扩散，无需设定方向角度。</HelpText>
              )}
            </GlassCard>
          )}

          {pro && (
            <Collapsible title="完全自定义色值（高级）">
              <ColorPopover
                label={picker.mode === 'solid' ? '纯色' : '起始色'}
                value={picker.customStart}
                fallback={currentColors.start}
                placeholder="留空按公式生成"
                onChange={(customStart) => patchPicker({ customStart })}
              />
              {picker.mode !== 'solid' && (
                <ColorPopover
                  label="结束色"
                  value={picker.customEnd}
                  fallback={currentColors.end ?? currentColors.start}
                  placeholder="留空按公式生成"
                  onChange={(customEnd) => patchPicker({ customEnd })}
                />
              )}
              {picker.mode !== 'solid' && (
                <>
                  <Toggle
                    label="智能配色风险诊断"
                    checked={picker.smartCorrection}
                    onChange={(smartCorrection) => patchPicker({ smartCorrection })}
                  />
                  {customWarnings.map((w) => (
                    <div className="warn-text" key={w}>
                      {w}
                    </div>
                  ))}
                </>
              )}
            </Collapsible>
          )}
        </>
      )}

      {pro && <div className="css-readout">background: {cssText};</div>}
    </div>
  );
}
