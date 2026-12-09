
document.addEventListener("DOMContentLoaded", () => {

    const filters = document.querySelectorAll(".filter-btn");
    const projects = document.querySelectorAll(".contact-project-item");

    // Función para aplicar filtros
    function applyFilter(filter) {

        const selectedCategory = filter.dataset.filter;

        if (filter.classList.contains("active")) return;

        // Cambiar botón activo
        filters.forEach(btn => btn.classList.remove("active"));
        filter.classList.add("active");

        const projectsToHide = [];
        const projectsToShow = [];

        projects.forEach(project => {

            const categories = project.dataset.category.split(" ");

            const shouldShow =
                selectedCategory === "all" ||
                categories.includes(selectedCategory);

            const isVisible = project.style.display !== "none";

            if (shouldShow && !isVisible) {
                projectsToShow.push(project);
            }

            if (!shouldShow && isVisible) {
                projectsToHide.push(project);
            }

        });

        // SALIDA
        gsap.to(projectsToHide, {
            opacity: 0,
            y: 20,
            duration: 0.35,
            stagger: 0.03,
            ease: "power2.out",

            onComplete: () => {

                projectsToHide.forEach(project => {
                    project.style.display = "none";
                });

                // ENTRADA
                projectsToShow.forEach(project => {
                    project.style.display = "";
                });

                gsap.fromTo(
                    projectsToShow,
                    { opacity: 0, y: 25 },
                    {
                        opacity: 1,
                        y: 0,
                        duration: 0.6,
                        stagger: 0.07,
                        ease: "power3.out"
                    }
                );

            }
        });

    }

    // Eventos de los botones
    filters.forEach(filter => {
        filter.addEventListener("click", () => {
            applyFilter(filter);
        });
    });

    // LEER FILTRO DESDE LA URL
    const hash = window.location.hash.substring(1);

    if (hash) {
        const targetFilter = document.querySelector(
            `.filter-btn[data-filter="${hash}"]`
        );

        if (targetFilter) {
            applyFilter(targetFilter);
        }
    }

});
