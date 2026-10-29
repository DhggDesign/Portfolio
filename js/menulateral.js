function setActiveMenu() {

  const links = document.querySelectorAll(".intro-text a");
  const currentPage = window.location.pathname.split("/").pop();

  links.forEach(link => {

    const linkPage = link.getAttribute("href");

    if (linkPage === currentPage) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }

  });
}

document.addEventListener("DOMContentLoaded", setActiveMenu);