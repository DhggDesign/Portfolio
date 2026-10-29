/* Animación de entrada de las páginas de proyecto (progresiva: sin JS todo se ve igual).
   Compatible con Barba. */
(function () {
    'use strict';
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var SEL = '.case-hero > *, .case-about > *, .case-label, .case-fig, .case-end > *';

    function init(root) {
        var scope = root || document;
        var els = [].slice.call(scope.querySelectorAll(SEL));
        if (!els.length || reduce || !('IntersectionObserver' in window)) return;

        // lo que ya se ve al cargar no se oculta (evita parpadeos)
        var vh = window.innerHeight;
        els.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.top < vh * 0.92 && r.bottom > 0) el.classList.add('is-visible');
        });
        document.documentElement.classList.add('js-reveal');

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

        els.forEach(function (el) { if (!el.classList.contains('is-visible')) io.observe(el); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { init(); });
    } else {
        init();
    }

    if (window.barba && window.barba.hooks) {
        window.barba.hooks.afterEnter(function (data) { init(data && data.next && data.next.container); });
    }
})();
