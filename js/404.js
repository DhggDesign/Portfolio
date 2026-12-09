/* =========================================================
   PÁGINA 404
   1) Animación WebM: oculta el recuadro de reserva cuando carga
      (y usa un WebP animado si el navegador no reproduce WebM).
   2) Textos en ES / EN.
   3) Muestra la dirección que no se ha encontrado.
========================================================= */
(function () {
    'use strict';

    /* ---------- 1) ANIMACIÓN ---------- */
    var slot  = document.getElementById('e404-anim');
    var video = slot && slot.querySelector('video');
    var img   = slot && slot.querySelector('img');

    function ready() { slot.classList.add('has-video'); }

    if (video) {
        if (video.canPlayType && !video.canPlayType('video/webm')) {
            // Safari antiguo: sin WebM. Usa el WebP animado si existe.
            video.hidden = true;
            if (img && img.dataset.src) {
                img.addEventListener('load', function () { img.hidden = false; ready(); });
                img.src = img.dataset.src;
            }
        } else {
            video.addEventListener('loadeddata', ready);
            if (video.readyState >= 2) ready();
        }
    }

    /* ---------- 2) IDIOMA ---------- */
    var html = document.documentElement;
    var switchLinks = document.querySelectorAll('.lang-switch [data-lang]');

    function setLang(lang) {
        html.lang = lang;
        document.querySelectorAll('[data-es]').forEach(function (el) {
            var txt = el.getAttribute('data-' + lang);
            if (txt != null) el.textContent = txt;
        });
        if (slot) slot.setAttribute('data-placeholder', slot.getAttribute('data-placeholder-' + lang) || '');
        document.title = lang === 'en' ? 'Page not found | Dharman' : 'Página no encontrada | Dharman';
        switchLinks.forEach(function (a) {
            a.classList.toggle('active', a.getAttribute('data-lang') === lang);
        });
        try { localStorage.setItem('lang404', lang); } catch (e) {}
    }

    var saved = null;
    try { saved = localStorage.getItem('lang404'); } catch (e) {}
    setLang(saved || ((navigator.language || 'es').toLowerCase().indexOf('en') === 0 ? 'en' : 'es'));

    switchLinks.forEach(function (a) {
        a.addEventListener('click', function (e) {
            e.preventDefault();
            setLang(a.getAttribute('data-lang'));
        });
    });

    /* ---------- 3) DIRECCIÓN NO ENCONTRADA ---------- */
    var box  = document.getElementById('e404-path');
    var code = document.getElementById('e404-url');
    if (box && code && location.protocol !== 'file:' && location.pathname !== '/404.html') {
        code.textContent = location.pathname + location.search;
        box.hidden = false;
    }

    /* ---------- Barra de navegación visible ---------- */
    var nav = document.getElementById('navbar');
    if (nav) nav.classList.add('nav-visible');
})();
