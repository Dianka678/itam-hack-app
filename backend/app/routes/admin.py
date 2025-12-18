from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import crud, schemas
from ..database import get_db
from ..dependencies import get_current_admin_user  # ← используется для защиты

router = APIRouter()

@router.get("/stats")
async def get_stats(
    current_user = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    users_count = db.query(crud.models.User).count()
    teams_count = db.query(crud.models.Team).count()
    hackathons_count = db.query(crud.models.Hackathon).count()
    
    return {
        "users": users_count,
        "teams": teams_count,
        "hackathons": hackathons_count
    }

@router.post("/hackathons/", response_model=schemas.Hackathon)
def create_hackathon(
    hackathon: schemas.HackathonCreate,
    current_user = Depends(get_current_admin_user),  # ← только админ создаёт
    db: Session = Depends(get_db)
):
    return crud.create_hackathon(db, hackathon)

@router.delete("/hackathons/{hackathon_id}")
def delete_hackathon(
    hackathon_id: int,
    current_user = Depends(get_current_admin_user),  # ← только админ удаляет
    db: Session = Depends(get_db)
):
    hackathon = crud.get_hackathon(db, hackathon_id)
    if not hackathon:
        raise HTTPException(status_code=404, detail="Хакатон не найден")

    db.query(crud.models.Team).filter(crud.models.Team.hackathon_id == hackathon_id).delete()
    db.delete(hackathon)
    db.commit()
    return {"msg": "Хакатон удалён"}