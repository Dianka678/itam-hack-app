import React, { useState, useEffect } from 'react';
import axios from 'axios';
import api from './api';
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

function App() {
    const [health, setHealth] = useState(null);
    const [users, setUsers] = useState([]);
    const [hackathons, setHackathons] = useState([]);
    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [authCode, setAuthCode] = useState('123456');
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));

    const [showCreateHackathonModal, setShowCreateHackathonModal] = useState(false);
    const [hackathonData, setHackathonData] = useState({
        name: '',
        description: '',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        max_team_size: 4,
        status: 'open'
    });
    const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
    const [teamData, setTeamData] = useState({
        name: '',
        hackathon_id: '',
        role: ''
    });
    const [view, setView] = useState('main'); // 'main' | 'hackathons' | 'hackathon-detail' | 'profile'
    const [selectedHackathon, setSelectedHackathon] = useState(null);
    const [adminEmail, setAdminEmail] = useState('admin@itam.ru');
    const [adminPassword, setAdminPassword] = useState('admin123');
    const [telegramUsername, setTelegramUsername] = useState('');
    const [telegramCode, setTelegramCode] = useState('');
    const [profile, setProfile] = useState(null);
    const [editMode, setEditMode] = useState(false);
    const [freeUsers, setFreeUsers] = useState([]);
    const [selectedSkills, setSelectedSkills] = useState([]);
    const [currentTeamId, setCurrentTeamId] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    // Проверка здоровья API
    useEffect(() => {
        checkHealth();
    }, []);

    const checkHealth = async () => {
        try {
            await api.get('/api/health');
            setHealth('healthy');
        } catch (error) {
            setHealth('unhealthy');
            setError('Не удалось подключиться к API');
        } finally {
            setLoading(false);
        }
    };

    const loadData = async () => {
        try {

            const [usersRes, hackathonsRes, teamsRes] = await Promise.all([
                api.get('/api/users'),
                api.get('/api/hackathons'),
                api.get('/api/teams')
            ]);

            setUsers(usersRes.data);
            setHackathons(hackathonsRes.data);
            setTeams(teamsRes.data);
            setLoading(false);
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
            setError('Ошибка загрузки данных');
            setLoading(false);
        }
    };
    const loadProfile = async () => {
        try {
            const response = await api.get('/api/users/me/profile');
            setProfile(response.data);
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
        }
    };
    const handleTelegramLogin = async () => {
        try {
            const response = await api.post('/api/auth/telegram', {
                telegram_id: 123456789 + Math.floor(Math.random() * 1000),
                username: telegramUsername || `user${Date.now()}`,
                full_name: 'Тестовый Пользователь',
                auth_date: Math.floor(Date.now() / 1000),
                hash: 'demo_hash'
            });

            const { access_token, user: userData } = response.data;
            localStorage.setItem('token', access_token);
            localStorage.setItem('user', JSON.stringify(userData));


            setToken(access_token);
            setUser(userData);

            await loadProfile();
            await loadData();

            setError(null);
        } catch (error) {
            console.error('Ошибка авторизации:', error);
            setError('Ошибка авторизации');
        }
    };



    const handleAdminLogin = async () => {
        try {
            const response = await api.post('/api/auth/login', {
                email: adminEmail,
                password: adminPassword
            });

            const { access_token, user: userData } = response.data;
            localStorage.setItem('token', access_token);
            localStorage.setItem('user', JSON.stringify(userData));

            setToken(access_token);
            setUser(userData);

            await loadProfile();
            await loadData(); // ← теперь с токеном

            setError(null);
        } catch (error) {
            console.error('Ошибка входа:', error);
            setError('Неверные учетные данные');
        }
    };
    const loadNotifications = async () => {
        try {
            const res = await api.get('/api/notifications/');
            const unread = res.data.filter(n => !n.is_read).length;
            setUnreadCount(unread);
        } catch (error) {
            console.error('Ошибка загрузки уведомлений:', error);
        }
    };
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);

    };

    const handleCreateTeam = async () => {
        if (!hackathons.length) return;

        const role = prompt("Ваша роль в команде (frontend/backend/design/manager):");
        if (!role) return;

        try {
            const response = await api.post('/api/teams/', {
                name: `Команда ${Date.now().toString().slice(-4)}`,
                hackathon_id: hackathons[0].id,
                description: 'Новая команда',
                role: role.trim()
            });

            alert(`Команда создана! Код: ${response.data.invite_code}`);
            loadData();
        } catch (error) {
            console.error('Ошибка создания команды:', error);
            alert('Ошибка создания команды');
        }
    };
    const loadFreeUsers = async (hackathonId) => {
        try {
            const response = await api.get('/api/users/free', {
                params: { hackathon_id: Number(hackathonId) }
            });
            setFreeUsers(response.data || []);
        } catch (error) {
            console.error('Ошибка загрузки свободных участников:', error);
            setFreeUsers([]);
        }
    };

    if (loading) {
        return (
            <div style={styles.container}>
                <div style={styles.loading}>Загрузка...</div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <h1>ITAM Хакатон Платформа</h1>
                <div style={styles.statusBar}>
                    <div style={styles.healthStatus}>
                        API: <span style={{ color: health === 'healthy' ? 'green' : 'red' }}>
                            {health === 'healthy' ? '✓' : '✗'}
                        </span>
                    </div>
                    {user && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            {/* Уведомления */}
                            <div style={{ position: 'relative' }}>
                                <button
                                    onClick={() => alert('Уведомления (в разработке)')}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        color: 'white',
                                        fontSize: '1.5rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    🔔
                                    {unreadCount > 0 && (
                                        <span style={{
                                            position: 'absolute',
                                            top: '-5px',
                                            right: '-10px',
                                            backgroundColor: 'red',
                                            color: 'white',
                                            borderRadius: '50%',
                                            width: '20px',
                                            height: '20px',
                                            display: 'flex',
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            fontSize: '0.8rem'
                                        }}>
                                            {unreadCount}
                                        </span>
                                    )}
                                </button>
                            </div>

                            {/* Иконка профиля */}
                            <button
                                onClick={() => setView('profile')}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'white',
                                    fontSize: '1.5rem',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.3rem'
                                }}
                            >
                                👤
                                {user.is_admin && (
                                    <span style={styles.adminBadge}>Админ</span>
                                )}
                            </button>
                        </div>
                    )}
                </div>

            </header>

            <main style={styles.main}>
                {error && (
                    <div style={styles.error}>
                        {error}
                    </div>
                )}

                {!token ? (
                    <div style={styles.authSection}>
                        <h2>Авторизация</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', margin: '2rem 0' }}>
                            <div style={{ marginTop: '1rem' }}>
                                <h3 style={{ textAlign: 'center', marginBottom: '1rem' }}>Вход через Telegram</h3>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>Ваш Telegram username (@username)</label>
                                    <input
                                        type="text"
                                        value={telegramUsername}
                                        onChange={(e) => setTelegramUsername(e.target.value.replace('@', ''))}
                                        style={{ width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '8px' }}
                                        placeholder="username"
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>Код из бота (6 цифр)</label>
                                    <input
                                        type="text"
                                        value={telegramCode}
                                        onChange={(e) => setTelegramCode(e.target.value)}
                                        style={{ width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '8px' }}
                                        placeholder="123456"
                                    />
                                </div>
                                <button
                                    onClick={handleTelegramLogin}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#0088cc',
                                        color: 'white',
                                        border: 'none',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        fontSize: '1rem'
                                    }}
                                >
                                    Войти через Telegram
                                </button>
                            </div>
                            <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '1.5rem' }}>
                                <h3 style={{ textAlign: 'center', marginBottom: '1rem' }}>Вход для организаторов</h3>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        value={adminEmail}
                                        onChange={(e) => setAdminEmail(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '0.75rem',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px',
                                            fontSize: '1rem'
                                        }}
                                        placeholder="admin@itam.ru"
                                    />
                                </div>
                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                                        Пароль
                                    </label>
                                    <input
                                        type="password"
                                        value={adminPassword}
                                        onChange={(e) => setAdminPassword(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '0.75rem',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px',
                                            fontSize: '1rem'
                                        }}
                                        placeholder="••••••••"
                                    />
                                </div>
                                <button
                                    onClick={handleAdminLogin}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#4f46e5',
                                        color: 'white',
                                        border: 'none',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        fontSize: '1rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Войти как организатор
                                </button>
                                <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '0.9rem', marginTop: '1rem' }}>
                                    Демо доступ: admin@itam.ru / admin123
                                </p>
                            </div>
                        </div>
                    </div>
                ) : view === 'profile' ? (
                    <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
                        <button
                            onClick={() => setView('main')}
                            style={{ marginBottom: '1.5rem', padding: '0.5rem', backgroundColor: '#6b7280', color: 'white', border: 'none', borderRadius: '4px' }}
                        >
                            ← Назад
                        </button>
                        <h2>Мой профиль</h2>
                        {profile && (editMode ? (
                            <div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>Telegram username (не редактируется)</label>
                                    <input
                                        type="text"
                                        value={`@${profile.username}`}
                                        disabled
                                        style={{ width: '100%', padding: '0.5rem', backgroundColor: '#f3f4f6' }}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>Имя</label>
                                    <input
                                        type="text"
                                        value={profile.first_name || ''}
                                        onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem' }}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>Фамилия</label>
                                    <input
                                        type="text"
                                        value={profile.last_name || ''}
                                        onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem' }}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>О себе</label>
                                    <textarea
                                        value={profile.bio || ''}
                                        onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', minHeight: '80px' }}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>Роль</label>
                                    <select
                                        value={profile.role || ''}
                                        onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem' }}
                                    >
                                        <option value="">Выберите роль</option>
                                        <option value="frontend">Фронтенд</option>
                                        <option value="backend">Бэкенд</option>
                                        <option value="design">Дизайн</option>
                                        <option value="manager">Менеджмент</option>
                                    </select>
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label>Навыки</label>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                                        {[
                                            'React', 'Node.js', 'Python', 'TypeScript', 'PostgreSQL', 'MongoDB',
                                            'Docker', 'AWS', 'Figma', 'UI/UX', 'Machine Learning', 'Blockchain',
                                            'Java', 'Go', 'Rust', 'Kubernetes'
                                        ].map(skill => (
                                            <label key={skill} style={{ display: 'flex', alignItems: 'center' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={profile.skills?.includes(skill)}
                                                    onChange={(e) => {
                                                        const newSkills = e.target.checked
                                                            ? [...(profile.skills || []), skill]
                                                            : (profile.skills || []).filter(s => s !== skill);
                                                        setProfile({ ...profile, skills: newSkills });
                                                    }}
                                                    style={{ marginRight: '0.5rem' }}
                                                />
                                                {skill}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                                    <button
                                        onClick={async () => {
                                            try {
                                                const profileData = {
                                                    first_name: profile.first_name,
                                                    last_name: profile.last_name,
                                                    bio: profile.bio,
                                                    role: profile.role,
                                                    skills: profile.skills || []
                                                };
                                                await api.put('/api/users/me/profile', profileData);
                                                setEditMode(false);
                                                await loadProfile();
                                                alert('Профиль сохранён!');
                                            } catch (error) {
                                                console.error('Ошибка сохранения:', error);
                                                alert('Ошибка сохранения профиля');
                                            }
                                        }}
                                        style={{ ...styles.createButton, flex: 1 }}
                                    >
                                        Сохранить
                                    </button>
                                    <button
                                        onClick={() => setEditMode(false)}
                                        style={{ ...styles.createButton, backgroundColor: '#6b7280', flex: 1 }}
                                    >
                                        Отмена
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <p><strong>Telegram:</strong> @{profile.username}</p>
                                <p><strong>Имя:</strong> {profile.first_name || 'Не указано'}</p>
                                <p><strong>Фамилия:</strong> {profile.last_name || 'Не указано'}</p>
                                <p><strong>О себе:</strong> {profile.bio || 'Не указано'}</p>
                                <p><strong>Роль:</strong> {profile.role || 'Не указано'}</p>
                                <p><strong>Навыки:</strong> {profile.skills?.join(', ') || 'Не указано'}</p>
                                <button
                                    onClick={() => setEditMode(true)}
                                    style={{ ...styles.createButton, marginTop: '1.5rem' }}
                                >
                                    Редактировать профиль
                                </button>
                                {!profile.first_name && !profile.last_name && (
                                    <p style={{ marginTop: '1rem', color: '#d97706', fontStyle: 'italic' }}>
                                        Заполните имя и фамилию, чтобы появиться в списке свободных участников.
                                    </p>
                                )}
                            </div>
                        ))}
                        {!profile && (
                            <p>Загрузка профиля...</p>
                        )}
                    </div>
                ) : view === 'hackathons' ? (
                    // === СТРАНИЦА СО СПИСКОМ ХАКАТОНОВ ===
                    <div style={{ padding: '2rem' }}>
                        <button onClick={() => setView('main')} style={{ marginBottom: '1rem' }}>
                            ← Назад
                        </button>
                        <h2>Хакатоны ({hackathons.length})</h2>
                        <div style={styles.cards}>
                            {hackathons.map(h => (
                                <div key={h.id} style={styles.card}>
                                    <h3>{h.name}</h3>
                                    <p>{h.description || 'Описание отсутствует'}</p>
                                    <p><strong>Статус:</strong> {h.status}</p>
                                    <p><strong>Макс. размер команды:</strong> {h.max_team_size}</p>
                                    <button
                                        onClick={async () => {
                                            setSelectedHackathon(h);
                                            await loadFreeUsers(h.id);
                                            setView('hackathon-detail');
                                        }}
                                        style={{ ...styles.createButton, backgroundColor: '#4f46e5', marginTop: '1rem' }}
                                    >
                                        Открыть
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : view === 'hackathon-detail' && selectedHackathon ? (
                    // === СТРАНИЦА КОНКРЕТНОГО ХАКАТОНА ===
                    <div style={{ padding: '2rem' }}>
                        <button
                            onClick={() => {
                                setSelectedHackathon(null);
                                setFreeUsers([]);
                                setView('hackathons');
                            }}
                            style={{ marginBottom: '1rem', padding: '0.5rem', backgroundColor: '#6b7280', color: 'white', border: 'none', borderRadius: '4px' }}
                        >
                            ← Назад к хакатонам
                        </button>

                        <h2>{selectedHackathon.name}</h2>
                        <p>{selectedHackathon.description || 'Описание отсутствует'}</p>
                        <p><strong>Статус:</strong> {selectedHackathon.status}</p>
                        <p><strong>Макс. размер команды:</strong> {selectedHackathon.max_team_size}</p>

                        {/* Кнопка "Добавить анкету" — только если профиль не заполнен */}
                        {(!profile?.first_name || !profile?.last_name) && (
                            <button
                                onClick={() => setView('profile')}
                                style={{ ...styles.createButton, backgroundColor: '#f59e0b', marginBottom: '1.5rem' }}
                            >
                                📝 Добавить анкету (заполните профиль)
                            </button>
                        )}

                        {/* Кнопка "Создать команду" */}
                        <button
                            onClick={() => {
                                setTeamData({ ...teamData, hackathon_id: selectedHackathon.id });
                                setShowCreateTeamModal(true);
                            }}
                            style={{ ...styles.createButton, backgroundColor: '#10b981', marginBottom: '1.5rem' }}
                        >
                            Создать команду
                        </button>

                        {/* Команды */}
                        <h3>Команды</h3>
                        <div style={styles.cards}>
                            {teams
                                .filter(t => t.hackathon_id === selectedHackathon.id)
                                .map(t => (
                                    <div key={t.id} style={styles.card}>
                                        <h3>{t.name}</h3>
                                        <p><strong>Код:</strong> {t.invite_code}</p>
                                        <div>
                                            <strong>Участники:</strong>
                                            {t.team_members && t.team_members.length > 0 ? (
                                                <ul style={{ paddingLeft: '1.2rem', marginTop: '0.3rem' }}>
                                                    {t.team_members.map(member => (
                                                        <li key={member.user_id}>
                                                            {member.first_name || "-"} {member.last_name || "-"} (@{member.username})
                                                            {member.role && ` — ${member.role}`}
                                                            {member.user_id === user?.id && " (Вы)"}
                                                            {t.captain_id === member.user_id && " (капитан)"}
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <span> Нет участников</span>
                                            )}
                                        </div>
                                        {user && t.members?.some(m => m.id === user.id) ? (
                                            <em style={{ color: '#10b981' }}>Вы уже в команде</em>
                                        ) : (
                                            <div style={{ marginTop: '1rem' }}>
                                                <input
                                                    type="text"
                                                    placeholder="Код команды"
                                                    defaultValue={t.invite_code}
                                                    id={`join-code-${t.id}`}
                                                    style={{ padding: '0.4rem', marginRight: '0.5rem', width: '120px' }}
                                                />
                                                <select
                                                    id={`join-role-${t.id}`}
                                                    defaultValue=""
                                                    style={{ padding: '0.4rem', marginRight: '0.5rem', width: '120px' }}
                                                >
                                                    <option value="">— Роль —</option>
                                                    <option value="frontend">Фронтенд</option>
                                                    <option value="backend">Бэкенд</option>
                                                    <option value="design">Дизайн</option>
                                                    <option value="manager">Менеджмент</option>
                                                </select>
                                                <button
                                                    onClick={async () => {
                                                        const code = document.getElementById(`join-code-${t.id}`).value;
                                                        const role = document.getElementById(`join-role-${t.id}`).value;
                                                        if (!code || !role) {
                                                            alert('Заполните код и выберите роль');
                                                            return;
                                                        }
                                                        try {
                                                            await api.post(`/api/teams/join/${code}`, { role });
                                                            alert('Вы вступили в команду!');
                                                            loadData();
                                                        } catch (error) {
                                                            console.error('Ошибка:', error);
                                                            alert('Не удалось вступить в команду');
                                                        }
                                                    }}
                                                    style={{ padding: '0.4rem', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px' }}
                                                >
                                                    Вступить
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                        </div>

                        {/* Список свободных участников — ТОЛЬКО здесь */}
                        <div style={{ marginTop: '2rem' }}>
                            <h3>Свободные участники</h3>
                            <div style={{ marginBottom: '1rem' }}>
                                <label>Фильтр по технологиям</label>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                                    {[
                                        'React', 'Node.js', 'Python', 'TypeScript', 'PostgreSQL', 'MongoDB',
                                        'Docker', 'AWS', 'Figma', 'UI/UX', 'Machine Learning', 'Blockchain',
                                        'Java', 'Go', 'Rust', 'Kubernetes'
                                    ].map(skill => (
                                        <label key={skill} style={{ display: 'flex', alignItems: 'center' }}>
                                            <input
                                                type="checkbox"
                                                checked={selectedSkills.includes(skill)}
                                                onChange={(e) => {
                                                    const newSkills = e.target.checked
                                                        ? [...selectedSkills, skill]
                                                        : selectedSkills.filter(s => s !== skill);
                                                    setSelectedSkills(newSkills);
                                                }}
                                                style={{ marginRight: '0.5rem' }}
                                            />
                                            {skill}
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div style={styles.cards}>
                                {freeUsers
                                    .filter(user => {
                                        if (selectedSkills.length === 0) return true;
                                        return selectedSkills.some(skill => user.skills?.includes?.(skill));
                                    })
                                    .map(freeUser => {
                                        // Я (user.id) — капитан команды в этом хакатоне?
                                        const myTeam = teams.find(
                                            t => t.hackathon_id === selectedHackathon?.id && t.captain_id === user?.id
                                        );

                                        return (
                                            <div key={freeUser.id} style={styles.card}>
                                                <h3>{freeUser.first_name || "-"} {freeUser.last_name || "-"}</h3>
                                                <p>@{freeUser.username}</p>
                                                <p><strong>Роль:</strong> {freeUser.role || "Не указана"}</p>
                                                <p><strong>Навыки:</strong> {freeUser.skills?.join(', ') || "Нет"}</p>

                                                {myTeam ? (
                                                    <button
                                                        onClick={async () => {
                                                            try {
                                                                await api.post(`/api/teams/${myTeam.id}/invite`, {
                                                                    user_id: freeUser.id,
                                                                    role: freeUser.role || 'member'
                                                                });
                                                                alert(`Приглашение отправлено! Код команды: ${myTeam.invite_code}`);
                                                                loadNotifications();
                                                            } catch (error) {
                                                                console.error('Ошибка приглашения:', error);
                                                                alert('Не удалось пригласить участника');
                                                            }
                                                        }}
                                                        style={{
                                                            marginTop: '0.5rem',
                                                            padding: '0.4rem',
                                                            backgroundColor: '#3b82f6',
                                                            color: 'white',
                                                            border: 'none',
                                                            borderRadius: '4px'
                                                        }}
                                                    >
                                                        Пригласить (код: {myTeam.invite_code})
                                                    </button>
                                                ) : null}
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    </div>
                ) : (
                    // === ГЛАВНАЯ СТРАНИЦА (main) ===
                    <div style={styles.main}>
                        {user?.is_admin && (
                            <button
                                onClick={() => setShowCreateHackathonModal(true)}
                                style={{ ...styles.createButton, backgroundColor: '#f59e0b', marginBottom: '1rem' }}
                            >
                                Создать хакатон (админ)
                            </button>
                        )}
                        <button
                            onClick={() => setView('hackathons')}
                            style={{ ...styles.createButton, backgroundColor: '#4f46e5', marginBottom: '2rem' }}
                        >
                            📋 Посмотреть хакатоны
                        </button>
                        {/* Уведомления остаются */}
                        {notifications?.length > 0 && (
                            <div style={{ marginTop: '2rem' }}>
                                <h3>Уведомления</h3>
                                {notifications.map(n => (
                                    <div key={n.id} style={{ padding: '0.5rem', borderBottom: '1px solid #eee' }}>
                                        {n.message}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}


                {showCreateHackathonModal && (
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        zIndex: 1000
                    }}>
                        <div style={{
                            backgroundColor: 'white',
                            padding: '2rem',
                            borderRadius: '8px',
                            width: '400px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                        }}>
                            <h3>Создать хакатон</h3>

                            <div style={{ marginBottom: '1rem' }}>
                                <label>Название *</label>
                                <input
                                    type="text"
                                    value={hackathonData.name}
                                    onChange={(e) => setHackathonData({ ...hackathonData, name: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
                                    required
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label>Описание</label>
                                <textarea
                                    value={hackathonData.description}
                                    onChange={(e) => setHackathonData({ ...hackathonData, description: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem', minHeight: '80px' }}
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label>Дата начала *</label>
                                <input
                                    type="date"
                                    value={hackathonData.start_date}
                                    onChange={(e) => setHackathonData({ ...hackathonData, start_date: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
                                    required
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label>Дата окончания *</label>
                                <input
                                    type="date"
                                    value={hackathonData.end_date}
                                    onChange={(e) => setHackathonData({ ...hackathonData, end_date: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
                                    required
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label>Макс. команд *</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={hackathonData.max_team_size}
                                    onChange={(e) => setHackathonData({ ...hackathonData, max_team_size: parseInt(e.target.value) })}
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
                                    required
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button
                                    onClick={() => setShowCreateHackathonModal(false)}
                                    style={{ flex: 1, padding: '0.5rem', backgroundColor: '#6b7280', color: 'white', border: 'none', borderRadius: '4px' }}
                                >
                                    Отмена
                                </button>
                                <button
                                    onClick={async () => {
                                        try {
                                            const response = await api.post('/api/admin/hackathons/', {
                                                ...hackathonData,
                                                start_date: `${hackathonData.start_date}T00:00:00Z`,
                                                end_date: `${hackathonData.end_date}T00:00:00Z`
                                            });
                                            alert('Хакатон создан!');
                                            setShowCreateHackathonModal(false);
                                            loadData();
                                        } catch (error) {
                                            console.error('Ошибка:', error);
                                            alert('Не удалось создать хакатон');
                                        }
                                    }}
                                    style={{ flex: 1, padding: '0.5rem', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '4px' }}
                                >
                                    Создать
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {showCreateTeamModal && (
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        zIndex: 1000
                    }}>
                        <div style={{
                            backgroundColor: 'white',
                            padding: '2rem',
                            borderRadius: '8px',
                            width: '400px'
                        }}>
                            <h3>Создать команду</h3>

                            <div style={{ marginBottom: '1rem' }}>
                                <label>Название команды *</label>
                                <input
                                    type="text"
                                    value={teamData.name}
                                    onChange={(e) => setTeamData({ ...teamData, name: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
                                />
                            </div>
                            {/* Выбор роли */}
                            <div style={{ marginBottom: '1rem' }}>
                                <label>Ваша роль в команде *</label>
                                <select
                                    value={teamData.role || ''}
                                    onChange={(e) => setTeamData({ ...teamData, role: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
                                    required
                                >
                                    <option value="">Выберите роль</option>
                                    <option value="frontend">Фронтенд</option>
                                    <option value="backend">Бэкенд</option>
                                    <option value="design">Дизайн</option>
                                    <option value="manager">Менеджмент</option>
                                </select>
                            </div>

                            {/* Капитан — берём из user */}
                            <div style={{ marginBottom: '1rem' }}>
                                <label>Капитан</label>
                                <input
                                    type="text"
                                    value={user?.full_name || 'Вы'}
                                    disabled
                                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem', backgroundColor: '#f3f4f6' }} d
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button
                                    onClick={() => setShowCreateTeamModal(false)}
                                    style={{ flex: 1, padding: '0.5rem', backgroundColor: '#6b7280', color: 'white', border: 'none', borderRadius: '4px' }}
                                >
                                    Отмена
                                </button>
                                <button
                                    onClick={async () => {
                                        try {
                                            await api.post('/api/teams/', teamData);
                                            alert('Команда создана!');
                                            setShowCreateTeamModal(false);
                                            loadData();
                                        } catch (error) {
                                            alert('Ошибка создания команды');
                                        }
                                    }}
                                    style={{ flex: 1, padding: '0.5rem', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '4px' }}
                                >
                                    Создать
                                </button>
                            </div>
                        </div>
                    </div>
                )}

            </main>

            <footer style={styles.footer}>
                <p>© 2025 ITAM Хакатон Платформа | API: {API_URL}</p>
            </footer>
        </div>
    );
}

const styles = {
    container: {
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    loading: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '1.2rem',
    },
    header: {
        backgroundColor: '#4f46e5',
        color: 'white',
        padding: '1rem 2rem',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    },
    statusBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: '0.5rem',
        fontSize: '0.9rem',
    },
    userInfo: {
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
    },
    adminBadge: {
        backgroundColor: '#10b981',
        color: 'white',
        padding: '0.2rem 0.5rem',
        borderRadius: '4px',
        fontSize: '0.8rem',
    },
    logoutButton: {
        background: 'none',
        border: '1px solid white',
        color: 'white',
        padding: '0.3rem 0.8rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    main: {
        flex: 1,
        padding: '2rem',
        backgroundColor: '#f9fafb',
    },
    error: {
        backgroundColor: '#fee2e2',
        border: '1px solid #ef4444',
        color: '#dc2626',
        padding: '1rem',
        borderRadius: '8px',
        marginBottom: '1rem',
    },
    authSection: {
        maxWidth: '400px',
        margin: '2rem auto',
        textAlign: 'center',
    },
    authButtons: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        margin: '2rem 0',
    },
    telegramButton: {
        backgroundColor: '#0088cc',
        color: 'white',
        border: 'none',
        padding: '1rem',
        borderRadius: '8px',
        fontSize: '1rem',
        cursor: 'pointer',
    },
    adminButton: {
        backgroundColor: '#4f46e5',
        color: 'white',
        border: 'none',
        padding: '1rem',
        borderRadius: '8px',
        fontSize: '1rem',
        cursor: 'pointer',
    },
    authHint: {
        color: '#6b7280',
        fontSize: '0.9rem',
        marginTop: '1rem',
    },
    actions: {
        marginBottom: '2rem',
    },
    createButton: {
        backgroundColor: '#10b981',
        color: 'white',
        border: 'none',
        padding: '0.8rem 1.5rem',
        borderRadius: '8px',
        fontSize: '1rem',
        cursor: 'pointer',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '2rem',
    },
    section: {
        backgroundColor: 'white',
        padding: '1.5rem',
        borderRadius: '12px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    },
    cards: {

        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        marginTop: '1rem',
    },
    card: {
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        padding: '1rem',
        backgroundColor: '#f9fafb',
    },
    footer: {
        backgroundColor: '#1f2937',
        color: 'white',
        padding: '1rem',
        textAlign: 'center',
        fontSize: '0.9rem',
    },
};

export default App;