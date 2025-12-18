from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..dependencies import get_current_user
from .. import crud, schemas, models
from sqlalchemy.orm import selectinload, joinedload
from typing import List 
from fastapi import Query
router = APIRouter()

@router.get("/me", response_model=schemas.UserWithSkills)
async def read_users_me(current_user: schemas.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return current_user

@router.get("/", response_model=list[schemas.User])
async def get_users(db: Session = Depends(get_db)):
    users = db.query(crud.models.User).filter(crud.models.User.is_active == True).all()
    return users
router.get("/free", response_model=List[schemas.FreeUser])
@router.get("/free", response_model=List[schemas.FreeUser])
def get_free_users(
    hackathon_id: int = Query(..., gt=0),
    db: Session = Depends(get_db)
):

    subq = db.query(models.TeamMember.user_id).join(models.Team).filter(
        models.Team.hackathon_id == hackathon_id
    ).subquery()

    users = db.query(models.User).options(
        selectinload(models.User.skills)
    ).filter(
        models.User.is_active == True,
        models.User.is_admin == False,
        ~models.User.id.in_(subq)
    ).all()

    result = []
    for u in users:


        result.append(
            schemas.FreeUser(
                id=u.id,
                username=u.username,
                first_name=u.first_name,
                last_name=u.last_name,
                role=u.role,
                skills=[skill.name for skill in u.skills]
            )
        )
    return result
@router.get("/{user_id}", response_model=schemas.User)
async def read_user(user_id: int, db: Session = Depends(get_db)):
    user = crud.get_user(db, user_id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return user

@router.get("/me/profile", response_model=schemas.UserProfile)
def get_my_profile(current_user: schemas.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db_user = db.query(models.User).options(joinedload(models.User.skills)).filter(models.User.id == current_user.id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    skills = [skill.name for skill in db_user.skills]
    return {
        "id": db_user.id,
        "telegram_id": db_user.telegram_id,
        "username": db_user.username,
        "first_name": db_user.first_name,
        "last_name": db_user.last_name,
        "bio": db_user.bio,
        "role": db_user.role,
        "skills": skills,
        "is_active": db_user.is_active,
        "is_admin": db_user.is_admin,
        "created_at": db_user.created_at,
        "avatar_url": db_user.avatar_url,
        "experience": db_user.experience
    }



@router.put("/me/profile", response_model=schemas.UserProfile)
def update_my_profile(
    profile_update: schemas.UserUpdateProfile,
    current_user: schemas.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    crud.update_user(db, current_user.id, profile_update)
    
    
    if profile_update.skills is not None:
        crud.update_user_skills(db, current_user.id, profile_update.skills)
    
    # Возвращаем профиль
    db_user = crud.get_user(db, current_user.id)
    skills = [skill.name for skill in db_user.skills]
    return {
        "id": db_user.id,
        "telegram_id": db_user.telegram_id,
        "username": db_user.username,
        "first_name": db_user.first_name,
        "last_name": db_user.last_name,
        "bio": db_user.bio,
        "role": db_user.role,
        "experience": db_user.experience,
        "avatar_url": db_user.avatar_url,
        "skills": skills,
        "is_active": db_user.is_active,
        "is_admin": db_user.is_admin,
        "created_at": db_user.created_at,
    }



