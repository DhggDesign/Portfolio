/* =========================================================
   FLIPBOOK DEL MANUAL
   Funciona de dos maneras:

   1) IMÁGENES (recomendado): lee assets/manual/page-01.jpg, page-02.jpg…
      → funciona abriendo el HTML con doble clic (file://) y en servidor.

   2) PDF (solo si no hay imágenes y la web está en http/https):
      usa pdf.js para leer assets/<manual>.pdf, como antes.
      Los navegadores bloquean leer archivos por red desde file://,
      por eso con doble clic hace falta el modo 1.

   Para generar las imágenes: herramientas/convertir_manual.html
========================================================= */

function initManualFlipbook() {

    const CONFIG = {
        // Modo PDF (servidor)
        PDF_URL: "./assets/Guretruck_RedesingBrand_01072024.pdf",
        PDFJS_SRC: "vendor/pdf.min.js",
        PDFJS_WORKER: "vendor/pdf.worker.min.js",

        // Modo imágenes (también doble clic)
        IMAGES_DIR: "./assets/manual/",
        IMAGE_PREFIX: "page-",
        IMAGE_EXT: ".jpg",
        IMAGE_DIGITS: 2,
        MAX_PAGES: 200,

        // Tamaños
        PAGE_WIDTH: 450,
        PAGE_HEIGHT: 636,
        IMAGE_WIDTH: 900,
        IMAGE_HEIGHT: 1272
    };

    const bookElement = document.getElementById("manual-book");
    const counter = document.getElementById("manual-counter");
    const loading = document.getElementById("manual-loading");
    const error = document.getElementById("manual-error");
    const prevButton = document.getElementById("manual-prev");
    const nextButton = document.getElementById("manual-next");

    // Sin libro en esta página, o ya iniciado: no hacer nada
    if (!bookElement || bookElement.dataset.flipbookReady) return;
    bookElement.dataset.flipbookReady = "1";

    const isFile = location.protocol === "file:";
    let pageFlip = null;
    let totalPages = 0;


    // ---------- utilidades ----------

    function imageUrl(n) {
        return CONFIG.IMAGES_DIR + CONFIG.IMAGE_PREFIX +
            String(n).padStart(CONFIG.IMAGE_DIGITS, "0") + CONFIG.IMAGE_EXT;
    }

    function probeImage(url) {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () { resolve(true); };
            img.onerror = function () { resolve(false); };
            img.src = url;
        });
    }

    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            const s = document.createElement("script");
            s.src = src;
            s.onload = resolve;
            s.onerror = function () { reject(new Error("No se pudo cargar " + src)); };
            document.head.appendChild(s);
        });
    }

    function showError(message) {
        showAllNotes();                       // si el libro no carga, los comentarios siguen visibles
        loading.hidden = true;
        error.hidden = false;
        error.textContent = message + " ";

        // Enlace de respaldo al PDF (se abre también con doble clic)
        const link = document.createElement("a");
        link.href = CONFIG.PDF_URL;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Abrir el manual en PDF";
        error.appendChild(link);

        counter.textContent = "—";
    }


    // ---------- 1) Imágenes ----------

    // Busca page-01.jpg, page-02.jpg… hasta que falte una
    async function findImages() {
        const urls = [];
        const BATCH = 6;

        for (let start = 1; start <= CONFIG.MAX_PAGES; start += BATCH) {
            const batch = [];
            for (let n = start; n < start + BATCH && n <= CONFIG.MAX_PAGES; n++) {
                batch.push(imageUrl(n));
            }

            const found = await Promise.all(batch.map(probeImage));

            for (let k = 0; k < found.length; k++) {
                if (!found[k]) return urls;
                urls.push(batch[k]);
            }

            loading.textContent = "Cargando páginas… " + urls.length;
        }

        return urls;
    }


    // ---------- 2) PDF (solo servidor) ----------

    async function renderPDFPage(pdf, pageNumber) {

        const page = await pdf.getPage(pageNumber);
        const originalViewport = page.getViewport({ scale: 1 });

        const scale = Math.min(
            CONFIG.IMAGE_WIDTH / originalViewport.width,
            CONFIG.IMAGE_HEIGHT / originalViewport.height
        );

        const viewport = page.getViewport({ scale: scale });

        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = Math.ceil(viewport.width);
        tempCanvas.height = Math.ceil(viewport.height);

        await page.render({
            canvasContext: tempCanvas.getContext("2d"),
            viewport: viewport
        }).promise;

        // Página con proporción uniforme
        const finalCanvas = document.createElement("canvas");
        finalCanvas.width = CONFIG.IMAGE_WIDTH;
        finalCanvas.height = CONFIG.IMAGE_HEIGHT;

        const context = finalCanvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, CONFIG.IMAGE_WIDTH, CONFIG.IMAGE_HEIGHT);
        context.drawImage(
            tempCanvas,
            (CONFIG.IMAGE_WIDTH - tempCanvas.width) / 2,
            (CONFIG.IMAGE_HEIGHT - tempCanvas.height) / 2
        );

        const image = finalCanvas.toDataURL("image/jpeg", 0.88);

        // Liberar memoria
        tempCanvas.width = 0;
        tempCanvas.height = 0;
        finalCanvas.width = 0;
        finalCanvas.height = 0;
        page.cleanup();

        return image;
    }

    async function imagesFromPDF() {

        if (typeof pdfjsLib === "undefined") {
            await loadScript(CONFIG.PDFJS_SRC);
        }

        pdfjsLib.GlobalWorkerOptions.workerSrc = CONFIG.PDFJS_WORKER;

        const pdf = await pdfjsLib.getDocument(CONFIG.PDF_URL).promise;
        const images = [];

        for (let i = 1; i <= pdf.numPages; i++) {
            loading.textContent = "Preparando página " + i + " de " + pdf.numPages;
            images.push(await renderPDFPage(pdf, i));
        }

        return images;
    }


    // ---------- comentarios fuera del libro ----------
    // Cada <article class="manual-note" data-pages="..."> del HTML se muestra
    // mientras alguna de sus páginas está abierta en el libro.

    const notesBox = document.getElementById("manual-notes");

    function parsePages(text) {
        const set = new Set();
        String(text || "").split(",").forEach(function (part) {
            part = part.trim();
            const range = part.match(/^(\d+)\s*[-–—]\s*(\d+)$/);
            if (range) {
                for (let n = +range[1]; n <= +range[2]; n++) set.add(n);
            } else if (/^\d+$/.test(part)) {
                set.add(+part);
            }
        });
        return Array.from(set).sort(function (a, b) { return a - b; });
    }

    function pageLabel(pages) {
        if (pages.length === 1) return "Página " + pages[0];
        const consecutive = pages.every(function (n, i) { return i === 0 || n === pages[i - 1] + 1; });
        return "Páginas " + (consecutive
            ? pages[0] + "–" + pages[pages.length - 1]
            : pages.join(", "));
    }

    const notes = notesBox
        ? Array.from(notesBox.querySelectorAll(".manual-note")).map(function (el) {
            const pages = parsePages(el.dataset.pages);
            const label = el.querySelector(".manual-note__page");
            if (label && !label.textContent.trim() && pages.length) {
                label.textContent = pageLabel(pages);
            }
            return { el: el, pages: pages };
        })
        : [];

    // Al cargar la página, se ocultan hasta saber qué página está abierta
    // (sin JavaScript se ven todos).
    function hideNotes() {
        notes.forEach(function (n) { n.el.hidden = true; });
    }

    function showAllNotes() {
        notes.forEach(function (n) { n.el.hidden = false; });
        if (notesBox) notesBox.classList.toggle("is-empty", !notes.length);
    }

    function updateNotes(visible) {
        if (!notesBox) return;

        let shown = 0;

        notes.forEach(function (n) {
            const match = n.pages.some(function (p) { return visible.indexOf(p) !== -1; });
            n.el.hidden = !match;
            if (match) shown++;
        });

        notesBox.classList.toggle("is-empty", shown === 0);
    }


    // ---------- controles ----------

    function updateControls() {

        if (!pageFlip) return;

        const current = pageFlip.getCurrentPageIndex();
        const isPortrait = pageFlip.getOrientation() === "portrait";
        const pad = function (n) { return String(n).padStart(2, "0"); };

        // Portada, vista de una sola página o última página suelta
        if (isPortrait || current === 0 || current >= totalPages - 1) {
            counter.textContent = pad(current + 1) + " / " + pad(totalPages);
        } else {
            const first = Math.min(current + 1, totalPages);
            const second = Math.min(current + 2, totalPages);
            counter.textContent = pad(first) + " — " + pad(second) + " / " + pad(totalPages);
        }

        // En doble página (salvo la portada) cada giro avanza 2
        const step = (!isPortrait && current > 0) ? 2 : 1;

        // Páginas visibles (numeración del contador: 1 = portada)
        const visible = [current + 1];
        if (step === 2 && current + 2 <= totalPages) visible.push(current + 2);
        updateNotes(visible);

        prevButton.disabled = current <= 0;
        nextButton.disabled = current + step >= totalPages;
    }


    // ---------- arranque ----------

    async function initFlipbook() {

        try {

            loading.hidden = false;
            error.hidden = true;
            hideNotes();

            if (typeof St === "undefined" || !St.PageFlip) {
                throw new Error("LIB");
            }

            let images = await findImages();

            if (!images.length) {
                if (isFile) throw new Error("NO_IMAGES");
                images = await imagesFromPDF();
            }

            totalPages = images.length;

            pageFlip = new St.PageFlip(bookElement, {
                width: CONFIG.PAGE_WIDTH,
                height: CONFIG.PAGE_HEIGHT,
                size: "stretch",
                minWidth: 280,
                maxWidth: CONFIG.PAGE_WIDTH,
                minHeight: 396,
                maxHeight: CONFIG.PAGE_HEIGHT,
                showCover: true,
                usePortrait: true,
                autoSize: true,
                drawShadow: true,
                maxShadowOpacity: 0.25,
                flippingTime: 800,
                mobileScrollSupport: true,
                swipeDistance: 30
            });

            pageFlip.loadFromImages(images);

            pageFlip.on("flip", updateControls);
            pageFlip.on("changeOrientation", updateControls);

            loading.hidden = true;
            updateControls();

        } catch (err) {

            console.error("Error cargando el flipbook:", err);

            if (err.message === "LIB") {
                showError("No se ha podido cargar la librería del libro (vendor/page-flip.browser.js).");
            } else if (err.message === "NO_IMAGES") {
                showError("Faltan las páginas en assets/manual/ (page-01.jpg, page-02.jpg…). Genera las imágenes con herramientas/convertir_manual.html.");
            } else {
                showError("No se ha podido cargar el manual. Comprueba la ruta del PDF.");
            }
        }
    }


    // ---------- botones y teclado ----------

    prevButton.addEventListener("click", function () {
        if (pageFlip) pageFlip.flipPrev("bottom");
    });

    nextButton.addEventListener("click", function () {
        if (pageFlip) pageFlip.flipNext("bottom");
    });

    // Flechas del teclado cuando el foco está dentro del manual
    const wrapper = bookElement.closest(".flipbook-wrapper");

    if (wrapper) {
        wrapper.tabIndex = 0;
        wrapper.setAttribute("aria-label", "Manual de identidad corporativa. Usa las flechas izquierda y derecha para pasar de página.");

        wrapper.addEventListener("keydown", function (e) {
            if (!pageFlip) return;
            if (e.key === "ArrowRight") { e.preventDefault(); pageFlip.flipNext("bottom"); }
            if (e.key === "ArrowLeft") { e.preventDefault(); pageFlip.flipPrev("bottom"); }
        });
    }

    counter.setAttribute("aria-live", "polite");

    initFlipbook();

}

// Se inicia al cargar la página. Si entras con transiciones Barba, el HTML nuevo
// no dispara DOMContentLoaded: llama a window.initManualFlipbook() tras la transición.
window.initManualFlipbook = initManualFlipbook;

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initManualFlipbook);
} else {
    initManualFlipbook();
}
