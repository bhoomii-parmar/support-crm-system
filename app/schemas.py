from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field

class TicketCreate(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=100)
    customer_email: EmailStr
    subject: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1)

class TicketCreateResponse(BaseModel):
    ticket_id: str
    created_at: datetime

    class Config:
        from_attributes = True

class TicketListItem(BaseModel):
    ticket_id: str
    customer_name: str
    subject: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class NoteResponse(BaseModel):
    note_text: str
    created_at: datetime

    class Config:
        from_attributes = True

class TicketDetailResponse(BaseModel):
    ticket_id: str
    customer_name: str
    customer_email: EmailStr
    subject: str
    description: str
    status: str
    created_at: datetime
    updated_at: datetime
    notes: List[NoteResponse] = []

    class Config:
        from_attributes = True

class TicketUpdate(BaseModel):
    status: str = Field(..., pattern="^(Open|In Progress|Closed)$")
    notes: Optional[str] = Field(None, description="Optional text for a new note to be added")

class TicketUpdateResponse(BaseModel):
    success: bool
    updated_at: datetime
