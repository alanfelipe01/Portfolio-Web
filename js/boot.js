(() => {
    const key = "alan-portfolio:boot-seen";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const replay = document.getElementById("replay-boot");
    replay.addEventListener("click", () => {
        closeStartMenu();
        start();
    });
    let seen = false;
    try { seen = sessionStorage.getItem(key) === "true"; } catch { /* A abertura continua disponível sem armazenamento. */ }
    if (!seen && !reducedMotion.matches) start();

    function start() {
    const dialog = document.createElement("dialog");
    if (typeof dialog.showModal !== "function") return;
    dialog.className = "boot-screen";
    dialog.setAttribute("aria-label", "Inicialização do portfólio");
    dialog.innerHTML = '<div class="boot-terminal"><div class="boot-title">BIOS</div><div class="boot-subtitle">Sistema de inicialização</div><div class="boot-log" aria-hidden="true"></div><span class="boot-cursor" aria-hidden="true"></span></div><img class="boot-glitch" src="assets/glitch/glitch-boot.png" alt=""><button class="boot-skip" type="button">Pular abertura</button>';
    document.body.append(dialog);
    const terminal = dialog.querySelector(".boot-terminal");
    const log = dialog.querySelector(".boot-log");
    const skip = dialog.querySelector(".boot-skip");
    const lines = [
        ["> power_on --self-test"], ["  Processador virtual .................... OK", "ok"], ["  Memória do sistema ..................... OK", "ok"],
        ["  Controlador de vídeo ................... OK", "ok"], ["  Teclado e ponteiro ..................... OK", "ok"], [""],
        ["> ls /system/drivers"], ["  video.sys  keyboard.sys  mouse.sys"], ["> mount /portfolio"],
        ["  Sistema de arquivos .................... OK", "ok"], ["  Lendo diretório /projetos .............. OK", "ok"],
        ["  Lendo diretório /eventos ............... OK", "ok"], ["  Carregando registros e fotografias ..... OK", "ok"], [""],
        ["> check --dependencies"], ["  Temas visuais .......................... OK", "ok"], ["  Explorador de arquivos ................. OK", "ok"],
        ["  Gerenciador de janelas ................. OK", "ok"], ["> start desktop --retro"], ["  Preparando área de trabalho ............ OK", "ok"],
        ["  Inicializando interface ............... FALHA", "warn"], ["  ERRO: processo desconhecido detectado", "warn"],
        ["> ps aux | find \"glitch\""], ["  glitch.exe encontrado", "warn"], [""], ["> glitch.exe: deixa comigo.", "ok"],
        ["> glitch.exe --repair desktop"], ["  Restaurando interface .................. OK", "ok"],
        ["  Verificando integridade ................ OK", "ok"], ["> Sistema pronto. Iniciando área de trabalho...", "ok"]
    ];
    const timers = [];
    function finish() {
        timers.forEach(clearTimeout);
        try { sessionStorage.setItem(key, "true"); } catch { /* A próxima visita pode exibir a abertura novamente. */ }
        if (dialog.open) dialog.close();
        dialog.remove();
        document.dispatchEvent(new Event("alan-portfolio:boot-finished"));
    }
    skip.addEventListener("click", finish);
    dialog.addEventListener("cancel", event => { event.preventDefault(); finish(); });
    try { dialog.showModal(); } catch { dialog.remove(); return; }
    skip.focus();
    lines.forEach(([text, kind], index) => timers.push(setTimeout(() => {
        const row = document.createElement("div");
        row.className = "boot-line" + (kind ? " " + kind : "");
        row.textContent = text || "\u00a0";
        log.append(row);
        if (text.includes("glitch.exe encontrado")) dialog.classList.add("glitching");
        terminal.scrollTop = terminal.scrollHeight;
    }, 180 + index * 205)));
    if (reducedMotion.matches) {
        timers.forEach(clearTimeout);
        const message = document.createElement("div");
        message.className = "boot-line ok";
        message.textContent = "Sistema pronto. Iniciando área de trabalho...";
        log.append(message);
        timers.push(setTimeout(finish, 1500));
    } else {
        timers.push(setTimeout(finish, 7000));
    }
    }
})();
