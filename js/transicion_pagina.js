/* =========================================================
   TRANSICIÓN ENTRE PÁGINAS
   Cortinilla de paneles + título de la página de destino.

   · Al pulsar un enlace interno, 5 paneles suben y cubren la pantalla,
     aparece el nombre de la página y se carga la siguiente.
   · La página nueva llega ya cubierta, y los paneles se retiran
     mientras el contenido entra con una animación suave.
   · Cada página se carga completa (con su CSS, su barra, su footer y
     sus scripts), así que no depende de Barba.

   Colócalo en el <head> de cada página, así la cubierta se pinta
   antes que el contenido y no hay parpadeo:
       <script src="js/transicion_pagina.js"></script>
========================================================= */
(function () {
    'use strict';
    if (window.__ptLoaded) return;
    window.__ptLoaded = true;

    var doc = document, html = doc.documentElement;
    var KEY = 'ptNav';
    var N = 5;                 // número de paneles
    var STAG = 55;             // retardo entre paneles (ms)
    var EXIT = 900;            // duración de la salida antes de cambiar de página (ms)
    var HOLD = 320;            // tiempo mínimo que se ve el título al llegar (ms)
    var INK = '#292D32';       // color de la cortinilla (el de tu preloader)
    var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

    var overlay = null, leaving = false, failTimer = 0;

    /* ---------- Estilos (se inyectan desde aquí: un solo archivo) ---------- */
    var css = [
        /* cubierta instantánea mientras llega la página (antes de que exista el <body>) */
        'html.pt-in::before{content:"";position:fixed;inset:0;z-index:999990;background:' + INK + ';animation:ptFail 0s linear 4.5s forwards}',
        '@keyframes ptFail{to{opacity:0;visibility:hidden}}',
        'html.pt-active .menu-toggle{visibility:hidden}',

        '.pt{position:fixed;inset:0;z-index:999990;overflow:hidden;color:#fff;--pt-pad:clamp(20px,5vw,72px);touch-action:none;',
        "font-family:'Bricolage Grotesque','Space Grotesk',system-ui,sans-serif}",

        /* paneles */
        '.pt__panel{position:absolute;top:0;bottom:0;background:' + INK + ';transform:scaleY(0);transform-origin:50% 100%;',
        'will-change:transform;transition:transform 650ms cubic-bezier(.76,0,.24,1)}',
        '.pt--down .pt__panel{transform-origin:50% 0}',
        '.pt.is-covering .pt__panel,.pt.is-covered .pt__panel{transform:scaleY(1)}',
        '.pt.is-covered .pt__panel{transition:none}',
        '.pt.is-leaving .pt__panel{transform:scaleY(0);transform-origin:50% 0}',
        '.pt--down.is-leaving .pt__panel{transform-origin:50% 100%}',

        /* título + etiqueta */
        '.pt__info{position:absolute;left:var(--pt-pad);right:var(--pt-pad);bottom:calc(var(--pt-pad) + 6px);display:flex;flex-direction:column;gap:16px;pointer-events:none}',
        ".pt__cap{overflow:hidden;font:500 1rem/1.2 'Inter',system-ui,sans-serif;opacity:.75}",
        '.pt__title{overflow:hidden;font-weight:800;font-size:clamp(3rem,12vw,10rem);line-height:.96;letter-spacing:-.045em;padding-bottom:.08em}',
        '.pt__cap>span,.pt__title>span{display:block;transform:translateY(112%);transition:transform 700ms cubic-bezier(.16,1,.3,1)}',
        '.pt.is-covering .pt__title>span{transform:none;transition-delay:.3s}',
        '.pt.is-covering .pt__cap>span{transform:none;transition-delay:.4s}',
        '.pt.is-covered .pt__title>span,.pt.is-covered .pt__cap>span{transform:none;transition:none}',
        '.pt.is-leaving .pt__title>span,.pt.is-leaving .pt__cap>span{transform:translateY(-112%);transition:transform 500ms cubic-bezier(.65,0,.35,1)}',

        /* barra de progreso inferior */
        '.pt__bar{position:absolute;left:0;bottom:0;width:100%;height:3px;background:#fff;transform:scaleX(0);transform-origin:0 50%;',
        'transition:transform ' + EXIT + 'ms cubic-bezier(.65,0,.35,1)}',
        '.pt.is-covering .pt__bar{transform:scaleX(1)}',
        '.pt.is-covered .pt__bar{transform:scaleX(1);transition:none}',
        '.pt.is-leaving .pt__bar{transform-origin:100% 50%;transform:scaleX(0);transition:transform 600ms cubic-bezier(.65,0,.35,1)}',

        /* movimiento reducido: solo un fundido */
        '.pt--reduced .pt__panel{transform:none;opacity:0;transition:opacity 180ms linear}',
        '.pt--reduced.is-covering .pt__panel,.pt--reduced.is-covered .pt__panel{opacity:1}',
        '.pt--reduced.is-leaving .pt__panel{opacity:0}',
        '.pt--reduced .pt__info,.pt--reduced .pt__bar{display:none}',

        /* entrada del contenido al retirarse la cortinilla */
        '@keyframes ptRise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}',
        '@media (prefers-reduced-motion:no-preference){',
        'html.pt-enter body:not(.home-page) main>:not(.case):not(.custom-navbar):not(script):not(style){animation:ptRise 1s cubic-bezier(.16,1,.3,1) .15s both}',
        'html.pt-enter .case-hero>*{animation:ptRise 1.1s cubic-bezier(.16,1,.3,1) .15s both}',
        'html.pt-enter .case-hero>:nth-child(2){animation-delay:.3s}',
        '}'
    ].join('\n');

    var style = doc.createElement('style');
    style.id = 'pt-style';
    style.textContent = css;
    (doc.head || html).appendChild(style);

    /* ---------- ¿Llegamos desde una transición? ---------- */
    var arrival = null;
    try {
        var raw = sessionStorage.getItem(KEY);
        if (raw) {
            sessionStorage.removeItem(KEY);
            var parsed = JSON.parse(raw);
            if (parsed && Date.now() - parsed.t < 8000) arrival = parsed;
        }
    } catch (e) {}
    if (arrival) html.classList.add('pt-in');

    /* ---------- Utilidades ---------- */
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    var NAMES = {
        'index': 'Inicio',
        'work': 'Proyectos',
        'contact': 'Contact | BIO',
        'filma': 'Filma',
        'anacroniss': 'Anacroniss',
        'ember': 'Ember & Oak',
        'types_2023': 'Types 2023',
        'rediseño_id_guretruck': 'Guretruck',
        'oneo': 'Oneo',
        'En': 'English',
    };

    function fileKey(a) {
        var f = a.pathname.split('/').pop() || 'index.html';
        try { f = decodeURIComponent(f); } catch (e) {}
        return f.replace(/\.html?$/i, '').toLowerCase();
    }

    function labelFor(a) {
        var custom = a.getAttribute('data-pt-label');
        if (custom) return custom;
        var k = fileKey(a);
        if (NAMES[k]) return NAMES[k];
        var t = a.querySelector && a.querySelector('.work-name, h2, h3, h4');
        var txt = (t ? t.textContent : a.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt && txt.length <= 28) return txt;
        return k.replace(/[_-]+/g, ' ');
    }

    function isInternal(a) {
        if (a.target && a.target !== '_self') return false;
        if (a.hasAttribute('download')) return false;
        if (a.protocol !== 'http:' && a.protocol !== 'https:' && a.protocol !== 'file:') return false;
        if (a.protocol !== location.protocol || a.host !== location.host) return false;
        var h = a.getAttribute('href');
        if (!h || h.charAt(0) === '#') return false;
        if (a.pathname === location.pathname && a.search === location.search) return false;
        return true;
    }

    /* ---------- Construcción de la cortinilla ---------- */
    function build(label, dir, covered) {
        removeOverlay();
        var o = doc.createElement('div');
        o.className = 'pt' + (dir === 'down' ? ' pt--down' : '') + (reduce ? ' pt--reduced' : '') + (covered ? ' is-covered' : '');
        o.setAttribute('aria-hidden', 'true');

        var panels = '';
        for (var i = 0; i < N; i++) {
            panels += '<i class="pt__panel" style="left:' + (i * 100 / N) + '%;width:calc(' + (100 / N) + '% + 1px);transition-delay:' + (i * STAG) + 'ms"></i>';
        }
        var safe = String(label || '').replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
        o.innerHTML = panels +
            '<div class="pt__info"><div class="pt__cap"><span>Portfolio</span></div>' +
            '<div class="pt__title"><span>' + safe + '</span></div></div>' +
            '<div class="pt__bar"></div>';

        doc.body.appendChild(o);
        overlay = o;
        return o;
    }

    function removeOverlay() {
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        overlay = null;
    }

    function reset() {
        clearTimeout(failTimer);
        leaving = false;
        removeOverlay();
        html.classList.remove('pt-in', 'pt-active', 'pt-enter');
    }

    /* ---------- SALIDA: cubrir y navegar ---------- */
    function go(url, label, dir) {
        if (leaving) return;
        leaving = true;
        html.classList.add('pt-active');

        var o = build(label, dir, false);
        void o.offsetWidth;                         // fuerza el estado inicial antes de animar
        o.classList.add('is-covering');

        try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), label: label, dir: dir })); } catch (e) {}

        setTimeout(function () { location.assign(url); }, reduce ? 200 : EXIT);
        failTimer = setTimeout(reset, 6000);        // si la navegación se cancela, se quita la cortinilla
    }

    doc.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || !isInternal(a)) return;
        e.preventDefault();
        var toHome = fileKey(a) === 'index';
        go(a.href, labelFor(a), toHome ? 'down' : 'up');
    });

    /* Precarga de la página al pasar el ratón: la llegada es más rápida */
    var warmed = {};
    function warm(e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || !isInternal(a) || warmed[a.href] || a.protocol === 'file:') return;
        warmed[a.href] = true;
        var l = doc.createElement('link');
        l.rel = 'prefetch';
        l.href = a.href;
        doc.head.appendChild(l);
    }
    doc.addEventListener('mouseover', warm, { passive: true });
    doc.addEventListener('touchstart', warm, { passive: true });

    /* ---------- LLEGADA: retirar la cortinilla ---------- */
    function arrive() {
        if (!arrival) return;
        var o = build(arrival.label, arrival.dir, true);   // ya cubierta, sin animación
        html.classList.remove('pt-in');                    // misma pintada: no hay parpadeo
        html.classList.add('pt-active');

        var fonts = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
        Promise.all([Promise.race([fonts, wait(1500)]), wait(reduce ? 60 : HOLD)]).then(function () {
            o.classList.remove('is-covered');
            o.classList.add('is-leaving');
            html.classList.add('pt-enter');
            setTimeout(function () {
                if (overlay === o) removeOverlay();
                html.classList.remove('pt-active');
            }, reduce ? 260 : 1250);
            setTimeout(function () { html.classList.remove('pt-enter'); }, 2800);
        });
        failTimer = setTimeout(reset, 7000);               // seguro por si algo falla
    }

    if (doc.readyState === 'loading') {
        doc.addEventListener('DOMContentLoaded', arrive);
    } else {
        arrive();
    }

    /* Al volver atrás desde el historial (caché de página) no debe quedar nada cubriendo */
    window.addEventListener('pageshow', function (e) { if (e.persisted) reset(); });
})();
