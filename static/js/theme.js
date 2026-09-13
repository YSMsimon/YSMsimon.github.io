// Apply the shared preference before rendering any page, including direct blog visits.
(function () {
    var saved = document.cookie.split(';').map(function (cookie) {
        return cookie.trim();
    }).find(function (cookie) { return cookie.startsWith('themeState='); });
    document.documentElement.dataset.theme = saved === 'themeState=Dark' ? 'Dark' : 'Light';
})();
