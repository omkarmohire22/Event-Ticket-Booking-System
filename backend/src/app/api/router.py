from fastapi import APIRouter

from app.api.routes.admin import router as admin_router
from app.api.routes.auth import router as auth_router
from app.api.routes.bookings import event_router as booking_events_router
from app.api.routes.bookings import router as bookings_router
from app.api.routes.events import router as events_router

api_router = APIRouter(prefix="/api")
api_router.include_router(auth_router)
api_router.include_router(admin_router)
api_router.include_router(events_router)
api_router.include_router(booking_events_router)
api_router.include_router(bookings_router)
