// theme.js
/** function loadUserTheme() {
    const userTheme = localStorage.getItem('userTheme') || 'default';
    document.documentElement.setAttribute('data-theme', userTheme);
    document.getElementById('themeSelect').value = userTheme; // Set current theme in the dropdown
}

window.onload = loadUserTheme;
// Change theme based on selection
themeSelect.addEventListener('change', () => {
    const newTheme = themeSelect.value;
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('userTheme', newTheme);
});
const themeSelect = document.getElementById('themeSelect');
*/
fetch('/api/topNavOverlay')
    .then(response => response.text())
    .then(data => {
        document.getElementById('topNavContainer').innerHTML = data;

        // Open and close settings overlay

        const settingsButton = document.getElementById('settingsButtom');

        settingsButton.addEventListener('click', () => {
            settingsOverlay.style.display = 'block';
        });

        document.getElementById('logoutButton').addEventListener('click', function () {
            // Remove session data locally
            //localStorage.removeItem('sessionToken');

            // Notify the user of local logout
            //alert('You have been logged out locally.');
            // Attempt to send logout request to the server
            fetch('/logout', {
                method: 'POST',
                credentials: 'include'
            })
                .then(response => {
                    if (response.ok) {
                        // Redirect to login page
                        window.location.href = '/login';
                    } else {
                        console.error('Logout request failed:', response.status);
                    }
                })
                .catch(error => {
                    console.warn('Offline: logout request will be retried when back online.');
                    // Optionally store a flag for retrying the request later
                });
        });
    });

fetch('/api/settingsOverlay')
    .then(response => response.text())
    .then(data => {
        document.getElementById('settingsContainer').innerHTML = data;

        // Open and close settings overlay

        const settingsOverlay = document.getElementById('settingsOverlay');
        const closeButton = document.getElementById('closeButton');
        const themeSelect = document.getElementById('themeSelect');


        closeButton.addEventListener('click', () => {
            settingsOverlay.style.display = 'none';
        });

        themeSelect.addEventListener('change', () => {
            const newTheme = themeSelect.value;
            if (newTheme === "default") document.documentElement.removeAttribute('data-theme');
            else document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('userTheme', newTheme);
        });
        // Close overlay when clicking outside of content
        settingsOverlay.addEventListener('click', (event) => {
            if (event.target === settingsOverlay) {
                settingsOverlay.style.display = 'none';
            }
        });
    });










