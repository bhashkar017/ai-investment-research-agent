import axios from 'axios';

// In production (Vercel), VITE_API_URL points to the Render backend.
// In development, Vite proxy handles /api requests so baseURL stays empty.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000, // 2 minute safety timeout
});

export const researchService = {
  search: async (query) => {
    const response = await apiClient.get('/api/search', {
      params: { q: query }
    });
    return response.data;
  },

  /**
   * Executes the end-to-end multi-agent research workflow.
   * @param {string} companyName - The name or ticker symbol of the company.
   * @param {string} [researchGoal] - Optional user instructions or thesis focus.
   * @returns {Promise<Object>} The final compiled research report state.
   */
  analyze: async (companyName, researchGoal) => {
    const response = await apiClient.post('/api/research', {
      companyName,
      researchGoal: researchGoal || undefined,
    });
    return response.data;
  },

  /**
   * Checks the health of the backend server and its database connection.
   * @returns {Promise<Object>} Service health details.
   */
  checkHealth: async () => {
    const response = await apiClient.get('/api/health');
    return response.data;
  },
};
