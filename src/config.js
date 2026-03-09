const getApiBaseUrl = () => {
    // If the environment variable is set, use it
    if (import.meta.env.VITE_API_BASE_URL) {
        return import.meta.env.VITE_API_BASE_URL;
    }

    // Automatically infer the backend API.
    // Replace YOUR_RENDER_URL with the link from Render (e.g., https://medrep.onrender.com)
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return `http://localhost:5000`;
    }

    // Change this to your Render URL after you create the service
    return `YOUR_RENDER_URL_HERE`;
};

export const API_BASE_URL = getApiBaseUrl();
export const API_URLS = {
    reports: `${API_BASE_URL}/api/reports`,
    auth: `${API_BASE_URL}/api/auth`,
    admin: `${API_BASE_URL}/api/admin`,
    view: `${API_BASE_URL}/api/view`
};
