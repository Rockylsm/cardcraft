import { useLayoutEffect, useRef } from 'react';
import {
  PHOTO, STICKERS, STYLES, applyStyle, clamp, dimensions, newSticker, roleShown, roleValue, setRole, setRoleShown,
  styledText, type Card, type Layer, type StyleName, type TextEffect, type TextRole,
} from './model';
import { stickerLabels, stickerUrl } from './stickers';
import type { Edit, Selection } from './card-canvas';
import type { Group } from './history';
import { reframePhoto } from './photo';
import { drawStylePreview } from './render';

export const tools = ['Photo', 'Text', 'Stickers', 'Style', 'Size'] as const;
export type Tool = typeof tools[number];
type IconName = Tool | 'undo' | 'redo' | 'download' | 'new' | 'logo';

const paths: Record<IconName, string> = {
  Photo: 'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.01',
  Text: 'M5 7V4h14v3 M12 4v16 M8 20h8',
  Stickers: 'M4 4h16v10l-6 6H4z M20 14h-6v6 M8 9h.01 M14 9h.01 M8 13c1 1 2 1 3 0',
  Style: 'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1 1 0 0 1 .6-1.8H17a4 4 0 0 0 4-4A8.5 8.5 0 0 0 12 3Z M7 11h.01 M10 7h.01 M15 7h.01 M18 11h.01',
  Size: 'M9 4H4v5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M8 16l8-8 M12 8h4v4 M12 16H8v-4',
  undo: 'M9 14l-5-5 5-5 M4 9h10a5 5 0 0 1 0 10h-2',
  redo: 'M15 14l5-5-5-5 M20 9H10a5 5 0 0 0 0 10h2',
  download: 'M12 3v12 M8 11l4 4 4-4 M4 16v4h16v-4',
  new: 'M12 5v14 M5 12h14',
  logo: 'M3.5 5.5h17v13h-17z M3.5 7l8.5 6 8.5-6',
};

export function Icon({ name }: { name: IconName }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}

const ratios = [['3:2', 1.5], ['4:3', 4 / 3], ['Square', 1], ['Portrait', 2 / 3], ['16:9', 16 / 9]] as const;

type Props = {
  tool: Tool;
  card: Card;
  photoRatio?: number;
  selection?: Selection;
  select: (selection?: Selection) => void;
  edit: Edit;
  finish: (group: Group) => void;
  add: (layer: Layer) => void;
  removeLayer: (id: string) => void;
  upload: (file: File, replacing: boolean) => void;
  uploading: boolean;
};

export function Inspector({ tool, card, photoRatio, selection, select, edit, finish,
  add, removeLayer, upload, uploading }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const layer = selection && selection.kind !== 'photo'
    ? card.layers.find(item => item.id === selection.id && (tool === 'Text' ? item.kind === 'text' : item.kind === 'sticker'))
    : undefined;
  const changeLayer = (patch: Partial<Layer>, group?: Group) => {
    if (!layer) return;
    edit(current => ({
      ...current,
      layers: current.layers.map(item => item.id === layer.id ? { ...item, ...patch } as Layer : item),
    }), group);
  };
  function selectLayer(id: string) {
    const item = card.layers.find(item => item.id === id);
    select(item && { kind: item.kind, id: item.id });
  }

  function changeFrame(change: { ratio?: number; fit?: Card['photoSettings']['fit'] }) {
    edit(current => {
      const ratio = change.ratio ?? current.ratio;
      const fit = change.fit ?? current.photoSettings.fit;
      if (ratio === current.ratio && fit === current.photoSettings.fit) return current;
      const settings = { ...current.photoSettings, fit };
      const { width: w, height: h } = dimensions(ratio);
      const photoSettings = photoRatio ? reframePhoto({ w, h, iw: photoRatio, ih: 1 }, settings) : settings;
      return { ...current, ratio, photoSettings };
    });
  }

  function writeName(role: TextRole, value: string) {
    edit(current => setRole(current, role, value), role);
  }

  return <aside id="inspector" className="inspector" aria-labelledby="inspector-title">
    <div className="inspector-heading">
      <h2 id="inspector-title">{tool}</h2>
      {tool === 'Text' && <button className="button compact" onClick={() => add(styledText(card))}>
        <Icon name="new" /> Add text
      </button>}
    </div>

    {tool === 'Photo' && <>
      <input ref={fileInput} type="file" hidden accept="image/jpeg,image/png,image/webp"
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) upload(file, !!card.photo);
          event.target.value = '';
        }} />
      {card.photo ? <>
        <button className="button full" disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? 'Opening photo…' : 'Replace photo'}
        </button>
        <fieldset className="fit-options">
          <legend>Fit</legend>
          <div className="segmented">
            <label><input type="radio" name="fit" checked={card.photoSettings.fit === 'cover'}
              onChange={() => changeFrame({ fit: 'cover' })} /><span>Fill</span></label>
            <label><input type="radio" name="fit" checked={card.photoSettings.fit === 'contain'}
              onChange={() => changeFrame({ fit: 'contain' })} /><span>Whole image</span></label>
          </div>
        </fieldset>
        <div className="action-row">
          <button className="button" disabled={uploading}
            onClick={() => edit(current => ({ ...current, photoSettings: { ...PHOTO } }))}>Reset photo</button>
          <button className="button danger" disabled={uploading}
            onClick={() => edit(current => ({ ...current, photo: '' }))}>Remove photo</button>
        </div>
        <p className="hint">Drag the photo to move it. Zoom with a corner handle<span className="wheel-hint"> or the mouse wheel</span>.</p>
      </> : <>
        <button className="button primary full" disabled={uploading} onClick={() => fileInput.current?.click()}>
          <Icon name="Photo" /> {uploading ? 'Opening photo…' : 'Add photo'}
        </button>
        <p className="hint">JPG, PNG or WebP, up to 20 MB.</p>
      </>}
    </>}

    {tool === 'Text' && <>
      <div className="name-fields">
        {(['to', 'from'] as const).map(role => <div key={role}>
          <label className="field">
            <span>{role === 'to' ? 'To' : 'From'}</span>
            <input value={roleValue(card, role)} maxLength={80}
              onChange={event => writeName(role, event.target.value)} onBlur={() => finish(role)} />
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={roleShown(card, role)} disabled={!roleValue(card, role).trim()}
              onChange={event => {
                const shown = event.target.checked;
                edit(current => setRoleShown(current, role, shown));
                if (!shown && layer?.kind === 'text' && layer.role === role) select();
              }} />
            Show on card
          </label>
        </div>)}
      </div>
      {card.layers.some(item => item.kind === 'text' && !item.hidden) && <label className="field">
        <span>Text layer</span>
        <select value={layer?.id ?? ''} onChange={event => selectLayer(event.target.value)}>
          <option value="">Select text</option>
          {card.layers.flatMap(item => item.kind === 'text' && !item.hidden
            ? [<option key={item.id} value={item.id}>
              {item.role === 'to' ? 'To · ' : item.role === 'from' ? 'From · ' : ''}
              {item.text.trim().replace(/\s+/g, ' ').slice(0, 32) || 'Empty text'}
            </option>] : [])}
        </select>
      </label>}
    </>}

    {tool === 'Stickers' && <>
      {layer?.kind === 'sticker' ?
        <div className="sticker-selection"><img src={stickerUrl(layer.sticker)} alt="" />
          <span>{stickerLabels[layer.sticker]}</span>
          <button className="button compact" onClick={() => select()}>Browse</button>
        </div> :
        <div className="sticker-grid">{STICKERS.map(kind =>
          <button key={kind} type="button" className="sticker" aria-label={`Add ${stickerLabels[kind]}`}
            onClick={() => add(newSticker(kind))}>
            <img alt="" src={stickerUrl(kind)} /><span>{stickerLabels[kind]}</span>
          </button>)}
        </div>}
      {card.layers.some(item => item.kind === 'sticker') && <label className="field">
        <span>Sticker layer</span>
        <select value={layer?.id ?? ''} onChange={event => selectLayer(event.target.value)}>
          <option value="">Select sticker</option>
          {card.layers.flatMap(item => item.kind === 'sticker'
            ? [<option key={item.id} value={item.id}>{stickerLabels[item.sticker]}</option>] : [])}
        </select>
      </label>}
    </>}

    {layer && (tool === 'Text' || tool === 'Stickers') && <div className="layer-settings" key={layer.id}>
      {layer.kind === 'text' && <>
        {!layer.role && <label className="field">
          <span>Message</span>
          <textarea rows={3} maxLength={1000} value={layer.text}
            onChange={event => changeLayer({ text: event.target.value }, layer.id)}
            onBlur={() => finish(layer.id)} />
        </label>}
        <div className="field-pair">
          <label className="field"><span>Typeface</span>
            <select value={layer.font} onChange={event => changeLayer({ font: event.target.value as typeof layer.font })}>
              <option value="hand">Handwritten</option>
              <option value="serif">Classic serif</option>
              <option value="sans">Modern sans</option>
            </select>
          </label>
          <label className="field"><span>Ink colour</span>
            <input type="color" value={layer.color} onBlur={() => finish('ink')}
              onChange={event => changeLayer({ color: event.target.value }, 'ink')} />
          </label>
        </div>
        <label className="field"><span>Text effect</span>
          <select value={layer.effect} onChange={event => changeLayer({ effect: event.target.value as TextEffect })}>
            <option value="auto">Auto</option>
            <option value="outline">Contrast outline</option>
            <option value="shadow">Soft shadow</option>
            <option value="background">Text background</option>
            <option value="none">Plain text</option>
          </select>
        </label>
      </>}
      <Range label={layer.kind === 'text' ? 'Text size' : 'Sticker size'} value={layer.size}
        min={layer.kind === 'text' ? 1 : 4} max={layer.kind === 'text' ? 20 : 80}
        step={layer.kind === 'text' ? .5 : 1} suffix="%"
        update={value => changeLayer({ size: value }, 'layer size')} finish={() => finish('layer size')} />
      <Range label="Angle" value={layer.rotation} min={-180} max={180} step={1} suffix="°"
        update={value => changeLayer({ rotation: value }, 'angle')} finish={() => finish('angle')} />
      <div className="action-row">
        <button className="button" disabled={card.layers.at(-1)?.id === layer.id}
          onClick={() => edit(current => ({ ...current, layers: [
            ...current.layers.filter(item => item.id !== layer.id), layer,
          ] }))}>Bring to front</button>
        <button className="button danger" onClick={() => removeLayer(layer.id)}>Delete element</button>
      </div>
    </div>}

    {tool === 'Style' && <>
      <div className="style-options">
        {(Object.keys(STYLES) as StyleName[]).map(key =>
          <button className="button style-option" key={key} aria-pressed={card.style === key}
            onClick={() => edit(current => applyStyle(current, key))}>
            <StylePreview style={key} />
            <span>{STYLES[key].label}</span>
          </button>)}
      </div>
      <label className="field"><span>Paper colour</span>
        <input type="color" value={card.background} onBlur={() => finish('paper')}
          onChange={event => {
            const background = event.target.value;
            edit(current => ({ ...current, background }), 'paper');
          }} />
      </label>
      {!card.photo && <label className="checkbox">
        <input type="checkbox" checked={!!card.artwork} onChange={event => {
          const artwork = event.target.checked;
          edit(current => ({ ...current, artwork }));
        }} />
        Show artwork
      </label>}
    </>}

    {tool === 'Size' && <>
      <label className="field"><span>Card shape</span>
        <select value={ratios.find(([, ratio]) => Math.abs(ratio - card.ratio) < .00001)?.[0] ?? 'custom'}
          onChange={event => {
            const preset = ratios.find(([name]) => name === event.target.value);
            if (preset) changeFrame({ ratio: preset[1] });
          }}>
          <option value="custom" disabled>Custom ratio</option>
          {ratios.map(([name]) => <option key={name}>{name}</option>)}
        </select>
      </label>
      {photoRatio && <button className="button full"
        onClick={() => changeFrame({ ratio: clamp(photoRatio, .1, 10) })}>Match photo ratio</button>}
    </>}
  </aside>;
}

function StylePreview({ style }: { style: StyleName }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (canvas.current) drawStylePreview(canvas.current, style);
  }, [style]);
  return <canvas ref={canvas} width={300} height={200} aria-hidden="true" />;
}

function Range({ label, value, min, max, step, suffix, update, finish }: {
  label: string; value: number; min: number; max: number; step: number; suffix: string;
  update: (value: number) => void; finish: () => void;
}) {
  return <label className="field range"><span>{label}<output>{Math.round(value * 10) / 10}{suffix}</output></span>
    <input type="range" value={value} min={min} max={max} step={step}
      onChange={event => update(Number(event.target.value))}
      onPointerUp={finish} onPointerCancel={finish} onBlur={finish} />
  </label>;
}
