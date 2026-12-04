// =========================================
// ELEMENTOS
// =========================================

const desktop = document.querySelector(".desktop");
const desktopIcons = document.querySelectorAll(".desktop-icon");
const windows = document.querySelectorAll(".window");
const taskbar = document.getElementById("taskbar-windows");
const clock = document.getElementById("clock-time");
const startButton = document.querySelector(".start-button");
const startMenu = document.getElementById("start-menu");

const copyEmail = document.getElementById("copy-email");
const copyEmailStatus = document.getElementById("copy-email-status");
let copyEmailStatusTimer;

copyEmail.addEventListener("click", async () => {
    clearTimeout(copyEmailStatusTimer);
    try {
        await navigator.clipboard.writeText(document.getElementById("email-address").textContent);
        copyEmailStatus.textContent = "Endereço copiado!";
    } catch {
        copyEmailStatus.textContent = "Não foi possível copiar. Selecione o endereço acima para copiá-lo.";
    }
    copyEmailStatusTimer = setTimeout(() => { copyEmailStatus.textContent = ""; }, 4000);
});

let highestZIndex = 10;
const compactLayout = window.matchMedia("(max-width: 700px), (pointer: coarse)");

function updateClock() {
    const now = new Date();
    const hour = now.getHours();
    const hours = hour % 12 || 12;
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const period = hour < 12 ? "AM" : "PM";
    clock.textContent = `${hours}:${minutes} ${period}`;
}

updateClock();
setInterval(updateClock, 1000);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateClock();
});


// =========================================
// FUNÇÕES AUXILIARES
// =========================================

function getTaskbarButton(windowId) {
    return taskbar.querySelector(`[data-taskbar-window="${windowId}"]`);
}


// =========================================
// TRAZER JANELA PARA FRENTE
// =========================================

function bringToFront(windowElement) {
    highestZIndex++;
    windowElement.style.zIndex = highestZIndex;

    // Só a janela da frente fica com o botão "apertado"
    taskbar.querySelectorAll(".taskbar-window").forEach(button => {
        button.classList.remove("active");
    });

    const button = getTaskbarButton(windowElement.id);

    if (button) {
        button.classList.add("active");
        // Mantém o atalho ativo visível quando a barra precisa rolar no celular.
        button.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
}


// =========================================
// ABRIR / FECHAR / MINIMIZAR
// =========================================

const windowAnimations = new WeakMap();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function cancelWindowAnimation(windowElement) {
    const animation = windowAnimations.get(windowElement);
    windowAnimations.delete(windowElement);
    if (animation) animation.cancel();
}

function openWindow(windowId) {
    const windowElement = document.getElementById(windowId);
    if (!windowElement) return;

    const wasHidden = !windowElement.classList.contains("open") || windowElement.inert;
    cancelWindowAnimation(windowElement);
    windowElement.inert = false;
    windowElement.classList.add("open");

    if (wasHidden && !reducedMotion.matches && windowElement.animate) {
        const animation = windowElement.animate(
            [{ opacity: 0, scale: "0.96" }, { opacity: 1, scale: "1" }],
            { duration: 180, easing: "ease-out" }
        );
        windowAnimations.set(windowElement, animation);
        animation.finished.then(() => {
            if (windowAnimations.get(windowElement) === animation) windowAnimations.delete(windowElement);
        }).catch(() => {});
    }

    createTaskbarButton(windowElement);
    bringToFront(windowElement);
    windowElement.dispatchEvent(new Event("desktop:open"));
}

function hideWindow(windowElement, minimized) {
    cancelWindowAnimation(windowElement);
    if (reducedMotion.matches || !windowElement.animate) {
        windowElement.classList.remove("open");
        windowElement.inert = false;
        return;
    }

    windowElement.inert = true;
    const animation = windowElement.animate(
        [{ opacity: 1, scale: "1" }, { opacity: 0, scale: minimized ? "0.94" : "0.97" }],
        { duration: 150, easing: "ease-in", fill: "forwards" }
    );
    windowAnimations.set(windowElement, animation);
    animation.finished.then(() => {
        if (windowAnimations.get(windowElement) !== animation) return;
        windowElement.classList.remove("open");
        windowElement.inert = false;
        windowAnimations.delete(windowElement);
        animation.cancel();
    }).catch(() => {});
}

function closeWindow(windowElement) {
    hideWindow(windowElement, false);
    const button = getTaskbarButton(windowElement.id);
    if (button) button.remove();
    windowElement.dispatchEvent(new Event("desktop:close"));
}

function minimizeWindow(windowElement) {
    hideWindow(windowElement, true);
    const button = getTaskbarButton(windowElement.id);
    if (button) button.classList.remove("active");
}

// =========================================
// BOTÃO NA BARRA DE TAREFAS
// =========================================

function createTaskbarButton(windowElement) {
    // Se já existe, não cria outro
    if (getTaskbarButton(windowElement.id)) {
        return;
    }

    const button = document.createElement("button");

    button.classList.add("taskbar-window");
    button.dataset.taskbarWindow = windowElement.id;
    button.textContent = windowElement
        .querySelector(".window-title")
        .textContent.trim();

    if (windowElement.id === "navegador") {
        const icon = windowElement.querySelector(".window-title img").cloneNode();
        icon.className = "taskbar-window-icon";
        icon.alt = "";
        button.prepend(icon);
    }

    button.addEventListener("click", () => {
        const isOpen = windowElement.classList.contains("open");
        const isActive = button.classList.contains("active");

        // Comportamento do Windows de verdade:
        // - janela na frente  -> minimiza
        // - janela escondida ou atrás de outra -> traz pra frente
        if (isOpen && isActive) {
            minimizeWindow(windowElement);
        } else {
            openWindow(windowElement.id);
        }
    });

    taskbar.appendChild(button);
}

// =========================================
// ÍCONES DO DESKTOP (selecionar + abrir)
// =========================================

desktopIcons.forEach(icon => {
    icon.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); icon.click(); }
    });
    icon.addEventListener("click", () => {
        desktopIcons.forEach(other => other.classList.remove("selected"));
        icon.classList.add("selected");

        if (icon.dataset.window) {
            openWindow(icon.dataset.window);
        } else if (icon.dataset.link) {
            window.open(icon.dataset.link, "_blank", "noopener,noreferrer");
        }
    });
});

// MENU INICIAR
function closeStartMenu(restoreFocus = false) {
    startMenu.hidden = true;
    startButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) startButton.focus();
}

function openStartMenu() {
    startMenu.hidden = false;
    startButton.setAttribute("aria-expanded", "true");
    startMenu.querySelector(".start-menu-item").focus();
}

startButton.addEventListener("click", () => {
    if (startMenu.hidden) openStartMenu();
    else closeStartMenu(true);
});

document.addEventListener("pointerdown", event => {
    if (!startMenu.hidden && !startMenu.contains(event.target) && !startButton.contains(event.target)) {
        closeStartMenu(startMenu.contains(document.activeElement));
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !startMenu.hidden) {
        event.preventDefault();
        closeStartMenu(true);
    }
});

document.addEventListener("focusin", event => {
    if (!startMenu.hidden && !startMenu.contains(event.target) && !startButton.contains(event.target)) {
        closeStartMenu();
    }
});

// Tab funciona normalmente; as setas também percorrem os atalhos.
startMenu.addEventListener("keydown", event => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = [...startMenu.querySelectorAll(".start-menu-item")];
    const index = items.indexOf(document.activeElement);
    let next = event.key === "ArrowDown" ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = items.length - 1;
    event.preventDefault();
    items[next].focus();
});

startMenu.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => closeStartMenu(true));
});

// Os atalhos da apresentação e do menu usam o mesmo sistema de janelas.
document.querySelectorAll("[data-open-window]").forEach(button => {
    button.addEventListener("click", () => {
        const windowId = button.dataset.openWindow;
        closeStartMenu();
        openWindow(windowId);
        // Permite continuar a navegação pelo teclado na janela aberta.
        document.getElementById(windowId)?.querySelector(".close-btn")?.focus();
    });
});

// Clicar no fundo do desktop tira a seleção dos ícones
desktop.addEventListener("click", event => {
    if (
        event.target.classList.contains("desktop") ||
        event.target.classList.contains("taskbar")
    ) {
        desktopIcons.forEach(icon => icon.classList.remove("selected"));
    }
});


// =========================================
// CONFIGURAR CADA JANELA
// (fechar, minimizar, foco e arrastar)
// =========================================

windows.forEach(windowElement => {

    const header = windowElement.querySelector(".window-header");
    const closeButton = windowElement.querySelector(".close-btn");
    const minimizeButton = windowElement.querySelector(".minimize-btn");
    const maximizeButton = document.createElement("button");
    maximizeButton.type = "button";
    maximizeButton.className = "maximize-btn";
    maximizeButton.textContent = "□";
    maximizeButton.setAttribute("aria-label", "Maximizar janela");
    maximizeButton.title = "Maximizar janela";
    closeButton.before(maximizeButton);
    maximizeButton.addEventListener("click", () => {
        const maximized = windowElement.classList.toggle("is-maximized");
        const label = maximized ? "Restaurar janela" : "Maximizar janela";
        maximizeButton.setAttribute("aria-label", label);
        maximizeButton.title = label;
        maximizeButton.textContent = maximized ? "❐" : "□";
        if (!maximized) keepWindowsVisible();
    });

    // ----- Botões da janela -----

    closeButton.addEventListener("click", () => closeWindow(windowElement));
    minimizeButton.addEventListener("click", () => minimizeWindow(windowElement));

    // ----- Foco: clicar em qualquer parte traz pra frente -----
    // (o pointerdown do header também "borbulha" até aqui,
    //  então não precisa chamar bringToFront de novo no arrasto)

    windowElement.addEventListener("pointerdown", () => {
        bringToFront(windowElement);
    });

    // ----- Arrastar -----

    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    header.addEventListener("pointerdown", event => {
        // Não arrasta ao clicar nos botões
        if (windowElement.classList.contains("is-maximized") || event.button !== 0 || event.target.closest("button")) {
            return;
        }

        dragging = true;

        const rect = windowElement.getBoundingClientRect();

        offsetX = event.clientX - rect.left;
        offsetY = event.clientY - rect.top;

        // Sai do posicionamento centralizado e passa a usar left/top
        windowElement.style.transform = "none";
        windowElement.style.left = `${rect.left}px`;
        windowElement.style.top = `${rect.top}px`;

        header.setPointerCapture(event.pointerId);
    });

    header.addEventListener("pointermove", event => {
        if (!dragging || windowElement.classList.contains("is-maximized")) {
            return;
        }

        let x = event.clientX - offsetX;
        let y = event.clientY - offsetY;

        // Limites: não sai da tela e o título nunca fica embaixo da taskbar
        const maxX = Math.max(0, desktop.clientWidth - windowElement.offsetWidth);
        const maxY = Math.max(0, desktop.clientHeight - document.querySelector(".taskbar").offsetHeight - windowElement.offsetHeight);

        x = Math.max(0, Math.min(x, maxX));
        y = Math.max(0, Math.min(y, maxY));

        windowElement.style.left = `${x}px`;
        windowElement.style.top = `${y}px`;
    });

    header.addEventListener("pointerup", () => {
        dragging = false;
    });

    header.addEventListener("pointercancel", () => {
        dragging = false;
    });

    header.addEventListener("lostpointercapture", () => {
        dragging = false;
    });

    compactLayout.addEventListener("change", () => {
        dragging = false;
    });

});

// Recoloca janelas arrastadas na área visível ao redimensionar ou girar a tela.
function keepWindowsVisible() {
    windows.forEach(windowElement => {
        if (!windowElement.classList.contains("open") || windowElement.classList.contains("is-maximized") || !windowElement.style.left) return;
        const rect = windowElement.getBoundingClientRect();
        const maxX = Math.max(0, desktop.clientWidth - windowElement.offsetWidth);
        const maxY = Math.max(0, desktop.clientHeight - document.querySelector(".taskbar").offsetHeight - windowElement.offsetHeight);
        windowElement.style.left = `${Math.max(0, Math.min(rect.left, maxX))}px`;
        windowElement.style.top = `${Math.max(0, Math.min(rect.top, maxY))}px`;
    });
}

window.addEventListener("resize", keepWindowsVisible);
compactLayout.addEventListener("change", keepWindowsVisible);

// Apresenta o portfólio uma vez por navegador. Sem armazenamento disponível,
// mantém a apresentação acessível abrindo-a normalmente a cada carregamento.
try {
    const welcomeKey = "alan-portfolio:intro-seen";
    if (localStorage.getItem(welcomeKey) !== "true") {
        openWindow("sobre-mim");
        localStorage.setItem(welcomeKey, "true");
    }
} catch {
    openWindow("sobre-mim");
}
