from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..dependencies import get_current_user, get_current_admin_user
from .. import crud, schemas

router = APIRouter()

@router.get("/", response_model=List[schemas.Hackathon])
async def get_hackathons(db: Session = Depends(get_db)):
    return crud.get_hackathons(db)

@router.get("/{hackathon_id}", response_model=schemas.Hackathon)
async def get_hackathon(hackathon_id: int, db: Session = Depends(get_db)):
    hackathon = crud.get_hackathon(db, hackathon_id=hackathon_id)
    if not hackathon:
        raise HTTPException(status_code=404, detail="Хакатон не найден")
    return hackathon

@router.post("/", response_model=schemas.Hackathon)
async def create_hackathon(
    hackathon: schemas.HackathonCreate,
    current_user: schemas.User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    return crud.create_hackathon(db, hackathon)