import {
    AnimationMixer, Box3, Color, DirectionalLight, HemisphereLight, LoadingManager,
    Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Texture, Vector3, WebGLRenderer,
    type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { h } from '../ui/dom.ts';
import type { AnatomicalAsset } from './avatar-assets.ts';

const downloads = new Map<string, Promise<ArrayBuffer>>();

function loadBytes(path: AnatomicalAsset['url']): Promise<ArrayBuffer> {
    const url = new URL(path, location.origin);
    if (url.origin !== location.origin || !url.pathname.startsWith('/avatars/') || !url.pathname.endsWith('.glb')) {
        return Promise.reject(new Error('Modelo local inválido.'));
    }
    const cached = downloads.get(url.href);
    if (cached) return cached;
    const pending = fetch(url).then(response => {
        if (!response.ok) throw new Error('Modelo indisponível.');
        return response.arrayBuffer();
    }).catch(error => {
        downloads.delete(url.href);
        throw error;
    });
    downloads.set(url.href, pending);
    return pending;
}

function disposeModel(model: Object3D): void {
    const materials = new Set<MeshStandardMaterial>();
    const textures = new Set<Texture>();
    model.traverse(item => {
        if (!(item instanceof Mesh)) return;
        item.geometry.dispose();
        for (const material of Array.isArray(item.material) ? item.material : [item.material]) {
            materials.add(material);
            for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value);
        }
    });
    for (const material of materials) material.dispose();
    for (const texture of textures) { if (texture.source.data instanceof ImageBitmap) texture.source.data.close(); texture.dispose(); }
}

export async function createAnatomicalAvatar(asset: AnatomicalAsset, name: string, size: number, signal: AbortSignal, onError: () => void) {
    const manager = new LoadingManager();
    manager.setURLModifier(url => {
        if (url.startsWith('blob:') || url.startsWith('data:')) return url;
        throw new Error('Inclua texturas e geometria no arquivo GLB.');
    });
    const buffer = await loadBytes(asset.url);
    signal.throwIfAborted();
    const { scene: model, animations } = await new GLTFLoader(manager).parseAsync(buffer, '');
    const reference = animations.find(clip => clip.name === asset.clip);
    const comparison = animations.find(clip => clip.name === asset.comparisonClip);
    const bounds = new Box3().setFromObject(model);
    if (signal.aborted || !reference || bounds.isEmpty()) {
        disposeModel(model);
        throw new Error('Animação do exercício indisponível.');
    }
    const canvas = h('canvas', { role: 'img', class: 'coach-avatar-canvas', 'aria-label': `Demonstração de ${name}` });
    let renderer: WebGLRenderer;
    try {
        renderer = new WebGLRenderer({ canvas, antialias: true });
    } catch (error) {
        disposeModel(model);
        throw error;
    }
    const scene = new Scene();
    scene.background = new Color('#1e1b18');
    const center = bounds.getCenter(new Vector3());
    const radius = Math.max(bounds.getSize(new Vector3()).length() * .75, .01);
    scene.add(model, new HemisphereLight(0xffffff, 0x526b73, 2));
    const light = new DirectionalLight(0xffffff, 2);
    light.position.set(4, 6, 3);
    scene.add(light);
    const camera = new PerspectiveCamera(35, 1, radius / 100, radius * 30);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(size, size);
    const mixer = new AnimationMixer(model);
    let action = mixer.clipAction(reference).play();
    let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let speed = 1, frame = 0, previous = 0, destroyed = false;
    const makeButton = (label: string, click: () => void) => h('button', {
        type: 'button', class: 'btn btn-secondary coach-btn', on: { click },
    }, label);
    const rotation = h('input', { type: 'range', min: 0, max: 360, value: 0, 'aria-label': 'Rotação do avatar' });
    const zoom = h('input', { type: 'range', min: 1, max: 1.5, step: .1, value: 1, 'aria-label': 'Zoom' });
    const progress = h('input', { type: 'range', min: 0, max: 1, step: .001, value: 0, 'aria-label': 'Posição na animação',
        on: { input: () => { playing = false; play.textContent = 'Reproduzir'; action.time = progress.valueAsNumber * action.getClip().duration; mixer.update(0); } } });
    const rate = h('select', { 'aria-label': 'Velocidade', on: { change: () => { speed = Number(rate.value); } } },
        ...['1', '0.5', '0.25'].map(value => h('option', { value }, `${value}×`)));
    const play = makeButton(playing ? 'Pausar' : 'Reproduzir', () => {
        playing = !playing;
        play.textContent = playing ? 'Pausar' : 'Reproduzir';
    });
    const clipToggle = comparison ? makeButton('Ver comparação', () => {
        const usingReference = action.getClip() === reference;
        const phase = action.time / action.getClip().duration;
        action.stop();
        action = mixer.clipAction(usingReference ? comparison : reference).reset().play();
        action.time = phase * action.getClip().duration;
        mixer.update(0);
        clipToggle!.textContent = usingReference ? 'Voltar à referência' : 'Ver comparação';
    }) : null;
    const highlight: { material: MeshStandardMaterial; base: Color; color: Color }[] = [];
    model.traverse(item => {
        if (!(item instanceof Mesh) || !(item.material instanceof MeshStandardMaterial)) return;
        const primary = asset.primaryMeshes?.includes(item.name);
        if (primary || asset.secondaryMeshes?.includes(item.name)) {
            item.material = item.material.clone();
            highlight.push({ material: item.material, base: item.material.color.clone(), color: new Color(primary ? '#62e5aa' : '#7ab7ec') });
        }
    });
    const muscles = highlight.length ? h('input', { type: 'checkbox', on: { change: () => {
        for (const part of highlight) part.material.color.copy(muscles!.checked ? part.color : part.base);
    } } }) : null;
    const el = h('div', { class: 'coach-avatar' }, canvas,
        h('div', { class: 'coach-avatar-controls' }, play, makeButton('Reiniciar', () => { action.time = 0; mixer.update(0); }), rate,
            ...[['Frente', '0'], ['Diagonal', '45'], ['Lado', '90'], ['Costas', '180']].map(([label, angle]) =>
                makeButton(label, () => { rotation.value = angle; })), clipToggle),
        h('label', null, 'Posição na animação ', progress), h('label', null, 'Rotação ', rotation), h('label', null, 'Zoom ', zoom),
        muscles ? h('label', null, muscles, ' Destacar musculatura principal e secundária') : null,
        h('small', null, `${asset.author} · ${asset.license} · versão ${asset.version}`));

    const handleLoss = () => { destroy(); onError(); };
    canvas.addEventListener('webglcontextlost', handleLoss);
    function draw(now: number) {
        if (destroyed) return;
        const angle = rotation.valueAsNumber * Math.PI / 180;
        const distance = radius * 2.3 / zoom.valueAsNumber;
        camera.position.set(center.x + Math.sin(angle) * distance, center.y + radius * .15, center.z + Math.cos(angle) * distance);
        camera.lookAt(center);
        if (playing && previous && !document.hidden) mixer.update(Math.min(.07, (now - previous) / 1000) * speed);
        previous = now;
        progress.valueAsNumber = action.time / action.getClip().duration;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
    }
    function destroy() {
        if (destroyed) return;
        destroyed = true;
        cancelAnimationFrame(frame);
        canvas.removeEventListener('webglcontextlost', handleLoss);
        mixer.stopAllAction();
        mixer.uncacheRoot(model);
        disposeModel(model);
        renderer.dispose();
    }
    frame = requestAnimationFrame(draw);
    return { el, destroy };
}
