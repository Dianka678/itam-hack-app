from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..dependencies import get_current_user
from .. import crud, schemas, models
from sqlalchemy.orm import selectinload
router = APIRouter()

@router.post("/", response_model=schemas.Team)
async def create_team(
    request: schemas.TeamCreateRequest,
    current_user: schemas.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Администратор не может создавать команды")

    hackathon = crud.get_hackathon(db, request.hackathon_id)
    if not hackathon:
        raise HTTPException(status_code=404, detail="Хакатон не найден")

    if crud.is_user_in_hackathon_team(db, current_user.id, hackathon.id):
        raise HTTPException(
            status_code=400,
            detail="Вы уже в команде этого хакатона"
        )

    current_team_count = db.query(models.Team).filter(
        models.Team.hackathon_id == hackathon.id,
        models.Team.is_active == True
    ).count()

    if current_team_count >= hackathon.max_teams:
        raise HTTPException(
            status_code=400,
            detail="Достигнут лимит команд"
        )

    team_create = schemas.TeamCreate(
        name=request.name,
        hackathon_id=request.hackathon_id
    )
    return crud.create_team(db, team=team_create, captain_id=current_user.id, role=request.role)

def serialize_team(team: models.Team) -> dict:
    members = []
    for tm in team.team_members:
        if tm.user:
            members.append({
                "user_id": tm.user.id,
                "first_name": tm.user.first_name,
                "last_name": tm.user.last_name,
                "username": tm.user.username,
                "role": tm.role,
            })
    return {
        "id": team.id,
        "name": team.name,
        "description": team.description,
        "hackathon_id": team.hackathon_id,
        "max_size": team.max_size,
        "captain_id": team.captain_id,
        "invite_code": team.invite_code,
        "is_active": team.is_active,
        "created_at": team.created_at,
        "team_members": members,

    }
@router.get("/", response_model=List[schemas.TeamWithMembers])
def get_teams(db: Session = Depends(get_db)):
    teams = db.query(models.Team).options(
        selectinload(models.Team.team_members).selectinload(models.TeamMember.user),
        selectinload(models.Team.captain)
    ).filter(models.Team.is_active == True).all()
    return [serialize_team(team) for team in teams]

@router.get("/{team_id}", response_model=schemas.TeamWithMembers)
def get_team(team_id: int, db: Session = Depends(get_db)):
    team = db.query(models.Team).options(
        selectinload(models.Team.team_members).selectinload(models.TeamMember.user),
        selectinload(models.Team.captain)
    ).filter(models.Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Команда не найдена")
    return serialize_team(team) 


@router.get("/hackathon/{hackathon_id}", response_model=List[schemas.TeamWithMembers])
def get_hackathon_teams(hackathon_id: int, db: Session = Depends(get_db)):
    teams = db.query(models.Team).options(
        selectinload(models.Team.team_members).selectinload(models.TeamMember.user),
        selectinload(models.Team.captain)
    ).filter(
        models.Team.hackathon_id == hackathon_id,
        models.Team.is_active == True
    ).all()
    return [serialize_team(team) for team in teams] 

@router.post("/join/{invite_code}")
async def join_team(
    invite_code: str,
    join_data: schemas.JoinRequest,
    current_user: schemas.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Администратор не может вступать в команды")

    team = crud.get_team_by_code(db, invite_code)
    if not team:
        raise HTTPException(status_code=404, detail="Команда не найдена")

    if crud.is_user_in_hackathon_team(db, current_user.id, team.hackathon_id):
        raise HTTPException(
            status_code=400,
            detail="Вы уже в команде этого хакатона"
        )

    hackathon = crud.get_hackathon(db, team.hackathon_id)
    if len(team.team_members) >= hackathon.max_team_size:
        raise HTTPException(
            status_code=400,
            detail="Команда заполнена"
        )

    if crud.add_team_member(db, team.id, current_user.id, join_data.role):
        return {"message": "Вы присоединились к команде"}
    raise HTTPException(status_code=400, detail="Не удалось присоединиться к команде")

@router.post("/{team_id}/invite")
async def invite_user(
    team_id: int,
    invite_data: schemas.InviteRequest,
    current_user: schemas.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    team = crud.get_team(db, team_id)
    if not team:
        raise HTTPException(status_code=404, detail="Команда не найдена")
    
    if team.captain_id != current_user.id:
        raise HTTPException(status_code=403, detail="Только капитан может приглашать")

    invited_user = crud.get_user(db, invite_data.user_id)
    if not invited_user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    if crud.is_user_in_hackathon_team(db, invite_data.user_id, team.hackathon_id):
        raise HTTPException(status_code=400, detail="Пользователь уже в команде этого хакатона")

    crud.create_notification(
        db,
        user_id=invite_data.user_id,
        type="invitation",
        title="Приглашение в команду",
        message=f"Вас пригласили в команду '{team.name}'. Код: {team.invite_code}"
    )
    return {"invite_code": team.invite_code}