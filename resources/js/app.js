// Alpine en build CSP : aucune expression évaluée à la volée, compatible avec une CSP sans 'unsafe-eval'.
// Chaque comportement est donc déclaré ici comme composant nommé.
import Alpine from '@alpinejs/csp';

Alpine.data('shell', () => ({
    sidebarOpen: false,
    toggleSidebar() { this.sidebarOpen = !this.sidebarOpen; },
    closeSidebar() { this.sidebarOpen = false; },
    get sidebarClass() { return this.sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'; },
}));

Alpine.data('dismissible', () => ({
    shown: true,
    dismiss() { this.shown = false; },
}));

Alpine.data('reveal', () => ({
    visible: false,
    toggle() { this.visible = !this.visible; },
    get type() { return this.visible ? 'text' : 'password'; },
    get label() { return this.visible ? 'Masquer' : 'Afficher'; },
}));

Alpine.data('copyable', () => ({
    copied: false,
    async copy() {
        const text = this.$refs.source?.innerText?.trim() ?? '';
        try {
            await navigator.clipboard.writeText(text);
            this.copied = true;
            setTimeout(() => { this.copied = false; }, 2000);
        } catch (e) { /* presse-papiers indisponible : l'utilisateur copie à la main */ }
    },
    get label() { return this.copied ? 'Copié' : 'Copier'; },
}));

Alpine.data('confirmZone', () => ({
    open: false,
    get closed() { return !this.open; },
    show() { this.open = true; },
    hide() { this.open = false; },
}));

window.Alpine = Alpine;
Alpine.start();
