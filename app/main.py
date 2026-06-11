import os
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, Query, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from . import models, schemas, crud
from .database import engine, get_db

# Create database tables automatically
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Customer Support CRM System",
    description="A modern, high-performance Support CRM built with FastAPI, SQLite, and Bootstrap 5.",
    version="1.0.0"
)

# Allow CORS for development and external testing if deployed
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Get directories
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(os.path.dirname(BASE_DIR), "static")
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")

# Ensure static and templates directories exist
os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(TEMPLATES_DIR, exist_ok=True)

# Mount static files
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# Configure Jinja2 templates
templates = Jinja2Templates(directory=TEMPLATES_DIR)

# HTML Page route
@app.get("/", response_class=HTMLResponse)
def read_root(request: Request):
    return templates.TemplateResponse(request, "index.html")

# API Routes

@app.post("/api/tickets", response_model=schemas.TicketCreateResponse, status_code=201)
def create_new_ticket(ticket: schemas.TicketCreate, db: Session = Depends(get_db)):
    db_ticket = crud.create_ticket(db, ticket)
    return db_ticket

@app.get("/api/tickets", response_model=List[schemas.TicketListItem])
def list_tickets(
    status: Optional[str] = Query(None, description="Filter by status (Open, In Progress, Closed)"),
    search: Optional[str] = Query(None, description="Search term matching name, email, subject, ID, description"),
    db: Session = Depends(get_db)
):
    if status and status not in ["Open", "In Progress", "Closed"]:
        raise HTTPException(status_code=400, detail="Invalid status value. Must be 'Open', 'In Progress', or 'Closed'.")
    return crud.get_tickets(db, status=status, search=search)

@app.get("/api/tickets/{ticket_id}", response_model=schemas.TicketDetailResponse)
def get_ticket_details(ticket_id: str, db: Session = Depends(get_db)):
    ticket = crud.get_ticket_by_id(db, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail=f"Ticket with ID {ticket_id} not found.")
    return ticket

@app.put("/api/tickets/{ticket_id}", response_model=schemas.TicketUpdateResponse)
def update_ticket_status(ticket_id: str, update_data: schemas.TicketUpdate, db: Session = Depends(get_db)):
    ticket = crud.get_ticket_by_id(db, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail=f"Ticket with ID {ticket_id} not found.")
    updated_ticket = crud.update_ticket(db, ticket, update_data)
    return {"success": True, "updated_at": updated_ticket.updated_at}

@app.get("/api/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    return crud.get_ticket_stats(db)
