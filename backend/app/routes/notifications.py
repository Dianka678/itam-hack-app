from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..dependencies import get_current_user
from .. import crud, schemas

router = APIRouter()

@router.get("/", response_model=List[schemas.Notification])
async def get_notifications(
    current_user: schemas.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return crud.get_user_notifications(db, current_user.id)