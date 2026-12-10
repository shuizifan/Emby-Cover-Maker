import { SCENE_PRESETS } from '../presets/scenePresets';
import { fillToCss } from '../render/fill';
import { useStore } from '../store/useStore';

export function ScenePresets({ onPick }: { onPick?: () => void }) {
  const background = useStore((s) => s.bgImageOn ? null : fillToCss(s.bgFill));
  const setBgPicker = useStore((s) => s.setBgPicker);
  return (
    <div className="preset-grid">
      {SCENE_PRESETS.map(({ id, name, preview, picker }) => (
        <button
          key={id}
          type="button"
          className="preset-card"
          aria-pressed={background === preview}
          onClick={() => {
            setBgPicker(picker);
            onPick?.();
          }}
        >
          <span aria-hidden="true" className="preset-swatch" style={{ background: preview }} />
          <span>{name}</span>
          {background === preview && (
            <i aria-hidden="true" className="preset-color-match" />
          )}
        </button>
      ))}
    </div>
  );
}
