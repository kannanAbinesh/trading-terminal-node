/* Application name and logo (from the Site Settings page).
   Every element marked data-brand-name gets the application name, every element marked data-brand-logo gets the logo image
   (or keeps its icon when there is no logo), and the browser tab title gets the name.

   Branding.apply() reads GET getSiteSettings (open to everybody, so the login page can use it) and updates the page.
   The Site Settings page calls window.parent.Branding.apply() after a save, so the side menu changes at once. */
(function () {

    const SITE_SETTINGS_URL = "/api/v1/siteSettings/getSiteSettings";

    function showLogo(container, logoUrl, name) {
        const oldImage = container.querySelector("img");
        if (oldImage) oldImage.remove();

        container.classList.toggle("brand-logo-has-image", Boolean(logoUrl));
        if (!logoUrl) return;

        const image = document.createElement("img");
        image.src = logoUrl;
        image.alt = name;
        container.appendChild(image);
    };

    async function apply() {
        const answer = await window.apiFetch(SITE_SETTINGS_URL, { quiet: true });
        if (!answer.ok) return null;

        const settings = answer.data.siteSettings;
        document.querySelectorAll("[data-brand-name]").forEach(function (element) { element.textContent = settings.applicationName; });
        document.querySelectorAll("[data-brand-logo]").forEach(function (element) { showLogo(element, settings.logoUrl, settings.applicationName); });

        const pageName = document.body.dataset.pageName;
        document.title = pageName ? pageName + " | " + settings.applicationName : settings.applicationName;
        return settings;
    };

    window.Branding = { apply: apply };
    document.addEventListener("DOMContentLoaded", apply);
})();
