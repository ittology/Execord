'use strict';

const byId = id => document.getElementById(id);
const video = document.querySelector('#demo video');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.autoplay = false;
    video.pause();
}
for (const button of document.querySelectorAll('.clips button')) {
    button.addEventListener('click', () => {
        for (const other of button.parentElement.children) {
            other.setAttribute('aria-pressed', String(other === button));
        }
        if (button.dataset.state) {
            const before = button.dataset.state === 'before';
            byId('after').hidden = before;
            byId('before').hidden = !before;
            byId('difference').textContent = before
                ? 'Only chat is visible. The proposed changes await approval.'
                : '#rules appears below chat. Three actions completed.';
            return;
        }
        video.loop = button.dataset.clip === 'demo.mp4';
        video.src = button.dataset.clip;
        video.setAttribute('aria-label', button.textContent);
        video.play().catch(() => video.controls = true);
    });
}

const cards = [...document.querySelectorAll('.example-card')];
const query = byId('query');
const category = byId('category');
const more = byId('more');
const topic = card => card.querySelector('.example-tag').textContent;
for (const label of new Set(cards.map(topic))) category.add(new Option(label, label));
let expanded = false;

function filter() {
    const terms = query.value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (const card of cards) {
        const match = (!category.value || topic(card) === category.value)
            && terms.every(term => card.textContent.toLowerCase().includes(term));
        if (match) count++;
        card.hidden = !match || (!expanded && count > 6);
    }
    byId('matches').textContent = count
        ? (expanded ? count : Math.min(count, 6)) + ' of ' + count + ' matching prompts'
        : 'No matches. Try another word or select All topics.';
    more.hidden = count <= 6;
    more.textContent = expanded ? 'Show fewer' : 'Show all ' + count + ' prompts';
    byId('copy-result').textContent = '';
}
query.addEventListener('input', filter);
category.addEventListener('change', filter);
more.addEventListener('click', () => {
    expanded = !expanded;
    filter();
    if (!expanded) query.focus();
});
filter();

for (const card of cards) {
    card.addEventListener('click', async () => {
        const command = '/execute prompt:' + card.querySelector('.example-prompt').textContent;
        try {
            await navigator.clipboard.writeText(command);
            card.classList.add('copied');
            byId('copy-result').textContent = 'Copied. Paste into a server text channel.';
            setTimeout(() => card.classList.remove('copied'), 1800);
        } catch {
            window.prompt('Copy this command', command);
        }
    });
}

async function refreshStats() {
    if (document.hidden) return;
    try {
        const response = await fetch('https://cquzbbnoyplfnidismch.supabase.co/storage/v1/object/public/execord-stats/counts.json', {
            referrerPolicy: 'no-referrer', credentials: 'omit', signal: AbortSignal.timeout(6000)
        });
        if (!response.ok) return;
        const {servers, actions, updated} = await response.json();
        if (![servers, actions, updated].every(n => Number.isSafeInteger(n) && n >= 0)
            || updated > Date.now() + 60000 || updated < Date.UTC(2027, 0, 1)) return;
        const stamp = new Date(updated).toLocaleString('en-GB', {dateStyle: 'medium', timeStyle: 'short'});
        byId('servers').textContent = servers.toLocaleString('en-US');
        byId('actions').textContent = actions.toLocaleString('en-US');
        byId('as-of').textContent = 'As of ' + stamp;
    } catch {
        // Keep the last dated snapshot if the public file is unavailable.
    }
}
refreshStats();
setInterval(refreshStats, 900000);
