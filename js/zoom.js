/* =========================================================
   ZOOM de imágenes en páginas de proyecto
   - Clic en cualquier imagen de ".case figure" → visor ampliado
   - Clic / doble toque en la imagen: acerca y aleja
   - Rueda del ratón o pellizco: zoom libre · Arrastrar: mover
   - Flechas ← → o deslizar: siguiente / anterior · Esc: cerrar
   Funciona con Barba (usa delegación de eventos, se carga una vez).
   Opcional: <img data-full="img/grande.png"> para usar una versión
   en mayor resolución dentro del visor.
========================================================= */
(function () {
    'use strict';
    if (window.__pjZoomLoaded) return;
    window.__pjZoomLoaded = true;

    var SEL = '.case figure img';
    var MAXZ = 4;          // zoom máximo (se ajusta a la resolución real de cada imagen)
    var CLICKZ = 2.5;      // zoom al hacer clic
    var maxZ = MAXZ;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DUR = reduce ? 0 : 550;
    var EASE = 'cubic-bezier(.16,1,.3,1)';

    var box, img, btnClose, btnPrev, btnNext, counter;
    var items = [], index = 0, isOpen = false, thumb = null, busy = false, closeTimer = 0;
    var base = { x: 0, y: 0, w: 0, h: 0 };
    var z = { s: 1, x: 0, y: 0 };
    var pointers = {}, drag = null, pinch = null, hoverTarget = null;

    var ICON = {
        close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
        prev:  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
        next:  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
    };

    /* ---------- Construcción del visor (una sola vez, en <body>) ---------- */
    function build() {
        if (box) return;
        box = document.createElement('div');
        box.className = 'pj-zoom';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-label', 'Visor de imagen');
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML =
            '<img class="pj-zoom__img" alt="" draggable="false">' +
            '<button type="button" class="pj-zoom__btn pj-zoom__close" aria-label="Cerrar">' + ICON.close + '</button>' +
            '<button type="button" class="pj-zoom__btn pj-zoom__prev" aria-label="Imagen anterior">' + ICON.prev + '</button>' +
            '<button type="button" class="pj-zoom__btn pj-zoom__next" aria-label="Imagen siguiente">' + ICON.next + '</button>' +
            '<div class="pj-zoom__count" aria-live="polite"></div>';
        document.body.appendChild(box);

        img = box.querySelector('.pj-zoom__img');
        btnClose = box.querySelector('.pj-zoom__close');
        btnPrev = box.querySelector('.pj-zoom__prev');
        btnNext = box.querySelector('.pj-zoom__next');
        counter = box.querySelector('.pj-zoom__count');

        btnClose.addEventListener('click', function (e) { e.stopPropagation(); close(); });
        btnPrev.addEventListener('click', function (e) { e.stopPropagation(); go(-1); });
        btnNext.addEventListener('click', function (e) { e.stopPropagation(); go(1); });

        box.addEventListener('pointerdown', onDown);
        box.addEventListener('pointermove', onMove);
        box.addEventListener('pointerup', onUp);
        box.addEventListener('pointercancel', onUp);
        box.addEventListener('wheel', function (e) {
            e.preventDefault();
            var f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
            zoomAt(e.clientX, e.clientY, z.s * f, false);
        }, { passive: false });
    }

    /* ---------- Geometría ---------- */
    function fit(nw, nh) {
        var vw = window.innerWidth, vh = window.innerHeight;
        var padX = vw < 700 ? 12 : Math.max(vw * 0.06, 16);
        var pad = vw < 700 ? 64 : 72;                         // espacio arriba/abajo (simétrico)
        var maxW = vw - 2 * padX, maxH = vh - 2 * pad;
        var k = Math.min(maxW / nw, maxH / nh);
        var w = nw * k, h = nh * k;
        base = { x: (vw - w) / 2, y: (vh - h) / 2, w: w, h: h };
        maxZ = Math.max(2, Math.min(5, (nw / w) * 2));          // hasta ~2x el tamaño real: sin pasarse de borroso
        img.style.width = w + 'px';
        img.style.height = h + 'px';
        img.style.left = base.x + 'px';
        img.style.top = base.y + 'px';
    }

    function clamp() {
        var vw = window.innerWidth, vh = window.innerHeight;
        var W = base.w * z.s, H = base.h * z.s;
        var L = base.x + z.x, T = base.y + z.y;
        L = W <= vw ? (vw - W) / 2 : Math.min(0, Math.max(vw - W, L));
        T = H <= vh ? (vh - H) / 2 : Math.min(0, Math.max(vh - H, T));
        z.x = L - base.x;
        z.y = T - base.y;
    }

    function apply(smooth) {
        img.style.transition = smooth ? 'transform .4s ' + EASE : 'none';
        img.style.transform = 'translate3d(' + z.x + 'px,' + z.y + 'px,0) scale(' + z.s + ')';
    }

    function zoomAt(px, py, s2, smooth) {
        s2 = Math.max(1, Math.min(maxZ, s2));
        var ux = (px - (base.x + z.x)) / z.s;
        var uy = (py - (base.y + z.y)) / z.s;
        z.s = s2;
        z.x = px - ux * s2 - base.x;
        z.y = py - uy * s2 - base.y;
        clamp();
        apply(smooth && !reduce);
        refreshCursor();
    }

    function toggle(px, py) {
        zoomAt(px, py, z.s > 1.01 ? 1 : Math.min(CLICKZ, maxZ), true);
    }

    function natural(t) {
        var nw = t.naturalWidth, nh = t.naturalHeight;
        if (!nw || !nh) { var r = t.getBoundingClientRect(); nw = r.width || 1; nh = r.height || 1; }
        return { w: nw, h: nh };
    }

    /* Transformación que hace coincidir el visor con la miniatura (efecto de expansión) */
    function thumbTransform(r) {
        var sc = Math.max(r.width / base.w, r.height / base.h);
        var tx = r.left + r.width / 2 - base.x - (base.w * sc) / 2;
        var ty = r.top + r.height / 2 - base.y - (base.h * sc) / 2;
        return 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + sc + ')';
    }

    /* ---------- Abrir / cerrar ---------- */
    function openFrom(t) {
        build();
        clearTimeout(closeTimer);
        items = [].slice.call(document.querySelectorAll(SEL));
        index = Math.max(0, items.indexOf(t));
        thumb = t;

        var r = t.getBoundingClientRect();
        var n = natural(t);

        img.alt = t.alt || '';
        img.src = t.getAttribute('data-full') || t.currentSrc || t.src;
        z = { s: 1, x: 0, y: 0 };
        fit(n.w, n.h);

        // posición inicial = miniatura
        img.style.transition = 'none';
        img.style.transform = thumbTransform(r);

        var sb = window.innerWidth - document.documentElement.clientWidth;   // evita el salto al quitar la barra de scroll
        if (sb > 0) document.documentElement.style.paddingRight = sb + 'px';
        document.documentElement.classList.add('pj-lock');

        box.classList.toggle('is-single', items.length < 2);
        updateCounter();
        box.setAttribute('aria-hidden', 'false');
        box.classList.add('is-open');
        isOpen = true;
        t.style.visibility = 'hidden';

        void img.offsetWidth;   // fuerza el cálculo antes de animar
        img.style.transition = reduce ? 'none' : 'transform ' + DUR + 'ms ' + EASE;
        img.style.transform = 'translate3d(0,0,0) scale(1)';
        btnClose.focus({ preventScroll: true });
    }

    function close(instant) {
        if (!isOpen) return;
        isOpen = false;
        pointers = {}; drag = null; pinch = null;
        var t = thumb;

        if (t && !instant) {
            var r = t.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) {
                try { t.scrollIntoView({ block: 'center', behavior: 'instant' }); }
                catch (e) { t.scrollIntoView({ block: 'center' }); }
                r = t.getBoundingClientRect();
            }
            img.style.transition = reduce ? 'none' : 'transform ' + DUR + 'ms ' + EASE;
            img.style.transform = thumbTransform(r);
        }
        box.classList.remove('is-open');
        box.setAttribute('aria-hidden', 'true');
        hoverTarget = null;
        setCursorMode('');

        closeTimer = setTimeout(function () {
            if (isOpen) return;
            if (t) t.style.visibility = '';
            document.documentElement.classList.remove('pj-lock');
            document.documentElement.style.paddingRight = '';
            if (t && t.focus) { try { t.focus({ preventScroll: true }); } catch (e) {} }
        }, instant ? 0 : DUR);
    }

    /* ---------- Navegar entre imágenes ---------- */
    function updateCounter() {
        counter.textContent = (index + 1) + ' / ' + items.length;
    }

    function go(d) {
        if (!isOpen || items.length < 2 || busy) return;
        busy = true;
        if (thumb) thumb.style.visibility = '';
        index = (index + d + items.length) % items.length;
        thumb = items[index];
        var t = thumb;

        img.style.transition = 'opacity .18s ease';
        img.style.opacity = '0';

        var pre = new Image();
        var done = false;
        function show() {
            if (done) return; done = true;
            var n = natural(t);
            img.alt = t.alt || '';
            img.src = pre.src || t.currentSrc || t.src;
            z = { s: 1, x: 0, y: 0 };
            fit(n.w, n.h);
            apply(false);
            t.style.visibility = 'hidden';
            updateCounter();
            void img.offsetWidth;
            img.style.transition = 'opacity .25s ease';
            img.style.opacity = '1';
            busy = false;
            refreshCursor();
        }
        pre.onload = pre.onerror = function () { setTimeout(show, 120); };
        pre.src = t.getAttribute('data-full') || t.currentSrc || t.src;
        setTimeout(show, 1500);   // red de seguridad
    }

    /* ---------- Gestos: clic, arrastre, pellizco, deslizar ---------- */
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

    function onDown(e) {
        if (!isOpen || e.target.closest('.pj-zoom__btn')) return;
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        try { box.setPointerCapture(e.pointerId); } catch (err) {}
        var ids = Object.keys(pointers);
        if (ids.length === 2) {
            pinch = { d0: dist(pointers[ids[0]], pointers[ids[1]]) || 1, s0: z.s };
            drag = null;
        } else if (ids.length === 1) {
            drag = { sx: e.clientX, sy: e.clientY, ox: z.x, oy: z.y, moved: false, onImg: e.target === img };
        }
    }

    function onMove(e) {
        if (!isOpen) return;
        if (pointers[e.pointerId]) { pointers[e.pointerId].x = e.clientX; pointers[e.pointerId].y = e.clientY; }
        var ids = Object.keys(pointers);
        if (pinch && ids.length >= 2) {
            var a = pointers[ids[0]], b = pointers[ids[1]];
            zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.s0 * dist(a, b) / pinch.d0, false);
            return;
        }
        if (drag) {
            var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
            if (!drag.moved && Math.hypot(dx, dy) > 6) drag.moved = true;
            if (drag.moved && z.s > 1.01) {
                z.x = drag.ox + dx;
                z.y = drag.oy + dy;
                clamp();
                apply(false);
            }
        }
    }

    function onUp(e) {
        if (!isOpen) return;
        delete pointers[e.pointerId];
        if (pinch) {
            if (Object.keys(pointers).length < 2) { pinch = null; drag = null; if (z.s < 1.01) zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1, true); }
            return;
        }
        if (!drag) return;
        var d = drag; drag = null;
        if (e.type === 'pointercancel') return;
        if (!d.moved) {
            if (e.target.closest('.pj-zoom__btn')) return;
            if (d.onImg) toggle(e.clientX, e.clientY);   // clic sobre la imagen: acerca / aleja
            else close();                                // clic en el fondo: cierra
        } else if (z.s <= 1.01) {
            var dx = e.clientX - d.sx, dy = e.clientY - d.sy;
            if (Math.abs(dx) > 60 && Math.abs(dy) < 70) go(dx < 0 ? 1 : -1);   // deslizar
        }
    }

    /* ---------- Cursor personalizado ---------- */
    function setCursorMode(mode) {
        var c = document.getElementById('cursor');
        if (!c) return;
        c.classList.remove('pj-in', 'pj-out', 'pj-btn');
        if (mode) c.classList.add('pj-' + mode);
    }

    function refreshCursor() {
        var t = hoverTarget;
        if (!t || !t.closest) { setCursorMode(''); return; }
        if (isOpen) {
            if (t.closest('.pj-zoom__btn')) setCursorMode('btn');
            else if (t === img) setCursorMode(z.s > 1.01 ? 'out' : 'in');
            else setCursorMode('');
        } else {
            setCursorMode(t.closest(SEL) ? 'in' : '');
        }
    }

    document.addEventListener('mouseover', function (e) { hoverTarget = e.target; refreshCursor(); });

    /* ---------- Entradas globales (delegación) ---------- */
    document.addEventListener('click', function (e) {
        if (isOpen || !e.target.closest) return;
        var t = e.target.closest(SEL);
        if (!t) return;
        e.preventDefault();
        openFrom(t);
    });

    document.addEventListener('keydown', function (e) {
        if (isOpen) {
            if (e.key === 'Escape') { e.preventDefault(); close(); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
            else if (e.key === '+' || e.key === '=') zoomAt(window.innerWidth / 2, window.innerHeight / 2, z.s * 1.4, true);
            else if (e.key === '-') zoomAt(window.innerWidth / 2, window.innerHeight / 2, z.s / 1.4, true);
            else if (e.key === 'Tab') {                 // el foco se queda dentro del visor
                var f = [btnClose, btnPrev, btnNext].filter(function (b) { return b.offsetParent !== null; });
                var i = f.indexOf(document.activeElement);
                e.preventDefault();
                f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
            }
            return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches(SEL)) {
            e.preventDefault();
            openFrom(e.target);
        }
    });

    window.addEventListener('resize', function () {
        if (!isOpen || !thumb) return;
        var n = natural(thumb);
        z = { s: 1, x: 0, y: 0 };
        fit(n.w, n.h);
        apply(false);
    });

    /* ---------- Accesibilidad de las miniaturas + Barba ---------- */
    function prepare(root) {
        [].forEach.call((root || document).querySelectorAll(SEL), function (im) {
            if (im.getAttribute('tabindex') === null) im.setAttribute('tabindex', '0');
            im.setAttribute('role', 'button');
            im.setAttribute('aria-label', 'Ampliar imagen' + (im.alt ? ': ' + im.alt : ''));
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { prepare(); });
    } else {
        prepare();
    }

    if (window.barba && window.barba.hooks) {
        window.barba.hooks.beforeLeave(function () { close(true); });
        window.barba.hooks.afterEnter(function (data) { prepare(data && data.next && data.next.container); });
    }
})();
