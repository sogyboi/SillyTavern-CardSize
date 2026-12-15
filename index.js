import { printCharactersDebounced } from '../../../../script.js';

const field = 'stCardFileBytes';
const sizes = new Map();
const context = () => SillyTavern.getContext();
const select = document.querySelector('#character_sort_order');
const bar = document.createElement('div');
bar.id = 'card-size-summary';
bar.innerHTML = '<span></span><button type="button" class="menu_button" title="Measure all card files again">Rescan</button>';
const status = bar.firstElementChild;
const button = bar.lastElementChild;
let scanning = false;
let pending = false;

function format(bytes) {
    if (bytes == null) return 'Unavailable';
    if (bytes < 1024) return bytes + ' B';
    const unit = Math.min(4, Math.floor(Math.log2(bytes) / 10));
    return (bytes / 1024 ** unit).toFixed(2) + ' ' + ['B', 'KiB', 'MiB', 'GiB', 'TiB'][unit];
}

async function measure(avatar) {
    // SillyTavern decodes the route parameter a second time.
    const path = encodeURIComponent(avatar).replaceAll('%25', '%2525');
    const response = await fetch('/characters/' + path, {
        method: 'HEAD', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    const length = response.headers.get('content-length');
    if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('image/')
        || !/^\d+$/.test(length) || !Number.isSafeInteger(Number(length))) return null;
    return Number(length);
}

function labelRows() {
    const { characters } = context();
    for (const row of document.querySelectorAll('#rm_print_characters_block .character_select[data-chid]')) {
        const avatar = characters[row.dataset.chid]?.avatar;
        const name = row.querySelector('.ch_name');
        if (!name || !avatar) continue;
        let label = row.querySelector('.card-file-size');
        if (!label) {
            label = document.createElement('small');
            label.className = 'card-file-size';
            name.after(label);
        }
        const bytes = sizes.get(avatar);
        label.textContent = sizes.has(avatar) ? format(bytes) : '…';
        label.title = bytes == null ? 'Card file size' : bytes.toLocaleString() + ' bytes';
    }
}

function onPage() {
    const { characters, groups } = context();
    const files = new Set(characters.map(c => c.avatar).filter(Boolean));
    let changed = false;
    // Native sorting happens before pagination. Keep metadata out of card exports.
    for (const item of [...characters, ...groups]) {
        if (Object.hasOwn(item, field)) continue;
        changed = true;
        Object.defineProperty(item, field, {
            configurable: true,
            get() {
                return sizes.get(this.avatar) ?? (context().powerUserSettings.sort_order === 'asc' ? Infinity : -Infinity);
            },
        });
    }
    for (const file of sizes.keys()) if (!files.has(file)) sizes.delete(file);
    labelRows();
    if (scanning) {
        pending = true;
        return;
    }
    const queue = [...files].filter(file => !sizes.has(file));
    if (queue.length) void scan(queue);
    else {
        summarize();
        if (changed && context().powerUserSettings.sort_field === field) printCharactersDebounced();
    }
}

function summarize() {
    let total = 0, missing = 0;
    for (const size of sizes.values()) {
        if (size == null) missing++;
        else total += size;
    }
    status.textContent = sizes.size + ' cards · ' + format(total)
        + (missing ? ' measured · ' + missing + ' unavailable' : ' total');
    status.title = total.toLocaleString() + ' bytes across measured card files';
}

async function scan(queue) {
    scanning = button.disabled = true;
    const count = sizes.size + queue.length;
    async function worker() {
        while (queue.length) {
            const file = queue.pop();
            sizes.set(file, await measure(file).catch(() => null));
            if (sizes.size % 20 === 0) {
                status.textContent = 'Measuring cards · ' + sizes.size + ' / ' + count;
                labelRows();
            }
        }
    }
    status.textContent = 'Measuring ' + count + ' cards…';
    await Promise.all(Array.from({ length: 4 }, worker));
    scanning = button.disabled = false;
    summarize();
    labelRows();
    if (context().powerUserSettings.sort_field === field) printCharactersDebounced();
    if (pending) {
        pending = false;
        onPage();
    }
}

function setup() {
    if (!select || document.getElementById(bar.id)) return;
    const settings = context().powerUserSettings;
    for (const [order, title] of [['desc', 'Largest file first'], ['asc', 'Smallest file first']]) {
        const option = new Option(title);
        Object.assign(option.dataset, { field, order });
        select.add(option);
        if (settings.sort_field === field && settings.sort_order === order) option.selected = true;
    }
    document.querySelector('#rm_print_characters_pagination').before(bar);
    button.onclick = () => {
        sizes.clear();
        onPage();
    };
    const { eventSource, eventTypes } = context();
    eventSource.on(eventTypes.CHARACTER_PAGE_LOADED, onPage);
    onPage();
}

context().eventSource.on(context().eventTypes.APP_READY, setup);
