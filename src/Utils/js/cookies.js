/* Small cookie helper for the things the browser remembers (the last opened page, the minimised trade box, the Trade Panel values).
   These cookies do not expire. The server removes them when the user logs out (helpers/session.js, endSession).
   The login itself is a signed httpOnly cookie that only the server can read.

   Cookies.get("route")              -> "dashboard" or ""
   Cookies.set("route", "dashboard") */
(function () {

    const TEN_YEARS_IN_SECONDS = 10 * 365 * 24 * 60 * 60;

    function get(name) {
        const parts = document.cookie.split("; ");
        for (let index = 0; index < parts.length; index++) {
            const separator = parts[index].indexOf("=");
            if (parts[index].slice(0, separator) === name) return decodeURIComponent(parts[index].slice(separator + 1));
        };
        return "";
    };

    function set(name, value) {
        document.cookie = name + "=" + encodeURIComponent(value) + "; path=/; max-age=" + TEN_YEARS_IN_SECONDS + "; SameSite=Lax";
    };

    window.Cookies = { get: get, set: set };
})();
