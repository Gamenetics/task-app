function applySettings(settings) {
    const newTheme = settings.theme;
    console.log("set new theme", settings, settings.theme)
    if (newTheme === "default") document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', newTheme);
    // Set volume and font size as needed
}

async function loadSettings() {
    try {
        const response = await fetch('/api/settingsOverlay');
        const data = await response.text()
        document.getElementById('settingsContainer').innerHTML = data;

        // Open and close settings overlay

        const settingsOverlay = document.getElementById('settingsOverlay');
        const closeButton = document.getElementById('closeButton');
        const themeSelect = document.getElementById('themeSelect');

        const userSettings = await getSettings();
        console.log("Why wont u wrok", userSettings)
        closeButton.addEventListener('click', () => {
            settingsOverlay.style.display = 'none';
        });

        themeSelect.addEventListener('change', () => {
            const newTheme = themeSelect.value;
            console.log("selected theme", newTheme)
            userSettings.theme = newTheme
            console.log("set themes", userSettings)
            applySettings(userSettings)
            updateSettings(userSettings)
        });
        // Close overlay when clicking outside of content
        settingsOverlay.addEventListener('click', (event) => {
            if (event.target === settingsOverlay) {
                settingsOverlay.style.display = 'none';
            }
        });
    }
    catch { }
}

export {
    loadSettings,
    applySettings
  };