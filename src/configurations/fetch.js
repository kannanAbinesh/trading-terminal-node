document.addEventListener('DOMContentLoaded', function () {

    var settings = options || {};
    var fetchOptions = {};
    Object.keys(settings).forEach(function (key) { if (key !== "quiet" && key !== "message") fetchOptions[key] = settings[key]; });

    function apiFetch(url, options) {

        return fetch(url,)

    };

});