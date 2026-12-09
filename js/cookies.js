/* =========================================================
   AVISO DE COOKIES
   Un solo archivo (JS + estilos). Se enlaza al final de cada página:
       <script src="js/cookies.js" defer></script>

   · Guarda la elección en localStorage ("cookieConsent": accepted | rejected).
   · No vuelve a aparecer una vez elegida. Caduca a los 6 meses.
   · Espera a que termine el preloader / la transición de página.
   · Si quieres cargar analítica solo con consentimiento, escucha:
       document.addEventListener('cookieconsent', e => {
         if (e.detail.status === 'accepted') { cargar_Analytics(); }
       });
   · Para reabrirlo (por ejemplo desde el footer):
       <a href="#" data-cookie-settings>Cookies</a>
========================================================= */
(function () {
    'use strict';
    if (window.__ckLoaded) return;
    window.__ckLoaded = true;

    var KEY = 'cookieConsent';
    var MAX_AGE = 1000 * 60 * 60 * 24 * 180; // 6 meses
    var doc = document, html = doc.documentElement;
    var banner = null;

    /* ---------- Almacenamiento ---------- */
    function read() {
        try {
            var raw = localStorage.getItem(KEY);
            if (!raw) return null;
            var d = JSON.parse(raw);
            if (!d || !d.status || (Date.now() - d.date) > MAX_AGE) return null;
            return d;
        } catch (e) { return null; }
    }
    function save(status) {
        try { localStorage.setItem(KEY, JSON.stringify({ status: status, date: Date.now() })); } catch (e) {}
        doc.dispatchEvent(new CustomEvent('cookieconsent', { detail: { status: status } }));
    }

    /* ---------- Estilos ---------- */
    var css = [
        '.ck{position:fixed;left:50%;bottom:max(20px,env(safe-area-inset-bottom,0px));z-index:999980;',
        'width:min(560px,calc(100vw - 32px));box-sizing:border-box;padding:22px 24px 20px;',
        'background:#fff;color:#292D32;border:1px solid rgba(41,45,50,.16);border-radius:18px;',
        "box-shadow:0 24px 60px -18px rgba(17,17,17,.28),0 2px 8px rgba(17,17,17,.06);font-family:'Inter',system-ui,sans-serif;",
        'transform:translate(-50%,24px);opacity:0;visibility:hidden;',
        'transition:transform .7s cubic-bezier(.16,1,.3,1),opacity .5s ease,visibility 0s linear .7s}',
        '.ck.is-in{transform:translate(-50%,0);opacity:1;visibility:visible;transition-delay:0s}',
        '.ck *{box-sizing:border-box}',
        ".ck__title{margin:0 0 6px;font:700 1.05rem/1.2 'Bricolage Grotesque','Space Grotesk','Inter',system-ui,sans-serif;letter-spacing:-.02em}",
        '.ck__text{margin:0 0 18px;font-size:.88rem;line-height:1.55;color:rgba(41,45,50,.78)}',
        '.ck__text a{color:inherit;text-decoration:underline;text-underline-offset:3px}',
        '.ck__actions{display:flex;gap:10px;flex-wrap:wrap}',
        ".ck__btn{flex:1 1 140px;appearance:none;border:1px solid #292D32;border-radius:999px;padding:12px 20px;",
        "font:600 .88rem/1 'Inter',system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;",
        'transition:background .25s ease,color .25s ease,transform .25s ease}',
        '.ck__btn--ok{background:#292D32;color:#fff}',
        '.ck__btn--ok:hover{background:#111;transform:translateY(-1px)}',
        '.ck__btn--no{background:transparent;color:#292D32}',
        '.ck__btn--no:hover{background:#292D32;color:#fff}',
        '.ck__btn:focus-visible{outline:2px solid #292D32;outline-offset:3px}',
        '@media (max-width:520px){.ck{padding:18px 18px 16px;border-radius:16px}.ck__btn{flex:1 1 100%}}',
        '@media (prefers-reduced-motion:reduce){.ck{transition:opacity .2s linear,visibility 0s linear .2s;transform:translate(-50%,0)}}'
    ].join('');

    function injectCSS() {
        if (doc.getElementById('ck-style')) return;
        var s = doc.createElement('style');
        s.id = 'ck-style';
        s.textContent = css;
        doc.head.appendChild(s);
    }

    /* ---------- Aviso ---------- */
    function build() {
        if (banner) return banner;
        injectCSS();
        banner = doc.createElement('div');
        banner.className = 'ck';
        banner.setAttribute('role', 'dialog');
        banner.setAttribute('aria-live', 'polite');
        banner.setAttribute('aria-labelledby', 'ck-title');
        banner.innerHTML =
            '<h2 class="ck__title" id="ck-title">Usamos cookies</h2>' +
            '<p class="ck__text">Utilizo cookies propias y de terceros para que la web funcione correctamente ' +
            'y para entender cómo se usa y mejorarla. Puedes aceptarlas todas o quedarte solo con las necesarias.</p>' +
            '<div class="ck__actions">' +
            '<button type="button" class="ck__btn ck__btn--no" data-ck="rejected">Solo necesarias</button>' +
            '<button type="button" class="ck__btn ck__btn--ok" data-ck="accepted">Aceptar todas</button>' +
            '</div>';
        banner.addEventListener('click', function (e) {
            var b = e.target.closest('[data-ck]');
            if (!b) return;
            save(b.getAttribute('data-ck'));
            hide();
        });
        doc.body.appendChild(banner);
        return banner;
    }

    function show() {
        build();
        // doble frame para que la transición de entrada se dispare
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { banner.classList.add('is-in'); });
        });
    }

    function hide() {
        if (!banner) return;
        banner.classList.remove('is-in');
        var b = banner;
        setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 900);
        banner = null;
    }

    /* Espera a que no haya preloader ni cortinilla de transición */
    function whenIdle(cb) {
        var tries = 0;
        (function check() {
            var busy = html.classList.contains('hm-loading') ||
                       html.classList.contains('pt-in') ||
                       html.classList.contains('pt-active');
            if (!busy || ++tries > 40) return cb();
            setTimeout(check, 250);
        })();
    }

    function init() {
        doc.addEventListener('click', function (e) {
            var t = e.target.closest && e.target.closest('[data-cookie-settings]');
            if (!t) return;
            e.preventDefault();
            show();
        });
        if (read()) return;
        whenIdle(function () { setTimeout(show, 900); });
    }

    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
})();
