/* Site Settings page (developer only) : the logo, the application name, Trading ON / OFF and the news minutes.
   Everything is saved in one JSON file (src/Utils/JSON/siteSettings.json) and the live trading uses it :
     - Trading ON / OFF and the news minutes are read by the live signal and by the MT5 EA,
     - the name and the logo are shown in the side menu, on the login page and in the browser tab.

   Server routes : GET getSiteSettings, POST manageSiteSettings, POST uploadSiteSettingsImages, DELETE deleteSiteSettingsImage. */
document.addEventListener('DOMContentLoaded', async function () {

    /* Variables. */
    const SITE_SETTINGS_URL = '/api/v1/siteSettings/';
    const nameInput = document.getElementById('applicationName');
    const beforeInput = document.getElementById('newsMinutesBefore');
    const afterInput = document.getElementById('newsMinutesAfter');
    const tradingButton = document.getElementById('site-settings-trading-btn');
    const saveButton = document.getElementById('site-settings-save-btn');
    const logoBox = document.getElementById('site-settings-logo');
    const logoFile = document.getElementById('site-settings-logo-file');
    const uploadButton = document.getElementById('site-settings-upload-btn');
    const removeButton = document.getElementById('site-settings-remove-btn');

    let tradingEnabled = true;

    /* Shows the saved settings in the page. */
    function showSettings(settings) {
        nameInput.value = settings.applicationName;
        beforeInput.value = settings.newsMinutesBefore;
        afterInput.value = settings.newsMinutesAfter;
        showTrading(settings.tradingEnabled);
        showLogo(settings.logoUrl);
    };

    function showTrading(enabled) {
        tradingEnabled = Boolean(enabled);
        tradingButton.querySelector('span').textContent = tradingEnabled ? 'Trading ON' : 'Trading OFF';
        tradingButton.classList.toggle('site-settings-switch-off', !tradingEnabled);
        tradingButton.setAttribute('aria-checked', String(tradingEnabled));
    };

    function showLogo(logoUrl) {
        const oldImage = logoBox.querySelector('img');
        if (oldImage) oldImage.remove();

        logoBox.classList.toggle('brand-logo-has-image', Boolean(logoUrl));
        removeButton.hidden = !logoUrl;

        if (!logoUrl) return;
        const image = document.createElement('img');
        image.src = logoUrl;
        image.alt = 'Logo';
        logoBox.appendChild(image);
    };

    /* The side menu of the wrapper shows the new name and logo at once. */
    function refreshWrapper() {
        try { if (window.parent !== window && window.parent.Branding) window.parent.Branding.apply(); } catch (error) { };
    };

    const saved = await apiFetch(SITE_SETTINGS_URL + 'getSiteSettings', { quiet: true });
    if (saved.ok) showSettings(saved.data.siteSettings);

    tradingButton.onclick = function () { showTrading(!tradingEnabled); };

    /* Save : the name, Trading ON / OFF and the news minutes. */
    saveButton.onclick = async function () {
        if (!nameInput.value.trim()) return Toaster.warning('Please enter the application name.');
        if (beforeInput.value === '' || afterInput.value === '') return Toaster.warning('Please enter the news minutes (0 or more).');

        saveButton.disabled = true;
        const answer = await apiFetch(SITE_SETTINGS_URL + 'manageSiteSettings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                siteSettingsData: {
                    applicationName: nameInput.value.trim(),
                    tradingEnabled: tradingEnabled,
                    newsMinutesBefore: beforeInput.value,
                    newsMinutesAfter: afterInput.value
                }
            })
        });
        saveButton.disabled = false;

        if (!answer.ok) return;
        showSettings(answer.data.siteSettings);
        refreshWrapper();
    };

    /* Logo : saved as soon as a picture is chosen. */
    uploadButton.onclick = function () { logoFile.click(); };

    logoFile.onchange = async function () {
        const file = logoFile.files[0];
        logoFile.value = '';
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        uploadButton.disabled = true;
        const answer = await apiFetch(SITE_SETTINGS_URL + 'uploadSiteSettingsImages', { method: 'POST', body: formData });
        uploadButton.disabled = false;

        if (!answer.ok) return;
        showLogo(answer.data.siteSettings.logoUrl);
        refreshWrapper();
    };

    removeButton.onclick = async function () {
        removeButton.disabled = true;
        const answer = await apiFetch(SITE_SETTINGS_URL + 'deleteSiteSettingsImage', { method: 'DELETE' });
        removeButton.disabled = false;

        if (!answer.ok) return;
        showLogo('');
        refreshWrapper();
    };
});
