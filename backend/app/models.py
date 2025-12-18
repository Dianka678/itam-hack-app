from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Table
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

# Association tables
user_skills = Table(
    'user_skills',
    Base.metadata,
    Column('user_id', Integer, ForeignKey('users.id')),
    Column('skill_id', Integer, ForeignKey('skills.id'))
)

class TeamMember(Base):
    __tablename__ = "team_members"

    team_id = Column(Integer, ForeignKey("teams.id"), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    role = Column(String, nullable=False)  # ← роль участника в этой команде
    joined_at = Column(DateTime(timezone=True), server_default=func.now())


    team = relationship("Team", back_populates="team_members")
    user = relationship("User", back_populates="team_members")

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    telegram_id = Column(Integer, unique=True, index=True, nullable=False)
    username = Column(String, nullable=False)
    first_name = Column(String)
    last_name = Column(String)
    bio = Column(Text)
    role = Column(String)
    experience = Column(String) 
    avatar_url = Column(String)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    skills = relationship("Skill", secondary=user_skills, back_populates="users")
    team_members = relationship("TeamMember", back_populates="user")
    @property
    def full_name(self):
        return f"{self.first_name or ''} {self.last_name or ''}".strip()

class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    
    users = relationship("User", secondary=user_skills, back_populates="skills")

class Hackathon(Base):
    __tablename__ = "hackathons"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    start_date = Column(DateTime(timezone=True))
    end_date = Column(DateTime(timezone=True))
    registration_deadline = Column(DateTime(timezone=True))
    status = Column(String, default="upcoming")
    max_team_size = Column(Integer, default=5)
    max_teams = Column(Integer, default=10)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    teams = relationship("Team", back_populates="hackathon")
class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    hackathon_id = Column(Integer, ForeignKey("hackathons.id"))
    captain_id = Column(Integer, ForeignKey("users.id"))
    invite_code = Column(String, unique=True, index=True)
    max_size = Column(Integer, default=5)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    hackathon = relationship("Hackathon", back_populates="teams")
    team_members = relationship("TeamMember", back_populates="team")
    captain = relationship("User", foreign_keys=[captain_id])

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    type = Column(String)
    title = Column(String)
    message = Column(Text)
    data = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User")