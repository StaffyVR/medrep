import { API_URLS } from '../config';

const API_URL = API_URLS.reports;

const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('token')}`
});

export const getReports = async () => {
    try {
        const response = await fetch(API_URL, { headers: authHeaders() });
        if (!response.ok) throw new Error('Failed to fetch reports');
        return await response.json();
    } catch (error) {
        console.error(error);
        return [];
    }
};

export const getReport = async (id) => {
    try {
        const response = await fetch(`${API_URL}/${id}`, { headers: authHeaders() });
        if (!response.ok) throw new Error('Failed to fetch report');
        return await response.json();
    } catch (error) {
        console.error(error);
        return null;
    }
};

export const getSharedReport = async (id) => {
    try {
        const response = await fetch(`${API_URLS.view}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch shared report');
        return await response.json();
    } catch (error) {
        console.error(error);
        return null;
    }
};

export const saveReport = async (reportData) => {
    try {
        const method = reportData.id ? 'PATCH' : 'POST';
        const url = reportData.id ? `${API_URL}/${reportData.id}` : API_URL;

        const response = await fetch(url, {
            method,
            headers: authHeaders(),
            body: JSON.stringify(reportData),
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            const msg = err.message || `Server error ${response.status}`;
            console.error('[saveReport]', msg);
            return { error: msg };
        }
        return await response.json();
    } catch (error) {
        console.error('[saveReport]', error);
        return { error: error.message || 'Network error' };
    }
};

export const deleteReport = async (id) => {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
            headers: authHeaders(),
        });
        if (!response.ok) throw new Error('Failed to delete report');
        return true;
    } catch (error) {
        console.error(error);
        return false;
    }
};
