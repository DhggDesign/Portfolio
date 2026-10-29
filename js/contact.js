/* =========================================================
   CONTACT — formulario
   Al enviar, abre tu programa de correo con el mensaje ya escrito
   (la dirección sale de data-mailto en el <form>).
   Usa delegación de eventos, así funciona aunque la página se
   cargue con transiciones.
========================================================= */

document.addEventListener("submit", function (e) {

    var form = e.target;
    if (!form.classList || !form.classList.contains("ct-form")) return;

    e.preventDefault();

    var to = form.getAttribute("data-mailto");
    var name = form.elements["name"].value.trim();
    var email = form.elements["email"].value.trim();
    var message = form.elements["message"].value.trim();
    var note = form.querySelector(".ct-note");

    var subject = "Contacto desde el portfolio" + (name ? " - " + name : "");
    var body = message + "\n\n" + name + (email ? "\n" + email : "");

    window.location.href = "mailto:" + to +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

    if (note) {
        note.textContent = "Se abrirá tu aplicación de correo con el mensaje listo para enviar.";
    }
});
