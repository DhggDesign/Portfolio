
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasGsap = typeof window.gsap !== 'undefined';
    var html = document.documentElement;

    /* ---------- Preloader (solo 1ª visita de la sesión) ---------- */

    function runPreloader(done) {
        var pre = document.getElementById('preloader');
        var num = document.getElementById('preloader-count');

        function finish() {
            html.classList.remove('hm-loading');
            try { sessionStorage.setItem('hmLoaded', '1'); } catch (e) {}
        }

        if (!html.classList.contains('hm-loading') || !pre || !num || !hasGsap || reduceMotion) {
            finish();
            done();
            return;
        }

        var counter = { v: 0 };
        var introStarted = false;

        function startIntro() {
            if (introStarted) return;
            introStarted = true;
            done();
        }

        gsap.timeline({
            onComplete: function () {
                gsap.set(pre, { clearProps: 'all' });
                finish();
                startIntro();
            }
        })
            .to(counter, {
                v: 100,
                duration: 1.4,
                ease: 'power2.inOut',
                onUpdate: function () { num.textContent = Math.round(counter.v); }
            })
            .to(pre, { yPercent: -100, duration: 0.85, ease: 'power4.inOut' }, '+=0.15')
            .add(startIntro, '-=0.4');
    }

    /* ---------- Entrada del hero (un único momento orquestado) ---------- */

    function playIntro(root) {
        if (!hasGsap || reduceMotion) return;

        var q = function (s) { return root.querySelectorAll(s); };

        gsap.timeline({ defaults: { ease: 'power4.out' } })
            .from(q('.hm-badge'), { y: 16, opacity: 0, duration: 0.6 })
            .from(q('.hm-line__in'), { yPercent: 115, duration: 1, stagger: 0.12 }, '<0.1')
            .from(q('.hm-chip'), {
                scale: 0,
                rotate: -20,
                duration: 0.7,
                stagger: 0.12,
                ease: 'back.out(2)',
                transformOrigin: '50% 50%'
            }, '-=0.6')
            .from(q('.hm-hero__foot > *'), { y: 20, opacity: 0, duration: 0.7, stagger: 0.1 }, '-=0.5');
    }

    /* ---------- Carrusel de proyectos ---------- */

    function initCarousel(root) {
        var track = root.querySelector('#works-track');
        if (!track) return;

        var prev = root.querySelector('#works-prev');
        var next = root.querySelector('#works-next');

        function step() {
            var card = track.querySelector('.hm-card');
            if (!card) return track.clientWidth * 0.8;
            var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
            return card.getBoundingClientRect().width + gap;
        }

        function updateButtons() {
            var max = track.scrollWidth - track.clientWidth - 2;
            if (prev) prev.disabled = track.scrollLeft <= 2;
            if (next) next.disabled = track.scrollLeft >= max;
        }

        if (prev) prev.addEventListener('click', function () {
            track.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' });
        });
        if (next) next.addEventListener('click', function () {
            track.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' });
        });

        track.addEventListener('scroll', updateButtons, { passive: true });
        window.addEventListener('resize', updateButtons);
        updateButtons();

        /* Arrastrar con el ratón (en táctil ya funciona de forma nativa) */
        var startX = 0, startLeft = 0, down = false, moved = false;

        track.addEventListener('dragstart', function (e) { e.preventDefault(); });

        track.addEventListener('pointerdown', function (e) {
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            down = true;
            moved = false;
            startX = e.clientX;
            startLeft = track.scrollLeft;
        });

        window.addEventListener('pointermove', function (e) {
            if (!down) return;
            var dx = e.clientX - startX;
            if (Math.abs(dx) > 5) {
                moved = true;
                track.classList.add('is-dragging');
            }
            if (moved) track.scrollLeft = startLeft - dx;
        });

        window.addEventListener('pointerup', function () {
            if (!down) return;
            down = false;
            track.classList.remove('is-dragging');
        });

        /* Si se arrastró, no abrir el enlace de la tarjeta */
        track.addEventListener('click', function (e) {
            if (moved) {
                e.preventDefault();
                e.stopPropagation();
                moved = false;
            }
        }, true);
    }

    /* ---------- Init ---------- */

    function initHome() {
        var root = document.querySelector('[data-barba-namespace="home"]');
        if (!root || root.dataset.hmInit) return;
        root.dataset.hmInit = '1';

        initCarousel(root);
        runPreloader(function () { playIntro(root); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHome);
    } else {
        initHome();
    }

    /* Al volver a la home mediante Barba (si este archivo está cargado en esa página) */
    if (window.barba && window.barba.hooks) {
        window.barba.hooks.afterEnter(function (data) {
            if (data && data.next && data.next.namespace === 'home') initHome();
        });
    }


    /* ---------- Carrusel de HERRAMIENTAS ---------- */


(function () {
    'use strict';

    function initToolsCarousel() {
        var viewport = document.getElementById('tools-carousel');

        if (!viewport || viewport.dataset.initialized === 'true') {
            return;
        }

        var track = viewport.querySelector('.hm-tools__track');
        var originalGroup = track && track.querySelector('.hm-tools__group');

        if (!track || !originalGroup) {
            return;
        }

        // Duplicar el grupo para conseguir un bucle continuo
        var clone = originalGroup.cloneNode(true);

        clone.setAttribute('aria-hidden', 'true');

        // Evitar que las imágenes duplicadas interfieran
        clone.querySelectorAll('img').forEach(function (img) {
            img.alt = '';
            img.setAttribute('loading', 'lazy');
        });

        track.appendChild(clone);

        viewport.dataset.initialized = 'true';
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initToolsCarousel);
    } else {
        initToolsCarousel();
    }
})();

    /* ---------- Init ---------- */

    function initHome() {
        var root = document.querySelector('[data-barba-namespace="home"]');
        if (!root || root.dataset.hmInit) return;
        root.dataset.hmInit = '1';

        initCarousel(root);
        runPreloader(function () { playIntro(root); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHome);
    } else {
        initHome();
    }

    /* Al volver a la home mediante Barba (si este archivo está cargado en esa página) */
    if (window.barba && window.barba.hooks) {
        window.barba.hooks.afterEnter(function (data) {
            if (data && data.next && data.next.namespace === 'home') initHome();
        });
    }
})();
