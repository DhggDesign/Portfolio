function initCursor() {

  const cursor = document.getElementById("cursor");
  if (!cursor) return;

  let mouseX = 0;
  let mouseY = 0;

  let currentX = 0;
  let currentY = 0;

  document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function animate() {
    currentX += (mouseX - currentX) * 0.15;
    currentY += (mouseY - currentY) * 0.15;

    cursor.style.transform =
      `translate(${currentX}px, ${currentY}px) translate(-50%, -50%)`;

    requestAnimationFrame(animate);
  }

  animate();

  function bindHover() {

    const hoverItems = document.querySelectorAll("a, button, .img-wrap, .home-arrow");

    hoverItems.forEach(el => {

      el.addEventListener("mouseenter", () => {
        cursor.classList.add("hover");
      });

      el.addEventListener("mouseleave", () => {
        cursor.classList.remove("hover");
      });

    });
  }

  // 👇 primera carga
  bindHover();

  // 👇 IMPORTANTÍSIMO con Barba
  document.addEventListener("barba:enter", () => {
    bindHover();
  });
}

document.addEventListener("DOMContentLoaded", initCursor);