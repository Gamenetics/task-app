export function createNotificationItem(item) {
    if (!item) throw new Error('Invalid notification data');

    const li = document.createElement('li');
    li.classList.add('notification-item');

    if (item.action) {
        li.addEventListener('click', () => {
            switch (item.action) {
                case 'setting':
                    document.getElementById('settingsOverlay').style.display = 'block';
                    break;
                case 'click':
                    li.remove();
                    break;
                case 'tasks':
                    window.location.href = "/tasks";
                    break;
                default:
                    console.warn('Unknown notification action:', item.action);
            }
        });
    }
    const icon = document.createElement('div');
    icon.classList.add('notification-icon');
    icon.textContent = item.icon || '📢';
    li.appendChild(icon);

    const content = document.createElement('div');
    content.classList.add('notification-content');

    const title = document.createElement('div');
    title.classList.add('notification-title');
    title.textContent = item.title;

    const text = document.createElement('div');
    text.classList.add('notification-text');
    //Replace \n with <br> for new lines
    text.innerHTML = item.text.replace(/\n/g, "<br>");


    content.appendChild(title);
    content.appendChild(text);
    
    li.appendChild(content);

    return li;
}