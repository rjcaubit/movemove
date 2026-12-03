import { h } from '../ui/dom.ts';

const LABELS = { camera: 'Câmera e detector', avatar: 'Demonstrações anatômicas' };
type Pack = keyof typeof LABELS;
interface Asset { url: string; bytes: number }
interface OfflineManifest { version: string; packs: Record<Pack, Asset[]> }

export function offlineSettings(): HTMLElement {
    const message = h('p', { role: 'status' }, 'Verificando recursos disponíveis…');
    const section = h('section', { class: 'card coach-stack' },
        h('h2', { class: 'h2' }, 'Recursos offline'), message);
    void load();
    return section;

    async function load() {
        try {
            if (!('serviceWorker' in navigator) || !('caches' in window)) throw new Error();
            const response = await fetch('/offline-manifest.json');
            if (!response.ok) throw new Error();
            const manifest = await response.json() as OfflineManifest;
            if (!/^[a-f0-9]{20}$/.test(manifest.version) || !manifest.packs) throw new Error();
            const cache = await caches.open(`movemove-coach-${manifest.version}-packs`);
            message.textContent = 'O treino manual e a biblioteca básica são preparados automaticamente. Baixe outros recursos conforme precisar.';
            for (const name of Object.keys(LABELS) as Pack[]) {
                const assets = manifest.packs[name];
                if (!assets?.length) continue;
                const total = assets.reduce((sum, asset) => sum + asset.bytes, 0);
                const status = h('p', { role: 'status' });
                const statusText = async () => {
                    const available = await Promise.all(assets.map(asset => cache.match(asset.url)));
                    const count = available.filter(Boolean).length;
                    status.textContent = count === assets.length ? 'Disponível offline'
                        : count > 0 ? `${count} de ${assets.length} arquivos disponíveis` : 'Disponível para baixar';
                };
                const download = h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => void update(true) } }, 'Baixar');
                const remove = h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => void update(false) } }, 'Remover download');
                async function update(save: boolean) {
                    download.disabled = remove.disabled = true;
                    try {
                        for (const [index, asset] of assets.entries()) {
                            const url = new URL(asset.url, location.origin);
                            if (url.origin !== location.origin) throw new Error();
                            if (save) {
                                if (!(await cache.match(url.href))) await cache.add(new Request(url, { cache: 'reload' }));
                                status.textContent = `Baixando ${index + 1} de ${assets.length} arquivos…`;
                            } else {
                                await cache.delete(url.href);
                            }
                        }
                        await statusText();
                    } catch {
                        status.textContent = 'Não foi possível concluir. Verifique a conexão e o espaço disponível e tente novamente.';
                    } finally {
                        download.disabled = remove.disabled = false;
                    }
                }
                section.append(h('div', { class: 'coach-stack' },
                    h('strong', null, LABELS[name]), h('span', null, `${(total / 1_000_000).toFixed(1)} MB`), status, download, remove));
                await statusText();
            }
        } catch {
            message.textContent = 'Os downloads offline ficam disponíveis na versão compilada do app.';
        }
    }
}
