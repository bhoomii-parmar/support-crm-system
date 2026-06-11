import datetime
from typing import List, Optional
from sqlalchemy import or_
from sqlalchemy.orm import Session
from . import models, schemas

def generate_ticket_id(db: Session) -> str:
    """Generates sequential ticket ID like TKT-001, TKT-002, etc."""
    latest_ticket = db.query(models.Ticket).order_by(models.Ticket.id.desc()).first()
    if latest_ticket:
        try:
            # Extract number from 'TKT-XXX'
            parts = latest_ticket.ticket_id.split("-")
            if len(parts) == 2 and parts[0] == "TKT":
                num = int(parts[1])
                return f"TKT-{num + 1:03d}"
        except (ValueError, IndexError):
            pass
    return "TKT-001"

def create_ticket(db: Session, ticket_in: schemas.TicketCreate) -> models.Ticket:
    ticket_id = generate_ticket_id(db)
    db_ticket = models.Ticket(
        ticket_id=ticket_id,
        customer_name=ticket_in.customer_name,
        customer_email=ticket_in.customer_email,
        subject=ticket_in.subject,
        description=ticket_in.description,
        status="Open"
    )
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    return db_ticket

def get_tickets(db: Session, status: Optional[str] = None, search: Optional[str] = None) -> List[models.Ticket]:
    query = db.query(models.Ticket)
    
    if status:
        query = query.filter(models.Ticket.status == status)
        
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                models.Ticket.ticket_id.ilike(search_term),
                models.Ticket.customer_name.ilike(search_term),
                models.Ticket.customer_email.ilike(search_term),
                models.Ticket.subject.ilike(search_term),
                models.Ticket.description.ilike(search_term)
            )
        )
        
    # Show newest tickets first
    return query.order_by(models.Ticket.created_at.desc()).all()

def get_ticket_by_id(db: Session, ticket_id: str) -> Optional[models.Ticket]:
    return db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()

def update_ticket(db: Session, db_ticket: models.Ticket, ticket_update: schemas.TicketUpdate) -> models.Ticket:
    # Update status
    db_ticket.status = ticket_update.status
    db_ticket.updated_at = datetime.datetime.utcnow()
    
    # Add note if provided and not empty
    if ticket_update.notes and ticket_update.notes.strip():
        db_note = models.Note(
            ticket_id=db_ticket.ticket_id,
            note_text=ticket_update.notes.strip()
        )
        db.add(db_note)
        
    db.commit()
    db.refresh(db_ticket)
    return db_ticket

def get_ticket_stats(db: Session):
    """Calculates counts of tickets for the dashboard stats"""
    total = db.query(models.Ticket).count()
    open_count = db.query(models.Ticket).filter(models.Ticket.status == "Open").count()
    progress_count = db.query(models.Ticket).filter(models.Ticket.status == "In Progress").count()
    closed_count = db.query(models.Ticket).filter(models.Ticket.status == "Closed").count()
    
    return {
        "total": total,
        "open": open_count,
        "progress": progress_count,
        "closed": closed_count
    }
