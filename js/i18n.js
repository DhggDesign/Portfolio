/* =========================================================
   i18n.js — textos que viven en JavaScript (ES / EN)
   El idioma se lee de <html lang="..."> (lo pone build.py).
   Uso:  I18N.t("clave")      ·  I18N.root  (prefijo a la raíz: "../")
   Para añadir un texto: ponlo en las dos tablas de abajo.
========================================================= */
(function () {
    var DICT = {
        es: {
            contact_subject: "Contacto desde el portfolio",
            contact_note: "Se abrirá tu aplicación de correo con el mensaje listo para enviar.",
            ck_title: "Usamos cookies",
            ck_text: "Utilizo cookies propias y de terceros para que la web funcione correctamente y para entender cómo se usa y mejorarla. Puedes aceptarlas todas o quedarte solo con las necesarias.",
            ck_no: "Solo necesarias",
            ck_ok: "Aceptar todas",
            pt_index: "Inicio",
            pt_contact: "Contact | BIO",
            fb_pdf_link: "Abrir el manual en PDF",
            fb_loading: "Cargando páginas… ",
            fb_preparing_a: "Preparando página ",
            fb_preparing_b: " de ",
            fb_page: "Página ",
            fb_pages: "Páginas ",
            fb_err_lib: "No se ha podido cargar la librería del libro (vendor/page-flip.browser.js).",
            fb_err_pages: "Faltan las páginas en assets/manual/ (page-01.jpg, page-02.jpg…). Genera las imágenes con herramientas/convertir_manual.html.",
            fb_err_pdf: "No se ha podido cargar el manual. Comprueba la ruta del PDF."
        },
        en: {
            contact_subject: "Message from the portfolio",
            contact_note: "Your email app will open with the message ready to send.",
            ck_title: "We use cookies",
            ck_text: "I use my own and third-party cookies to make the website work properly and to understand how it is used so I can improve it. You can accept them all or keep only the necessary ones.",
            ck_no: "Necessary only",
            ck_ok: "Accept all",
            pt_index: "Home",
            pt_contact: "Contact | BIO",
            fb_pdf_link: "Open the manual as a PDF",
            fb_loading: "Loading pages… ",
            fb_preparing_a: "Preparing page ",
            fb_preparing_b: " of ",
            fb_page: "Page ",
            fb_pages: "Pages ",
            fb_err_lib: "The book library could not be loaded (vendor/page-flip.browser.js).",
            fb_err_pages: "The pages are missing in assets/manual/ (page-01.jpg, page-02.jpg…). Generate the images with herramientas/convertir_manual.html.",
            fb_err_pdf: "The manual could not be loaded. Check the PDF path."
        }
    };
    var html = document.documentElement;
    var lang = (html.getAttribute("lang") || "es").slice(0, 2).toLowerCase();
    if (!DICT[lang]) lang = "es";
    window.I18N = {
        lang: lang,
        root: html.getAttribute("data-root") || "",
        t: function (k) { return (DICT[lang][k] !== undefined) ? DICT[lang][k] : DICT.es[k]; }
    };
})();
