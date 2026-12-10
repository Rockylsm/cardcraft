import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CardCanvas, type Edit, type Selection } from './card-canvas';
import { editHistory, historyAvailability, startHistory, type Group } from './history';
import { Icon, Inspector, tools, type Tool } from './inspector';
import { clamp, dimensions, fresh, PHOTO, restore, STORAGE_KEY, type Card, type Layer, type StickerKind } from './model';
import { loadImage, loadStickers } from './render';
import { readDraft, writeDraft } from './storage';
import './style.css';

const DRAFT = 'single-v2';
const NO_STICKERS = new Map<StickerKind, HTMLImageElement>();

function local(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

async function initial() {
  let raw = local(STORAGE_KEY);
  if (!raw) {
    try { raw = await readDraft(DRAFT); } catch { /* Try the original draft key. */ }
  }
  if (!raw) {
    try { raw = await readDraft(); } catch { /* Try the original localStorage draft. */ }
    raw ||= local('cardcraft.v1');
  }
  return restore(raw);
}

async function fileData(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG or WebP image up to 20 MB.');
  }
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.readAsDataURL(file);
  });
  const image = await loadImage(source);
  if (!image.naturalWidth || !image.naturalHeight) throw new Error('Invalid image.');
  return { source, image };
}

function App() {
  const [history, dispatch] = useReducer(editHistory, undefined, () => startHistory(fresh()));
  const [tool, setTool] = useState<Tool>('Photo');
  const [selection, setSelection] = useState<Selection>();
  const [hydrated, setHydrated] = useState(false);
  const [saveResult, setSaveResult] = useState<{ card: Card; saved: boolean }>();
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState('');
  const [interruption, setInterruption] = useState(0);
  const [photoAsset, setPhotoAsset] = useState<{ source: string; image?: HTMLImageElement }>();
  const [stickerAssets, setStickerAssets] = useState({ key: '', images: NO_STICKERS });
  const uploaded = useRef<{ source: string; image: HTMLImageElement } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { card } = history;
  const activeSelection: Selection | undefined = tool === 'Photo' && card.photo ? { kind: 'photo' } : selection;
  const saveState = saveResult?.card === card
    ? (saveResult.saved ? 'Draft saved locally' : 'Draft could not be saved')
    : 'Saving draft…';
  const availability = historyAvailability(history);
  const output = dimensions(card.ratio, 3000);
  const stickerKey = [...new Set(card.layers.flatMap(layer => layer.kind === 'sticker' ? [layer.sticker] : []))]
    .sort().join(',');
  const photo = photoAsset?.source === card.photo ? photoAsset.image : undefined;
  const photoRatio = photo && photo.naturalWidth / photo.naturalHeight;
  const assetsReady = (!card.photo || photoAsset?.source === card.photo) && stickerAssets.key === stickerKey;

  const edit: Edit = useCallback((update, group) => dispatch({ type: 'edit', update, group }), []);
  const finish = useCallback((group: Group) => dispatch({ type: 'finish', group }), []);

  useEffect(() => {
    let active = true;
    void initial().then(savedCard => {
      if (!active) return;
      dispatch({ type: 'load', card: savedCard });
      setHydrated(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const timer = setTimeout(async () => {
      const raw = JSON.stringify(card);
      try {
        await writeDraft(raw, DRAFT);
        if (!active) return;
        try { localStorage.removeItem(STORAGE_KEY); } catch { /* IndexedDB already saved the draft. */ }
        setSaveResult({ card, saved: true });
      } catch {
        if (!active) return;
        try {
          localStorage.setItem(STORAGE_KEY, raw);
          setSaveResult({ card, saved: true });
        } catch {
          setSaveResult({ card, saved: false });
        }
      }
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [card, hydrated]);

  useEffect(() => {
    const source = card.photo;
    if (!source) {
      setPhotoAsset(undefined);
      return;
    }
    if (uploaded.current?.source === source) {
      setPhotoAsset(uploaded.current);
      uploaded.current = null;
      return;
    }
    let active = true;
    void loadImage(source).then(
      image => { if (active) setPhotoAsset({ source, image }); },
      () => {
        if (active) {
          setPhotoAsset({ source });
          setNotice('Could not open the draft photo. Replace or remove it in Photo.');
        }
      },
    );
    return () => { active = false; };
  }, [card.photo]);

  useEffect(() => {
    if (!stickerKey) {
      setStickerAssets({ key: '', images: NO_STICKERS });
      return;
    }
    let active = true;
    void loadStickers(stickerKey.split(',') as StickerKind[]).then(
      images => { if (active) setStickerAssets({ key: stickerKey, images }); },
      () => { if (active) setNotice('Could not load the stickers.'); },
    );
    return () => { active = false; };
  }, [stickerKey]);

  const travel = useCallback((type: 'undo' | 'redo') => {
    setInterruption(value => value + 1);
    setNotice('');
    dispatch({ type });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    function shortcut(event: globalThis.KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.isComposing) return;
      const key = event.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      travel(key === 'y' || event.shiftKey ? 'redo' : 'undo');
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [hydrated, travel]);

  function select(next?: Selection) {
    setSelection(next);
    if (next) setTool(next.kind === 'photo' ? 'Photo' : next.kind === 'text' ? 'Text' : 'Stickers');
  }

  function chooseTool(next: Tool) {
    setTool(next);
    if (!((next === 'Text' && selection?.kind === 'text')
      || (next === 'Stickers' && selection?.kind === 'sticker'))) setSelection(undefined);
  }

  function add(layer: Layer) {
    if (card.layers.length >= 60 || card.layers.filter(item => item.kind === 'sticker' || !item.role).length >= 58) {
      setNotice('This card has reached its element limit.');
      return;
    }
    edit(current => ({ ...current, layers: [...current.layers, layer] }));
    select({ kind: layer.kind, id: layer.id });
    setNotice('');
  }

  function removeLayer(id: string) {
    edit(current => ({ ...current, layers: current.layers.filter(layer => layer.id !== id) }));
    setSelection(undefined);
  }

  async function upload(file: File, replacing: boolean) {
    setUploading(true);
    setNotice('');
    try {
      const artwork = await fileData(file);
      const ratio = clamp(artwork.image.naturalWidth / artwork.image.naturalHeight, .1, 10);
      uploaded.current = artwork;
      edit(current => ({
        ...current,
        photo: artwork.source,
        ratio: replacing ? current.ratio : ratio,
        photoSettings: { ...PHOTO },
      }));
      select({ kind: 'photo' });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not open the photo.');
    } finally {
      setUploading(false);
    }
  }

  async function download() {
    const rendered = canvas.current;
    if (!rendered || !assetsReady) return;
    setExporting(true);
    setNotice('');
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        rendered.toBlob(value => value ? resolve(value) : reject(new Error('Could not export the card.')), 'image/png');
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'cardcraft-greeting.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not export the card.');
    } finally {
      setExporting(false);
    }
  }

  function newCard() {
    if (!confirm('Start a new card? You can undo this during this session.')) return;
    setInterruption(value => value + 1);
    const next = fresh();
    edit(() => next);
    setTool('Photo');
    setSelection(undefined);
    setNotice('');
  }

  return <div className="app">
    <header className="topbar">
      <div className="brand"><span className="brand-mark"><Icon name="logo" /></span><h1>CardCraft</h1></div>
      <div className="commands" role="group" aria-label="Card actions">
        <div className="history-actions">
          <button className="icon-button" type="button" title="Undo" aria-label="Undo"
            disabled={!hydrated || !availability.undo} onClick={() => travel('undo')}><Icon name="undo" /></button>
          <button className="icon-button" type="button" title="Redo" aria-label="Redo"
            disabled={!hydrated || !availability.redo} onClick={() => travel('redo')}><Icon name="redo" /></button>
        </div>
        <button className="button new-card" disabled={!hydrated || uploading} onClick={newCard}
          title="New card" aria-label="New card"><Icon name="new" /><span>New card</span></button>
        <button className="button primary download" disabled={!hydrated || uploading || exporting || !assetsReady}
          onClick={() => void download()}><Icon name="download" /><span>{exporting ? 'Saving…' : 'Download'}</span></button>
      </div>
    </header>

    {hydrated ? <main className="workspace">
      <nav className="tool-rail" aria-label="Editor tools">
        {tools.map(name => <button type="button" key={name} aria-pressed={tool === name} aria-controls="inspector"
          onClick={() => chooseTool(name)}><Icon name={name} /><span>{name}</span></button>)}
      </nav>

      <Inspector tool={tool} card={card} photoRatio={photoRatio} selection={activeSelection} select={select}
        edit={edit} finish={finish} add={add} removeLayer={removeLayer}
        upload={(file, replacing) => void upload(file, replacing)} uploading={uploading} />

      <section className="work-area" aria-label="Card workspace">
        {notice && <div className="notice" role="status">
          <span>{notice}</span><button type="button" className="icon-button" aria-label="Dismiss message"
            onClick={() => setNotice('')}>×</button>
        </div>}
        <CardCanvas canvas={canvas} card={card} photo={photo} stickers={stickerAssets.images}
          selection={activeSelection} select={select} edit={edit} finish={finish} removeLayer={removeLayer}
          report={setNotice} interruption={interruption} />
        <footer className="canvas-status">
          <span>{output.width} × {output.height} px</span>
          <span>{saveState}</span>
        </footer>
      </section>
    </main> : <main className="loading" aria-busy="true">Opening your draft…</main>}
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
