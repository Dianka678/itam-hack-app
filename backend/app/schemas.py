from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# User schemas
class User(BaseModel):
    id: int
    telegram_id: int
    username: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    bio: Optional[str] = None
    role: Optional[str] = None
    experience: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    is_admin: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class UserCreate(BaseModel):
    telegram_id: int
    username: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    bio: Optional[str] = None
    role: Optional[str] = None
    experience: Optional[str] = None
    avatar_url: Optional[str] = None


class UserWithSkills(User):
    skills: List[str] = []
class UserUpdateProfile(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    bio: Optional[str] = None
    role: Optional[str] = None  # frontend, backend, design, manager
    skills: List[str] = []      # Список навыков

class UserProfile(User):
    id: int
    telegram_id: int
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    bio: Optional[str] = None
    role: Optional[str] = None
    experience: Optional[str] = None
    skills: List[str] = []
    is_active: bool
    is_admin: bool
    created_at: datetime
    
    class Config:
        from_attributes = True
class UserUpdateProfile(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    bio: Optional[str] = None
    role: Optional[str] = None  # frontend, backend, design, manager
    skills: List[str] = []      # Список навыков

class FreeUser(BaseModel):
    id: int
    username: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[str] = None
    skills: List[str] = []
    
    class Config:
        from_attributes = True

# Hackathon schemas
class HackathonBase(BaseModel):
    name: str
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: str = "upcoming"
    max_team_size: int = 5
    max_teams: int = 10

class HackathonCreate(HackathonBase):
    pass

class Hackathon(HackathonBase):
    id: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Team schemas
class TeamBase(BaseModel):
    name: str
    description: Optional[str] = None
    hackathon_id: int
    max_size: int = 5

class JoinRequest(BaseModel):

    role: str
class TeamCreate(TeamBase):
    pass

class Team(TeamBase):
    id: int
    captain_id: int
    invite_code: str
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True
class TeamMemberWithUser(BaseModel):
    user_id: int
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    username: str
    role: str  # роль в команде

    class Config:
        from_attributes = True

class TeamMemberResponse(BaseModel):
    user_id: int
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    username: str
    role: Optional[str] = None

    class Config:
        from_attributes = True
class TeamWithMembers(Team):
    team_members: List[TeamMemberResponse] = []
class TeamCreateRequest(BaseModel):
    name: str
    hackathon_id: int
    role: str  # ← роль капитана
# Auth schemas
class TelegramAuth(BaseModel):
    telegram_id: int
    username: str
    full_name: str
    auth_date: int
    hash: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# Admin schemas
class AdminLogin(BaseModel):
    email: str
    password: str

# Notification schemas
class NotificationBase(BaseModel):
    type: str
    title: str
    message: str
    data: Optional[str] = None

class Notification(NotificationBase):
    id: int
    user_id: int
    is_read: bool
    created_at: datetime
    
    class Config:
        from_attributes = True
class InviteRequest(BaseModel):
    user_id: int
    role: str