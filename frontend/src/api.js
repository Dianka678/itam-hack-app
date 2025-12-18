import axios from 'axios';

const API_URL = 'http://localhost:8000';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Добавляем токен к каждому запросу
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Обработка ошибок
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

export const authAPI = {
    loginTelegram: (telegramData) => api.post('/api/auth/telegram', telegramData),
    loginAdmin: (email, password) => api.post('/api/auth/login', { email, password }),
};

export const usersAPI = {
    getMe: () => api.get('/api/users/me'),
    updateMe: (userData) => api.put('/api/users/me', userData),
    updateSkills: (skills) => api.put('/api/users/me/skills', { skills }),
    getUser: (userId) => api.get(`/api/users/${userId}`),
    getHackathonParticipants: (hackathonId, skills = []) =>
        api.get(`/api/users/hackathon/${hackathonId}`, { params: { skills } }),
};

export const hackathonsAPI = {
    getHackathons: () => api.get('/api/hackathons'),
    getHackathon: (hackathonId) => api.get(`/api/hackathons/${hackathonId}`),
    registerForHackathon: (hackathonId) => api.post(`/api/hackathons/${hackathonId}/register`),
};

export const teamsAPI = {
    createTeam: (teamData) => api.post('/api/teams/', teamData),
    getTeam: (teamId) => api.get(`/api/teams/${teamId}`),
    getHackathonTeams: (hackathonId) => api.get(`/api/teams/hackathon/${hackathonId}`),
    joinTeamByCode: (inviteCode) => api.post(`/api/teams/join/${inviteCode}`),
    createInvitation: (invitationData) => api.post('/api/teams/invitations/', invitationData),
    getMyInvitations: () => api.get('/api/teams/invitations/me'),
    acceptInvitation: (invitationId) => api.post(`/api/teams/invitations/${invitationId}/accept`),
    rejectInvitation: (invitationId) => api.post(`/api/teams/invitations/${invitationId}/reject`),
};

export const notificationsAPI = {
    getNotifications: (unreadOnly = false) => api.get('/api/notifications/', { params: { unread_only: unreadOnly } }),
    markAsRead: (notificationId) => api.post(`/api/notifications/${notificationId}/read`),
    getUnreadCount: () => api.get('/api/notifications/unread/count'),
};

export const adminAPI = {
    createHackathon: (hackathonData) => api.post('/api/admin/hackathons/', hackathonData),
    updateHackathon: (hackathonId, hackathonData) => api.put(`/api/admin/hackathons/${hackathonId}`, hackathonData),
    deleteHackathon: (hackathonId) => api.delete(`/api/admin/hackathons/${hackathonId}`),
    getStats: (hackathonId) => api.get(`/api/admin/stats/${hackathonId}`),
    exportTeams: (hackathonId) => api.get(`/api/admin/export/teams/${hackathonId}`),
};

export default api;