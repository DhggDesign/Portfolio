document.addEventListener("DOMContentLoaded", function () {

    const navbar = document.getElementById("navbar");
    if (!navbar) return;

    const page = window.location.pathname.split("/").pop();
    const isHome = (page === "index.html" || page === "");
    const isMobile = window.innerWidth <= 1024;

    // =========================
    // NAVBAR SIEMPRE ARRIBA
    // =========================

    navbar.classList.remove("nav-home-bottom", "nav-home-start");
    navbar.classList.add("nav-top");

    // =========================
    // HOME EN ESCRITORIO
    // Ocultar al bajar y mostrar al subir
    // =========================

    if (isHome && !isMobile) {

        navbar.classList.add("nav-visible");
        navbar.classList.remove("nav-hidden");

        let lastScroll = window.pageYOffset;

        window.addEventListener("scroll", function () {

            const currentScroll = window.pageYOffset;

            if (currentScroll <= 0) {
                navbar.classList.add("nav-visible");
                navbar.classList.remove("nav-hidden");
                lastScroll = 0;
                return;
            }

            if (currentScroll > lastScroll) {
                navbar.classList.add("nav-hidden");
                navbar.classList.remove("nav-visible");
            } else if (currentScroll < lastScroll) {
                navbar.classList.remove("nav-hidden");
                navbar.classList.add("nav-visible");
            }

            lastScroll = currentScroll;
        });

    } else {

        // Resto de páginas y versión móvil:
        // navbar siempre visible arriba

        navbar.classList.remove("nav-hidden");
        navbar.classList.add("nav-visible");
    }

});


// =========================
// MENU MOBILE TOGGLE
// =========================

document.addEventListener("DOMContentLoaded", function () {

    const toggle = document.getElementById("menu-toggle");
    const navLinks = document.querySelector(".nav-links");

    if (!toggle || !navLinks) return;

    toggle.addEventListener("click", function () {
        navLinks.classList.toggle("active");
        toggle.classList.toggle("active");
    });

    // Cerrar menú al hacer clic en un enlace
    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("active");
            toggle.classList.remove("active");
        });
    });

});