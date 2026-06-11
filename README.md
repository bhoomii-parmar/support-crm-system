# SupportSphere CRM - Customer Support CRM System

SupportSphere CRM is a premium, high-performance customer support ticketing system designed for speed, beauty, and operational efficiency. Built as a full-stack web application, it integrates a robust Python API backend with a state-of-the-art dark theme glassmorphic dashboard interface.

This project was built as part of the **Datastraw technologies hiring assignment**.

---

## 🚀 Key Features

1. **Dashboard Statistics**: Real-time counter metrics tracking *Total*, *Open*, *In Progress*, and *Closed* tickets.
2. **Sequential Ticket ID Generator**: Automated creation of sequential human-friendly ticket IDs (`TKT-001`, `TKT-002`, ...).
3. **Instant Search (As-You-Type)**: Dynamic debounced text-search matching ticket IDs, customer name, email, subject, and description.
4. **Interactive Filters**: Dynamic status filter pills allowing one-click filtering by `Open`, `In Progress`, and `Closed` states.
5. **Activity Notes & Timeline**: Support agents can record notes and view a clean chronological activity timeline on each ticket.
6. **Glassmorphic UI**: Translucent styling with soft gradients, pulsing operational states, and smooth micro-animations.

---

## 🛠️ Tech Stack

- **Backend**: Python, [FastAPI](https://fastapi.tiangolo.com/), [SQLAlchemy ORM](https://www.sqlalchemy.org/)
- **Database**: SQLite (Zero-configuration file-based database)
- **Templates**: Jinja2 (HTML pages served from FastAPI)
- **Frontend**: HTML5, [Bootstrap 5](https://getbootstrap.com/), Vanilla ES6 JavaScript (AJAX/Fetch API)
- **Testing**: [Pytest](https://docs.pytest.org/), HTTPX TestClient

---

## 📁 Folder Structure

```text
support-crm-system/
├── app/
│   ├── templates/
│   │   └── index.html       # Jinja2 Single Page Dashboard
│   ├── __init__.py
│   ├── database.py         # SQLite connection & get_db helper
│   ├── models.py           # SQLAlchemy ORM schemas (Ticket, Note)
│   ├── schemas.py          # Pydantic validation & schemas
│   ├── crud.py             # Database CRUD methods & ID sequencer
│   └── main.py             # FastAPI App router & endpoints
├── static/
│   ├── css/
│   │   └── style.css       # Custom Glassmorphism styles & variables
│   └── js/
│       └── app.js          # Client-side AJAX controller & render logic
├── tests/
│   └── test_api.py         # Pytest API endpoint suite
├── .env.example            # Environment variables configuration template
├── .gitignore              # Files to exclude from Git control
├── README.md               # Setup & System Documentation
└── requirements.txt        # Python Dependencies
```

---

## ⚙️ Quick Start Installation

Follow these steps to run the CRM system locally:

### 1. Clone & Set Up Directory
Open your terminal in the directory where the source code is saved.

### 2. Create a Virtual Environment
```bash
# Windows
python -m venv venv

# Unix/macOS
python3 -m venv venv
```

### 3. Activate the Virtual Environment
```bash
# Windows (PowerShell)
.\venv\Scripts\Activate.ps1

# Windows (Command Prompt)
.\venv\Scripts\activate.bat

# Unix/macOS
source venv/bin/activate
```

### 4. Install Dependencies
```bash
pip install -r requirements.txt
```

### 5. Run the Server
```bash
uvicorn app.main:app --reload
```

### 6. Access the Application
Open your web browser and navigate to:
👉 **[http://127.0.0.1:8000](http://127.0.0.1:8000)**

---

## 🌐 API Reference

All requests and responses use JSON.

### 1. Create a Support Ticket
* **Endpoint**: `POST /api/tickets`
* **Request Body**:
  ```json
  {
    "customer_name": "John Doe",
    "customer_email": "john.doe@example.com",
    "subject": "Payment transaction failed",
    "description": "I tried checking out but the payment system returned a 500 error."
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "ticket_id": "TKT-001",
    "created_at": "2026-06-11T22:46:42"
  }
  ```

### 2. List & Query Tickets
* **Endpoint**: `GET /api/tickets`
* **Optional Query Parameters**:
  * `status`: Filter by status (`Open`, `In Progress`, `Closed`)
  * `search`: Matches queries across name, email, subject, ID, or description
* **Response (200 OK)**:
  ```json
  [
    {
      "ticket_id": "TKT-001",
      "customer_name": "John Doe",
      "subject": "Payment transaction failed",
      "status": "Open",
      "created_at": "2026-06-11T22:46:42"
    }
  ]
  ```

### 3. View Ticket Details
* **Endpoint**: `GET /api/tickets/{ticket_id}`
* **Response (200 OK)**:
  ```json
  {
    "ticket_id": "TKT-001",
    "customer_name": "John Doe",
    "customer_email": "john.doe@example.com",
    "subject": "Payment transaction failed",
    "description": "I tried checking out but the payment system returned a 500 error.",
    "status": "Open",
    "created_at": "2026-06-11T22:46:42",
    "updated_at": "2026-06-11T22:46:42",
    "notes": [
      {
        "note_text": "Assigned to support technician.",
        "created_at": "2026-06-11T22:50:00"
      }
    ]
  }
  ```

### 4. Update Status or Append Note
* **Endpoint**: `PUT /api/tickets/{ticket_id}`
* **Request Body**:
  ```json
  {
    "status": "In Progress",
    "notes": "Spoke to the user, checking server transaction logs now."
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "updated_at": "2026-06-11T22:52:10"
  }
  ```

### 5. Fetch Dashboard Stats
* **Endpoint**: `GET /api/stats`
* **Response (200 OK)**:
  ```json
  {
    "total": 5,
    "open": 2,
    "progress": 2,
    "closed": 1
  }
  ```

---

## 🧪 Running Automated Tests

A comprehensive unit test suite is included in `tests/test_api.py`. The suite validates all core features, route structures, and search filters on an in-memory SQLite database setup.

To run the tests:
```bash
python -m pytest -v
```
