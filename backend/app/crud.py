from sqlalchemy.orm import Session
from sqlalchemy import and_
import secrets
import string
from typing import List, Optional

from . import models, schemas
from sqlalchemy.orm import selectinload
# User CRUD
def get_user(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()

def get_user_by_telegram_id(db: Session, telegram_id: int):
    return db.query(models.User).filter(models.User.telegram_id == telegram_id).first()

def create_user(db: Session, user: schemas.UserCreate):
    # Генерируем имя для аватара
    name_for_avatar = (user.first_name or "") + " " + (user.last_name or "")
    name_for_avatar = name_for_avatar.strip() or user.username

    db_user = models.User(
        telegram_id=user.telegram_id,
        username=user.username,
        first_name=user.first_name or "",
        last_name=user.last_name or "",
        bio=user.bio or "",
        role=user.role or "",
        experience=user.experience or "",
        avatar_url=user.avatar_url or f"https://ui-avatars.com/api/?name={name_for_avatar.replace(' ', '+')}&background=random"
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user(db: Session, user_id: int, user_update: schemas.UserUpdateProfile):
    db_user = get_user(db, user_id)
    if db_user:
        for key, value in user_update.dict(exclude_unset=True).items():
            if key != "skills":
                setattr(db_user, key, value)
        db.commit()
        db.refresh(db_user)
    return db_user

# Hackathon CRUD
def get_hackathon(db: Session, hackathon_id: int):
    return db.query(models.Hackathon).filter(models.Hackathon.id == hackathon_id).first()

def get_hackathons(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Hackathon).filter(models.Hackathon.is_active == True).offset(skip).limit(limit).all()

def create_hackathon(db: Session, hackathon: schemas.HackathonCreate):
    db_hackathon = models.Hackathon(**hackathon.dict())
    db.add(db_hackathon)
    db.commit()
    db.refresh(db_hackathon)
    return db_hackathon

# Team CRUD
def generate_invite_code():
    characters = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(characters) for _ in range(8))

def create_team(db: Session, team: schemas.TeamCreate, captain_id: int, role: str):
    invite_code = generate_invite_code()
    while db.query(models.Team).filter(models.Team.invite_code == invite_code).first():
        invite_code = generate_invite_code()
    
    db_team = models.Team(
        name=team.name,
        hackathon_id=team.hackathon_id,
        captain_id=captain_id,
        invite_code=invite_code
    )
    db.add(db_team)
    db.commit()
    db.refresh(db_team)
    
    # Добавляем капитана как участника с ролью
    add_team_member(db, db_team.id, captain_id, role)
    return db_team

def get_team(db: Session, team_id: int):
    return db.query(models.Team).options(
        selectinload(models.Team.team_members).selectinload(models.TeamMember.user),
        selectinload(models.Team.captain)
    ).filter(models.Team.id == team_id).first()
def get_team_by_code(db: Session, invite_code: str):
    return db.query(models.Team).options(
        selectinload(models.Team.team_members).selectinload(models.TeamMember.user),
        selectinload(models.Team.captain),
        selectinload(models.Team.hackathon) 
    ).filter(models.Team.invite_code == invite_code).first()
def get_hackathon_teams(db: Session, hackathon_id: int):
        return db.query(models.Team).options(
        selectinload(models.Team.team_members).selectinload(models.TeamMember.user),
        selectinload(models.Team.captain)
    ).filter(
        models.Team.hackathon_id == hackathon_id,
        models.Team.is_active == True
    ).all()
def add_team_member(db: Session, team_id: int, user_id: int, role: str):
    # Проверяем, нет ли уже такого участника
    existing = db.query(models.TeamMember).filter_by(team_id=team_id, user_id=user_id).first()
    if existing:
        return False

    member = models.TeamMember(team_id=team_id, user_id=user_id, role=role)
    db.add(member)
    db.commit()

    # Создаём уведомление
    team = db.query(models.Team).filter(models.Team.id == team_id).first()
    notification = models.Notification(
        user_id=team.captain_id,
        type="response",
        title="Новый участник",
        message=f"{member.user.first_name or member.user.username} присоединился к вашей команде",
        data=f'{{"team_id": {team_id}}}'
    )
    db.add(notification)
    db.commit()
    return True

# Notification CRUD
def get_user_notifications(db: Session, user_id: int, unread_only: bool = False):
    query = db.query(models.Notification).filter(models.Notification.user_id == user_id)
    if unread_only:
        query = query.filter(models.Notification.is_read == False)
    return query.order_by(models.Notification.created_at.desc()).all()
def is_user_in_hackathon_team(db: Session, user_id: int, hackathon_id: int) -> bool:
    return db.query(models.Team).filter(
        models.Team.hackathon_id == hackathon_id,
        models.Team.team_members.any(user_id=user_id)
    ).first() is not None

def create_notification(db: Session, user_id: int, type: str, title: str, message: str):
    notification = models.Notification(
        user_id=user_id,
        type=type,
        title=title,
        message=message
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification
def is_captain_in_hackathon(db: Session, user_id: int, hackathon_id: int) -> bool:
    """Проверяет, является ли пользователь капитаном команды в данном хакатоне"""
    return db.query(models.Team).filter(
        models.Team.captain_id == user_id,
        models.Team.hackathon_id == hackathon_id,
        models.Team.is_active == True
    ).first() is not None
def update_user_skills(db: Session, user_id: int, skill_names: List[str]):
    # Получаем или создаём навыки
    skills = []
    for name in skill_names:
        skill = db.query(models.Skill).filter(models.Skill.name == name).first()
        if not skill:
            skill = models.Skill(name=name)
            db.add(skill)
            db.flush()  # Получаем ID
        skills.append(skill)
    
    # Обновляем связи
    user = get_user(db, user_id)
    user.skills = skills
    db.commit()
    db.refresh(user)
    return user