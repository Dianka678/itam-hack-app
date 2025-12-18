from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging

from .database import engine, Base
from .routes.auth import router as auth_router
from .routes.users import router as users_router
from .routes.hackathons import router as hackathons_router
from .routes.teams import router as teams_router
from .routes.notifications import router as notifications_router
from .routes.admin import router as admin_router

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Создаем таблицы
try:
    Base.metadata.create_all(bind=engine)
    logger.info("Таблицы базы данных созданы успешно")
except Exception as e:
    logger.error(f"Ошибка при создании таблиц: {e}")

app = FastAPI(
    title="ITAM Хакатон Платформа",
    description="Платформа для поиска и формирования команд для хакатонов",
    version="1.0.0"
)

# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8000", "http://frontend:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключаем маршруты
app.include_router(auth_router, prefix="/api/auth", tags=["Аутентификация"])
app.include_router(users_router, prefix="/api/users", tags=["Пользователи"])
app.include_router(hackathons_router, prefix="/api/hackathons", tags=["Хакатоны"])
app.include_router(teams_router, prefix="/api/teams", tags=["Команды"])
app.include_router(notifications_router, prefix="/api/notifications", tags=["Уведомления"])
app.include_router(admin_router, prefix="/api/admin", tags=["Администратор"])

@app.get("/")
async def root():
    return {"message": "ITAM Хакатон Платформа API"}

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "message": "API работает"}

@app.on_event("startup")
async def startup_event():
    logger.info("Приложение запущено")
    
@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Приложение остановлено")
