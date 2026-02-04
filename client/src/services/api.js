import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Player APIs
export const playerAPI = {
    getAll: (params) => api.get('/players', { params }),
    getById: (id) => api.get(`/players/${id}`),
    create: (formData) => api.post('/players', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    update: (id, formData) => api.put(`/players/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    delete: (id) => api.delete(`/players/${id}`),
    import: (formData) => api.post('/players/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    reset: () => api.post('/players/reset')
};

// Team APIs
export const teamAPI = {
    getAll: () => api.get('/teams'),
    getById: (id) => api.get(`/teams/${id}`),
    create: (formData) => api.post('/teams', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    update: (id, formData) => api.put(`/teams/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    delete: (id) => api.delete(`/teams/${id}`),
    reset: () => api.post('/teams/reset')
};

// Auction APIs
export const auctionAPI = {
    getState: () => api.get('/auction/state'),
    start: () => api.post('/auction/start'),
    pause: () => api.post('/auction/pause'),
    stop: () => api.post('/auction/stop'),
    nextPlayer: (playerId) => api.post('/auction/next-player', { playerId }),
    placeBid: (data) => api.post('/auction/bid', data),
    sell: (data) => api.post('/auction/sell', data),
    unsold: (playerId) => api.post('/auction/unsold', { playerId }),
    undo: () => api.post('/auction/undo'),
    reset: () => api.post('/auction/reset')
};

export default api;
