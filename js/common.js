export function readCookie(name) {
    const prefix = name + '=';
    const cookie = document.cookie.split('; ').find(part => part.startsWith(prefix));
    if (!cookie) return null;
    try {
        const bytes = Uint8Array.from(atob(cookie.slice(prefix.length)), char => char.charCodeAt(0));
        return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
        return null;
    }
}

export function saveCookie(name, value) {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    const data = btoa(String.fromCharCode(...bytes));
    const path = location.pathname.slice(0, location.pathname.lastIndexOf('/') + 1);
    document.cookie = name + '=' + data + '; Path=' + path + '; Max-Age=2592000; SameSite=Lax';
}

export function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}
