document.addEventListener("DOMContentLoaded", () => {

    const filters = document.querySelectorAll(".filter-btn");
    const projects = document.querySelectorAll(".contact-project-item");

    filters.forEach(filter => {

        filter.addEventListener("click", () => {

            const selectedCategory = filter.dataset.filter;

            // Si ya está seleccionado, no hacemos nada
            if (filter.classList.contains("active")) return;

            // Cambiar botón activo
            filters.forEach(btn => {
                btn.classList.remove("active");
            });

            filter.classList.add("active");


            // Proyectos que se van
            const projectsToHide = [];
            const projectsToShow = [];

            projects.forEach(project => {

                const categories = project.dataset.category.split(" ");

                const shouldShow =
                    selectedCategory === "all" ||
                    categories.includes(selectedCategory);

                const isVisible =
                    project.style.display !== "none";

                if (shouldShow && !isVisible) {
                    projectsToShow.push(project);
                }

                if (!shouldShow && isVisible) {
                    projectsToHide.push(project);
                }

            });


            // -------------------------
            // SALIDA
            // -------------------------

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


                    // -------------------------
                    // ENTRADA
                    // -------------------------

                    projectsToShow.forEach(project => {
                        project.style.display = "";
                    });

                    gsap.fromTo(
                        projectsToShow,
                        {
                            opacity: 0,
                            y: 25
                        },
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

        });

    });

});