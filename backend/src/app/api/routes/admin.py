from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.db.models import User
from app.middlewares.auth import require_admin
from app.schemas.admin import AdminDashboardResponse
from app.schemas.event import EventListResponse, EventResponse
from app.services.event_service import get_admin_dashboard, get_admin_event_list

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/events", response_model=EventListResponse)
def admin_events(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=100),
    search: str | None = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> EventListResponse:
    total, events = get_admin_event_list(
        db,
        page=page,
        page_size=page_size,
        search=search,
    )
    return EventListResponse(
        total=total,
        events=[EventResponse.model_validate(event) for event in events],
    )


@router.get("/dashboard", response_model=AdminDashboardResponse)
def admin_dashboard(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> AdminDashboardResponse:
    return AdminDashboardResponse(**get_admin_dashboard(db))
