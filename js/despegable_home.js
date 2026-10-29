document.addEventListener("DOMContentLoaded", function () {

  const panel = document.getElementById("contactPanel");
  const toggle = document.getElementById("contactToggle");

  // Si esta página no tiene el panel, no hay nada que hacer (antes daba un error)
  if (!panel || !toggle) return;

  toggle.addEventListener("click", function (e) {
    e.preventDefault();
    panel.classList.toggle("open");
  });

});
