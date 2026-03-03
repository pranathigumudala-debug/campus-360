import useAuthStore from "@/store/authStore";

const fetchWithHeader = async (url: string, method: string = 'GET', body: any = null) => {
    const authHeader = useAuthStore.getState().getAuthHeader();
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

    const headers: Record<string, string> = {
        ...authHeader,
    };

    // Let fetch set the Content-Type (including boundary) for FormData
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }

    const options: RequestInit = {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : null,
    };

    const response = await fetch(url, options);
    if (!response.ok) {
        throw new Error('Network response was not ok');
    }
    return response.json();
};

export default fetchWithHeader;