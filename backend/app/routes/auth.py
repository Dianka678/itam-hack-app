from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta

from ..database import get_db
from .. import crud, schemas
from ..auth import create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES

router = APIRouter()

@router.post("/telegram", response_model=schemas.Token)
async def login_telegram(telegram_data: schemas.TelegramAuth, db: Session = Depends(get_db)):
    user = crud.get_user_by_telegram_id(db, telegram_id=telegram_data.telegram_id)
    if not user:
        # Парсим full_name на имя и фамилию
        name_parts = telegram_data.full_name.split()
        first_name = name_parts[0] if name_parts else ""
        last_name = " ".join(name_parts[1:]) if len(name_parts) > 1 else ""
        
        user = crud.create_user(db, schemas.UserCreate(
            telegram_id=telegram_data.telegram_id,
            username=telegram_data.username,
            first_name=first_name,
            last_name=last_name,
            bio="",
            role="",
            experience="",
            avatar_url=f"https://ui-avatars.com/api/?name={telegram_data.full_name.replace(' ', '+')}&background=random"
        ))
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user.telegram_id)}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer", "user": user}

@router.post("/login")
async def admin_login(form_data: schemas.AdminLogin, db: Session = Depends(get_db)):
    if form_data.email == "admin@itam.ru" and form_data.password == "admin123":
        admin_user = crud.get_user_by_telegram_id(db, telegram_id=999999999)
        if not admin_user:
            admin_user = crud.create_user(db, schemas.UserCreate(
                telegram_id=999999999,
                username="admin",
                first_name="Администратор",
                last_name="",
                bio="",
                role="",
                experience="",
                avatar_url="https://ui-avatars.com/api/?name=Администратор&background=random"
            ))
        
        admin_user.is_admin = True
        db.commit()
        
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": str(admin_user.telegram_id)}, expires_delta=access_token_expires
        )
        
        return {"access_token": access_token, "token_type": "bearer", "user": admin_user}
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Неверный email или пароль"
    )