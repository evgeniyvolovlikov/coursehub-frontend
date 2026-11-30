(function () {
    var theme = 'light';
    try {
        var saved = localStorage.getItem('ngalg.theme');
        var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        theme = saved === 'dark' || (saved !== 'light' && prefersDark) ? 'dark' : 'light';
    } catch (e) {}
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
})();
