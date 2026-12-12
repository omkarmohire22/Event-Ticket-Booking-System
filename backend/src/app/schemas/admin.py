from pydantic import BaseModel


class AdminDashboardResponse(BaseModel):
    total_events: int
    upcoming_events: int
    total_bookings: int
    confirmed_tickets_sold: int
    available_seats: int
    cancelled_bookings: int
