/* Personaje del hero: WebM con alfa (Chrome/Edge/Firefox) o WebP animado (Safari).
   Funciona también con Barba (se reactiva en cada entrada a la home). */
(function () {
  function init(root) {
    var scope = root || document;
    var wrap = scope.querySelector('#pj-wrap');
    var vid = scope.querySelector('#pj');
    var img = scope.querySelector('#pj-img');
    if (!wrap || !vid || !img || wrap.dataset.pjInit) return;
    wrap.dataset.pjInit = '1';

    var ua = navigator.userAgent;
    var safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua) || /iPad|iPhone|iPod/.test(ua);
    var noVp9 = !vid.canPlayType || !vid.canPlayType('video/webm; codecs="vp9"');

    if (safari || noVp9) {
      vid.pause();
      vid.hidden = true;
      img.src = img.getAttribute('data-src');   // el WebP solo se descarga aquí
      img.hidden = false;
      return;
    }
    var p = vid.play();
    if (p && p.catch) p.catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }

  if (window.barba && barba.hooks) {
    barba.hooks.afterEnter(function (data) {
      init(data && data.next && data.next.container);
    });
  }
})();
