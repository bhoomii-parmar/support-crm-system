import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

# Setup testing in-memory SQLite database
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override the get_db dependency in the FastAPI app
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

# Create the client
client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    # Create tables before each test
    Base.metadata.create_all(bind=engine)
    yield
    # Drop tables after each test
    Base.metadata.drop_all(bind=engine)

def test_create_ticket():
    response = client.post(
        "/api/tickets",
        json={
            "customer_name": "Alice Smith",
            "customer_email": "alice.smith@example.com",
            "subject": "Reset Password Link",
            "description": "I did not receive the reset link."
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert "ticket_id" in data
    assert data["ticket_id"] == "TKT-001"
    assert "created_at" in data

def test_list_tickets():
    # First create a ticket
    client.post(
        "/api/tickets",
        json={
            "customer_name": "Bob Jones",
            "customer_email": "bob@example.com",
            "subject": "Refund Request",
            "description": "Need refund for order 123"
        }
    )
    
    # List tickets
    response = client.get("/api/tickets")
    assert response.status_code == 200
    tickets = response.json()
    assert len(tickets) == 1
    assert tickets[0]["customer_name"] == "Bob Jones"
    assert tickets[0]["ticket_id"] == "TKT-001"
    assert tickets[0]["status"] == "Open"

def test_search_and_filter_tickets():
    # Create two tickets
    client.post(
        "/api/tickets",
        json={
            "customer_name": "Charlie Brown",
            "customer_email": "charlie@example.com",
            "subject": "App Crash on start",
            "description": "App crashes immediately after clicking icon"
        }
    )
    client.post(
        "/api/tickets",
        json={
            "customer_name": "Diana Prince",
            "customer_email": "diana@example.com",
            "subject": "Invoice Question",
            "description": "Why is there a $5 charge?"
        }
    )

    # Search for "crash"
    response = client.get("/api/tickets?search=crash")
    assert response.status_code == 200
    tickets = response.json()
    assert len(tickets) == 1
    assert tickets[0]["customer_name"] == "Charlie Brown"

    # Search for "diana"
    response = client.get("/api/tickets?search=diana")
    assert response.status_code == 200
    tickets = response.json()
    assert len(tickets) == 1
    assert tickets[0]["customer_name"] == "Diana Prince"

    # Filter by status (both should be Open)
    response = client.get("/api/tickets?status=Open")
    assert response.status_code == 200
    assert len(response.json()) == 2

    # Filter by Closed (should be empty)
    response = client.get("/api/tickets?status=Closed")
    assert response.status_code == 200
    assert len(response.json()) == 0

def test_get_ticket_details():
    client.post(
        "/api/tickets",
        json={
            "customer_name": "Bruce Wayne",
            "customer_email": "bruce@example.com",
            "subject": "Missing items",
            "description": "Where is my order?"
        }
    )
    
    # Get details of TKT-001
    response = client.get("/api/tickets/TKT-001")
    assert response.status_code == 200
    data = response.json()
    assert data["customer_name"] == "Bruce Wayne"
    assert data["status"] == "Open"
    assert len(data["notes"]) == 0

def test_update_ticket_and_add_notes():
    client.post(
        "/api/tickets",
        json={
            "customer_name": "Tony Stark",
            "customer_email": "tony@example.com",
            "subject": "Power outage",
            "description": "Suit power is depleted."
        }
    )

    # Update ticket status to "In Progress" and add a note
    response = client.put(
        "/api/tickets/TKT-001",
        json={
            "status": "In Progress",
            "notes": "Assigned technician to review the suit power core."
        }
    )
    assert response.status_code == 200
    assert response.json()["success"] is True

    # Retrieve details to check note was added and status updated
    detail_resp = client.get("/api/tickets/TKT-001")
    assert detail_resp.status_code == 200
    data = detail_resp.json()
    assert data["status"] == "In Progress"
    assert len(data["notes"]) == 1
    assert data["notes"][0]["note_text"] == "Assigned technician to review the suit power core."

def test_stats_endpoint():
    # Initially stats should be 0
    response = client.get("/api/stats")
    assert response.status_code == 200
    assert response.json() == {"total": 0, "open": 0, "progress": 0, "closed": 0}

    # Add a ticket
    client.post(
        "/api/tickets",
        json={
            "customer_name": "Peter Parker",
            "customer_email": "peter@example.com",
            "subject": "Camera issue",
            "description": "Lens is broken."
        }
    )
    
    # Check stats (total=1, open=1)
    response = client.get("/api/stats")
    assert response.json() == {"total": 1, "open": 1, "progress": 0, "closed": 0}

def test_read_root():
    response = client.get("/")
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]

