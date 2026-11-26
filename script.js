const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const views = [...document.querySelectorAll('[data-view]')];
const links = [...document.querySelectorAll('.profile-menu a')];
let activeView;

function positionHighlight() {
    const activeLink = links.find(link => link.hash === '#' + activeView?.id);
    if (!activeLink?.parentElement) return;
    const menu = activeLink.parentElement;
    menu.style.setProperty('--indicator-width', activeLink.offsetWidth + 'px');
    menu.style.setProperty('--indicator-offset', (activeLink.offsetLeft - 4) + 'px');
}

function showView() {
    const hash = window.location.hash;
    const fragment = hash ? document.getElementById(hash.slice(1)) : null;
    const view = fragment?.closest('[data-view]') ?? views[0];
    if (!view) return;
    const changed = activeView !== view;

    for (const candidate of views) candidate.hidden = candidate !== view;
    for (const link of links) {
        if (link.hash === '#' + view.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }

    if (changed || fragment !== view) {
        const target = fragment && fragment !== view ? fragment : null;
        if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
        else window.scrollTo({ top: 0, behavior: 'instant' });
    }
    activeView = view;
    positionHighlight();
}

window.addEventListener('hashchange', showView);
showView();

if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(positionHighlight);
    links.forEach(link => observer.observe(link));
}
const catalog = document.querySelector('#experiment-catalog');
const sheet = document.querySelector('#experiment-sheet');

if (catalog && sheet && typeof sheet.showModal === 'function') {
    const title = sheet.querySelector('#experiment-title');
    const body = sheet.querySelector('#experiment-body');
    let opener;

    catalog.addEventListener('click', event => {
        const trigger = event.target.closest('.experiment-trigger');
        if (!trigger || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        opener = trigger;
        title.textContent = trigger.textContent.trim();
        if (trigger.href) {
            const frame = document.createElement('iframe');
            const url = new URL(trigger.href);
            url.searchParams.set('embedded', '1');
            frame.src = url.href;
            frame.title = title.textContent;
            frame.className = 'experiment-frame';
            body.replaceChildren(frame);
        } else {
            const description = document.createElement('p');
            description.textContent = trigger.closest('li').querySelector('p').textContent;
            const status = document.createElement('p');
            status.className = 'experiment-status';
            status.textContent = 'Planned experiment';
            body.replaceChildren(description, status);
        }
        sheet.showModal();
    });

    function dismissSheet() {
        if (!sheet.open || sheet.classList.contains('is-closing')) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            sheet.close();
            return;
        }
        sheet.classList.add('is-closing');
        const exit = sheet.getAnimations().find(animation => animation.animationName === 'experiment-exit');
        if (exit) exit.finished.then(() => sheet.close(), () => sheet.close());
        else sheet.close();
    }

    sheet.querySelectorAll('[data-dismiss]').forEach(button => {
        button.addEventListener('click', dismissSheet);
    });
    sheet.addEventListener('cancel', event => {
        event.preventDefault();
        dismissSheet();
    });
    sheet.addEventListener('close', () => {
        sheet.classList.remove('is-closing');
        body.replaceChildren();
        opener?.focus({ preventScroll: true });
    });
}
