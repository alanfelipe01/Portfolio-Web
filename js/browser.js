(() => {
    const app = document.getElementById("navegador");
    const page = document.getElementById("browser-page");
    const address = document.getElementById("browser-address");
    const back = document.getElementById("browser-back");
    const forward = document.getElementById("browser-forward");
    const tree = document.getElementById("explorer-tree");
    const folders = app.querySelector(".explorer-folders");
    const status = document.getElementById("explorer-status");
    const searchInput = document.getElementById("explorer-query");
    const { projects, certifications, events } = portfolioArchive;
    const sections = [
        { path: "projetos", title: "Projetos", icon: "projetos", subtitle: "Aplicações e estudos" },
        { path: "certificacoes", title: "Certificações", icon: "curriculo", subtitle: "Cursos e certificados" },
        { path: "eventos", title: "Eventos e fotos", icon: "eventos", subtitle: "Hackathons, experiências e registros" }
    ];
    const history = [""];
    let position = 0;
    let selectedProjectSlug = projects[0]?.slug;
    if (compactLayout.matches) folders.open = false;
    compactLayout.addEventListener("change", event => { folders.open = !event.matches; });

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function icon(src, size) {
        const node = element("img");
        node.src = src;
        node.alt = "";
        node.width = node.height = size;
        return node;
    }

    function routeButton(path, label, className) {
        const node = element("button", label, className);
        node.type = "button";
        node.dataset.route = path;
        return node;
    }

    function externalLink(label, href) {
        const node = element("a", label + " ↗");
        node.href = href;
        node.target = "_blank";
        node.rel = "noopener noreferrer";
        node.setAttribute("aria-label", label + " (nova aba)");
        return node;
    }

    function list(items, className) {
        const node = element("ul", "", className);
        for (const item of items) node.append(element("li", item));
        return node;
    }

    const photoDialog = element("dialog", "", "photo-dialog");
    photoDialog.setAttribute("aria-label", "Visualizador de fotos");
    const photoHeader = element("div", "", "photo-dialog-header");
    const photoTitle = element("strong", "Foto ampliada");
    const photoClose = element("button", "Fechar", "photo-dialog-close");
    photoClose.type = "button";
    photoHeader.append(photoTitle, photoClose);
    const photoImage = element("img", "", "photo-dialog-image");
    const photoCaption = element("p", "", "photo-dialog-caption");
    const photoControls = element("div", "", "photo-dialog-controls");
    const photoPrevious = element("button", "Anterior");
    const photoCount = element("span");
    const photoNext = element("button", "Próxima");
    photoPrevious.type = photoNext.type = "button";
    photoControls.append(photoPrevious, photoCount, photoNext);
    photoDialog.append(photoHeader, photoImage, photoCaption, photoControls);
    document.body.append(photoDialog);
    let photoImages = [];
    let photoIndex = 0;
    let photoTrigger;

    function showPhoto(index) {
        photoIndex = (index + photoImages.length) % photoImages.length;
        const photo = photoImages[photoIndex];
        photoImage.src = photo.src;
        photoImage.alt = photo.alt;
        photoCaption.textContent = photo.caption || photo.alt;
        photoCount.textContent = `${photoIndex + 1} / ${photoImages.length}`;
        photoPrevious.disabled = photoNext.disabled = photoImages.length < 2;
    }

    photoClose.addEventListener("click", () => photoDialog.close());
    photoPrevious.addEventListener("click", () => showPhoto(photoIndex - 1));
    photoNext.addEventListener("click", () => showPhoto(photoIndex + 1));
    photoDialog.addEventListener("close", () => photoTrigger?.focus({ preventScroll: true }));
    photoDialog.addEventListener("click", event => {
        if (event.target === photoDialog) photoDialog.close();
    });
    photoDialog.addEventListener("keydown", event => {
        if (event.key === "ArrowLeft" && photoImages.length > 1) { event.preventDefault(); showPhoto(photoIndex - 1); }
        if (event.key === "ArrowRight" && photoImages.length > 1) { event.preventDefault(); showPhoto(photoIndex + 1); }
    });

    function gallery(images, thumbnails = false) {
        const grid = element("div", "", thumbnails ? "archive-gallery event-gallery" : "archive-gallery");
        for (const [index, { src, alt, caption }] of images.entries()) {
            const figure = element("figure");
            const img = element("img");
            img.src = src;
            img.alt = alt;
            img.loading = "lazy";
            if (thumbnails) {
                const link = element("a");
                link.href = src;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.setAttribute("aria-label", "Ampliar foto: " + alt);
                link.addEventListener("click", event => {
                    if (!photoDialog.showModal || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    photoImages = images;
                    photoTrigger = link;
                    showPhoto(index);
                    photoDialog.showModal();
                    photoClose.focus();
                });
                link.append(img);
                figure.append(link);
            } else {
                figure.append(img);
            }
            if (caption) figure.append(element("figcaption", caption));
            grid.append(figure);
        }
        return grid;
    }

    function note(text) {
        return element("p", text, "archive-note");
    }

    function heading(title, src, home = false) {
        const header = element("header", "", home ? "archive-cover" : "archive-heading");
        const h2 = element("h2", title);
        h2.tabIndex = -1;
        header.append(icon(src, home ? 88 : 40), h2);
        return header;
    }

    function entryButton(path, title, subtitle, src) {
        const button = routeButton(path, "", "archive-entry");
        const copy = element("span");
        copy.append(element("strong", title), element("small", subtitle));
        button.append(icon(src, 38), copy);
        return button;
    }

    function renderHome() {
        const cover = heading("Arquivos de Alan", "assets/icons/projetos.svg", true);
        cover.append(element("p", "Escolha uma pasta para explorar."));
        const grid = element("nav", "", "archive-directory archive-home-directory");
        grid.setAttribute("aria-label", "Seções do arquivo");
        for (const item of sections) {
            grid.append(entryButton(item.path, item.title, item.subtitle, "assets/icons/" + item.icon + ".svg"));
        }
        page.append(cover, grid);
    }

    function renderSearch(query) {
        page.append(heading("Resultados da pesquisa", "assets/icons/projetos.svg"));
        page.append(element("p", "Pesquisa por: " + query));
        const normalize = value => value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const term = normalize(query);
        const matches = value => normalize(value || "").includes(term);
        const results = element("div", "", "archive-directory");
        for (const project of projects) {
            const text = [project.name, project.summary, project.description, project.distinction, ...(project.highlights || []).flatMap(item => [item.label, item.text]), ...(project.features || []), ...(project.technologies || [])].join(" ");
            if (matches(text)) results.append(entryButton("projetos/" + project.slug, project.name, project.summary, project.icon));
        }
        for (const section of sections) {
            const records = section.path === "certificacoes" ? certifications : section.path === "eventos" ? events : [];
            const found = records.some(record => matches([
                record.name, record.institution, record.date, record.description, record.caption, record.alt,
                ...(record.images || []).flatMap(image => [image.caption, image.alt])
            ].filter(Boolean).join(" ")));
            if (matches(section.title + " " + section.subtitle) || found) {
                results.append(entryButton(section.path, section.title, section.subtitle, "assets/icons/" + section.icon + ".svg"));
            }
        }
        page.append(results.childElementCount ? results : note("Nenhum resultado encontrado. Tente outro termo."));
    }

    function renderProject(project) {
        page.append(heading(project.name, project.icon));
        if (project.highlights?.length) {
            if (project.links?.length) {
                const links = element("div", "", "project-actions project-quick-actions");
                for (const { label, href } of project.links) links.append(externalLink(label, href));
                page.append(links);
            }
            const overview = element("section", "", "project-overview");
            overview.setAttribute("aria-label", "Resumo do projeto");
            const highlights = element("dl", "", "project-highlights");
            for (const { label, text } of project.highlights) {
                const item = element("div");
                item.append(element("dt", label), element("dd", text));
                highlights.append(item);
            }
            overview.append(highlights);
            if (project.images?.length) overview.append(gallery([project.images[0]]));
            page.append(overview);
            if (project.description) page.append(element("h3", "Sobre o projeto"), element("p", project.description));
        } else {
            page.append(element("p", project.description || project.summary));
            if (project.distinction) page.append(element("p", project.distinction, "archive-distinction"));
        }
        page.append(element("h3", "Funcionalidades"), project.features?.length
            ? list(project.features) : note("Funcionalidades a documentar."));
        page.append(element("h3", "Tecnologias"), project.technologies?.length
            ? list(project.technologies, "project-technologies") : note("Tecnologias a informar."));
        const remainingImages = project.highlights?.length ? project.images?.slice(1) : project.images;
        if (remainingImages?.length || !project.highlights?.length) {
            page.append(element("h3", "Imagens"), remainingImages?.length
                ? gallery(remainingImages) : note("Capturas do projeto a adicionar."));
        }
        if (project.links?.length && !project.highlights?.length) {
            const links = element("div", "", "project-actions");
            for (const { label, href } of project.links) links.append(externalLink(label, href));
            page.append(element("h3", "Links externos"), links);
        }
    }

    let eventObserver;

    function selectProject(slug) {
        const project = projects.find(item => item.slug === slug);
        const preview = page.querySelector(".project-preview");
        if (!project || !preview) return;

        selectedProjectSlug = slug;
        app.querySelectorAll("[data-project-select]").forEach(button => {
            button.setAttribute("aria-pressed", String(button.dataset.projectSelect === slug));
        });

        preview.replaceChildren();
        const header = element("div", "", "project-preview-heading");
        header.append(icon(project.icon, 40), element("h3", project.name));
        preview.append(header, element("p", project.summary));
        if (project.distinction) preview.append(element("p", project.distinction, "project-preview-distinction"));
        if (project.technologies?.length) {
            const technologies = list(project.technologies, "project-technologies");
            technologies.setAttribute("aria-label", "Tecnologias de " + project.name);
            preview.append(technologies);
        }
        const actions = element("div", "", "project-actions");
        actions.append(routeButton("projetos/" + project.slug, "Abrir ficha completa"));
        preview.append(actions);
        if (project.images?.length) preview.append(gallery([project.images[0]]));
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && preview.animate) {
            preview.getAnimations().forEach(animation => animation.cancel());
            preview.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
        }
    }

    function renderProjects() {
        if (!projects.length) {
            page.append(note("Nenhum projeto publicado ainda."));
            return;
        }
        const layout = element("div", "", "project-browser");
        const projectList = element("div", "", "project-browser-list");
        projectList.setAttribute("role", "group");
        projectList.setAttribute("aria-label", "Selecionar projeto");
        for (const project of projects) {
            const button = element("button", "", "archive-entry project-select");
            button.type = "button";
            button.dataset.projectSelect = project.slug;
            button.append(icon(project.icon, 32), element("strong", project.name));
            projectList.append(button);
        }
        const preview = element("section", "", "project-preview");
        preview.setAttribute("aria-label", "Prévia do projeto selecionado");
        preview.setAttribute("aria-live", "polite");
        layout.append(projectList, preview);
        page.append(layout);
        selectProject(selectedProjectSlug || projects[0].slug);
    }

    function renderCertifications() {
        if (!certifications.length) {
            const empty = element("div", "", "certificate-empty");
            empty.append(icon("assets/icons/curriculo.svg", 40), note("Nenhum curso ou certificado publicado ainda."));
            page.append(empty);
        }
        for (const cert of certifications) {
            const card = element("article", "", "archive-record certificate-record");
            const content = element("div", "", "certificate-content");
            content.append(element("h3", cert.name));
            if (cert.institution || cert.date) content.append(element("p", [cert.institution, cert.date].filter(Boolean).join(" · ")));
            if (cert.image) content.append(gallery([cert.image]));
            if (cert.href) content.append(externalLink("Abrir certificado", cert.href));
            card.append(icon("assets/icons/curriculo.svg", 40), content);
            page.append(card);
        }
    }

    function renderEvents() {
        if (!events.length) page.append(note("Nenhum evento publicado ainda."));
        for (const event of events) {
            const card = element("article", "", "archive-record event-record");
            const header = element("div", "", "event-record-heading");
            header.append(icon("assets/icons/eventos.svg", 32), element("h3", event.name));
            card.append(header, element("p", event.description));
            if (event.images?.length) {
                card.append(gallery(event.images, true));
            }
            const project = projects.find(item => item.slug === event.project);
            if (project) card.append(routeButton("projetos/" + project.slug, "Conhecer " + project.name, "archive-link"));
            page.append(card);
            if (eventObserver) eventObserver.observe(card);
        }
    }

    function renderTree(path) {
        tree.replaceChildren();
        const root = routeButton("", "C:\\Alan", "explorer-tree-root");
        if (!path) root.setAttribute("aria-current", "page");
        tree.append(root);
        for (const section of sections) {
            const button = routeButton(section.path, "", "explorer-tree-item");
            button.append(icon("assets/icons/" + section.icon + ".svg", 20), element("span", section.title));
            if (path === section.path) button.setAttribute("aria-current", "page");
            tree.append(button);
            if (section.path === "projetos" && (path === "projetos" || path.startsWith("projetos/"))) {
                for (const project of projects) {
                    const projectPath = "projetos/" + project.slug;
                    const projectButton = element("button", "", "explorer-tree-item explorer-tree-project");
                    projectButton.type = "button";
                    projectButton.dataset.projectSelect = project.slug;
                    projectButton.append(icon(project.icon, 18), element("span", project.name));
                    if (path === projectPath) projectButton.setAttribute("aria-current", "page");
                    if (path === "projetos") projectButton.setAttribute("aria-pressed", String(project.slug === selectedProjectSlug));
                    tree.append(projectButton);
                }
            }
        }
    }

    function render(focus = true) {
        const path = history[position];
        if (eventObserver) eventObserver.disconnect();
        eventObserver = null;
        if (path === "eventos" && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            eventObserver = new IntersectionObserver((entries, observer) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    observer.unobserve(entry.target);
                    if (entry.target.animate) entry.target.animate(
                        [{ opacity: 0.7, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }],
                        { duration: 220, easing: "ease-out" }
                    );
                }
            }, { root: page, threshold: 0.1 });
        }
        page.replaceChildren();
        const section = sections.find(item => item.path === path);
        const project = projects.find(item => "projetos/" + item.slug === path);
        if (project) selectedProjectSlug = project.slug;
        renderTree(path);
        if (!path) {
            renderHome();
        } else if (path.startsWith("pesquisa?q=")) {
            const query = decodeURIComponent(path.slice("pesquisa?q=".length));
            searchInput.value = query;
            renderSearch(query);
        } else if (section) {
            page.append(heading(section.title, "assets/icons/" + section.icon + ".svg"));
            switch (path) {
                case "projetos": renderProjects(); break;
                case "certificacoes": renderCertifications(); break;
                case "eventos": renderEvents(); break;
            }
        } else {
            const breadcrumb = element("nav", "", "archive-breadcrumb");
            breadcrumb.setAttribute("aria-label", "Localização");
            breadcrumb.append(routeButton("", "Início"), document.createTextNode("  ›  "), routeButton("projetos", "Projetos"));
            page.append(breadcrumb);
            renderProject(project);
        }
        const location = project ? "Projetos\\" + project.name : section?.title || (path.startsWith("pesquisa?q=") ? "Pesquisa" : "");
        address.value = "C:\\Alan" + (location ? "\\" + location : "");
        status.textContent = location || "Pastas do portfólio";
        back.disabled = position === 0;
        forward.disabled = position === history.length - 1;
        page.scrollTop = 0;
        if (focus) page.querySelector("h2").focus({ preventScroll: true });
    }

    function navigate(path) {
        if (path === history[position]) {
            page.querySelector("h2")?.focus({ preventScroll: true });
            return;
        }
        history.splice(position + 1, history.length, path);
        position++;
        render();
    }

    document.addEventListener("alan-portfolio:open-project", event => {
        const project = projects.find(item => item.slug === event.detail);
        if (!project) return;
        openWindow("navegador");
        navigate("projetos/" + project.slug);
    });

    // A pasta de projetos e o explorador consultam o mesmo catálogo.
    const folder = document.querySelector("#projetos .project-list");
    for (const project of projects) {
        const card = element("article", "", "project-card");
        const header = element("header", "", "project-heading");
        const title = element("h3", project.name);
        title.id = "project-" + project.slug;
        card.setAttribute("aria-labelledby", title.id);
        const img = icon(project.icon, 40);
        img.className = "project-icon";
        header.append(img, title);
        card.append(header);
        if (project.distinction) {
            const award = element("p");
            award.append(element("strong", project.distinction));
            card.append(award);
        }
        card.append(element("p", project.summary));
        if (project.technologies?.length) {
            const tech = list(project.technologies, "project-technologies");
            tech.setAttribute("aria-label", "Tecnologias de " + project.name);
            card.append(tech);
        }
        const actions = element("div", "", "project-actions");
        const details = routeButton("projetos/" + project.slug, "Abrir página do projeto");
        details.setAttribute("aria-label", "Abrir projeto " + project.name + " no Explorador");
        actions.append(details);
        for (const { label, href } of project.links || []) {
            const link = externalLink(label, href);
            link.setAttribute("aria-label", label + " de " + project.name + " (nova aba)");
            actions.append(link);
        }
        card.append(actions);
        folder.append(card);
    }
    document.querySelector(".projects-footer").textContent = projects.length + " projetos e estudos · Links externos abrem em uma nova aba.";

    let launcher;
    folder.addEventListener("click", event => {
        const button = event.target.closest("[data-route]");
        if (!button) return;
        openWindow(app.id);
        launcher = button;
        navigate(button.dataset.route);
    });
    app.addEventListener("submit", event => {
        if (!event.target.matches(".explorer-search")) return;
        event.preventDefault();
        const query = event.target.elements.query.value.trim();
        if (query) navigate("pesquisa?q=" + encodeURIComponent(query));
    });
    app.addEventListener("click", event => {
        const selection = event.target.closest("[data-project-select]");
        if (selection) {
            selectedProjectSlug = selection.dataset.projectSelect;
            if (tree.contains(selection) && compactLayout.matches) folders.open = false;
            if (history[position] !== "projetos") navigate("projetos");
            selectProject(selectedProjectSlug);
            if (compactLayout.matches) page.querySelector(".project-preview")?.scrollIntoView({ block: "nearest" });
            return;
        }
        const button = event.target.closest("[data-route]");
        if (button) {
            if (tree.contains(button) && compactLayout.matches) folders.open = false;
            navigate(button.dataset.route);
        }
    });
    document.getElementById("browser-reload").addEventListener("click", () => render());
    document.getElementById("browser-home").addEventListener("click", () => navigate(""));
    back.addEventListener("click", () => { position--; render(); });
    forward.addEventListener("click", () => { position++; render(); });

    app.addEventListener("desktop:open", () => {
        const active = document.activeElement;
        if (active && active !== document.body && !app.contains(active)) {
            launcher = active;
        } else if (!launcher) {
            launcher = document.querySelector('.desktop-icon[data-window="navegador"]');
        }
        page.querySelector("h2").focus({ preventScroll: true });
    });
    app.addEventListener("desktop:close", () => {
        history.splice(0, history.length, "");
        position = 0;
        selectedProjectSlug = projects[0]?.slug;
        searchInput.value = "";
        render(false);
        launcher?.focus({ preventScroll: true });
    });
    app.querySelector(".minimize-btn").addEventListener("click", () => getTaskbarButton(app.id)?.focus());
    render(false);
})();
