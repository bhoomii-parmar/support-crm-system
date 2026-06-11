// CLIENT-SIDE LOGIC FOR SUPPORT SPHERE CRM

document.addEventListener("DOMContentLoaded", () => {
    // State Variables
    let activeStatusFilter = "";
    let searchQuery = "";
    let searchDebounceTimeout = null;
    let selectedTicketId = null;

    // Bootstrap Instances
    const createTicketModalEl = document.getElementById("createTicketModal");
    const createTicketModal = new bootstrap.Modal(createTicketModalEl);
    
    const ticketDetailsModalEl = document.getElementById("ticketDetailsModal");
    const ticketDetailsModal = new bootstrap.Modal(ticketDetailsModalEl);

    const feedbackToastEl = document.getElementById("feedbackToast");
    const feedbackToast = new bootstrap.Toast(feedbackToastEl);

    // DOM Elements - Lists & States
    const ticketsList = document.getElementById("tickets-list");
    const tableContainer = document.getElementById("tickets-table-container");
    const tableLoader = document.getElementById("table-loader");
    const emptyState = document.getElementById("empty-state");

    // DOM Elements - Stats
    const statTotal = document.getElementById("stat-total");
    const statOpen = document.getElementById("stat-open");
    const statProgress = document.getElementById("stat-progress");
    const statClosed = document.getElementById("stat-closed");

    // DOM Elements - Search & Filter
    const searchInput = document.getElementById("search-input");
    const searchClearBtn = document.getElementById("search-clear-btn");
    const filterButtons = document.querySelectorAll(".filter-pill");

    // DOM Elements - Forms
    const createTicketForm = document.getElementById("create-ticket-form");
    const addNoteForm = document.getElementById("add-note-form");
    const createSubmitBtn = document.getElementById("create-submit-btn");
    const createSpinner = document.getElementById("create-spinner");

    // DOM Elements - Detail Panel
    const detailTicketId = document.getElementById("details-ticket-id");
    const detailSubject = document.getElementById("details-subject");
    const detailCustomerName = document.getElementById("details-customer-name");
    const detailCustomerEmail = document.getElementById("details-customer-email");
    const detailCreatedAt = document.getElementById("details-created-at");
    const detailUpdatedAt = document.getElementById("details-updated-at");
    const detailDescription = document.getElementById("details-description");
    const detailStatusSelect = document.getElementById("update-status-select");
    const detailStatusBtn = document.getElementById("update-status-btn");
    const detailStatusSpinner = document.getElementById("status-spinner");
    const notesTimeline = document.getElementById("notes-timeline");
    const newNoteInput = document.getElementById("new-note-text");
    const noteSubmitBtn = document.getElementById("note-submit-btn");
    const noteSpinner = document.getElementById("note-spinner");

    // --- Initialization Fetch ---
    fetchDashboardStats();
    fetchTickets();

    // --- Event Listeners ---

    // Real-time Search Input with Debounce
    searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value.trim();
        
        // Show/hide clear button
        if (searchQuery.length > 0) {
            searchClearBtn.classList.remove("d-none");
        } else {
            searchClearBtn.classList.add("d-none");
        }

        // Debounce search requests
        clearTimeout(searchDebounceTimeout);
        searchDebounceTimeout = setTimeout(() => {
            fetchTickets();
        }, 300);
    });

    // Clear Search Input
    searchClearBtn.addEventListener("click", () => {
        searchInput.value = "";
        searchQuery = "";
        searchClearBtn.classList.add("d-none");
        fetchTickets();
    });

    // Filter Buttons Click Handler
    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            // Remove active state from all pills
            filterButtons.forEach(btn => btn.classList.remove("active"));
            // Add active class to clicked pill
            button.classList.add("active");
            
            // Set filter value and fetch
            activeStatusFilter = button.getAttribute("data-status");
            fetchTickets();
        });
    });

    // Create Ticket Form Submission
    createTicketForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        // Lock form during submission
        toggleButtonLoading(createSubmitBtn, createSpinner, true);

        const payload = {
            customer_name: document.getElementById("customer_name").value.trim(),
            customer_email: document.getElementById("customer_email").value.trim(),
            subject: document.getElementById("subject").value.trim(),
            description: document.getElementById("description").value.trim()
        };

        try {
            const response = await fetch("/api/tickets", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || "Failed to create support ticket.");
            }

            const data = await response.json();
            
            showToast(`Ticket ${data.ticket_id} created successfully!`, "success");
            
            // Reset and close
            createTicketForm.reset();
            createTicketModal.hide();

            // Refresh UI
            fetchTickets();
            fetchDashboardStats();

        } catch (error) {
            showToast(error.message, "danger");
        } finally {
            toggleButtonLoading(createSubmitBtn, createSpinner, false);
        }
    });

    // Update Ticket Status Click Handler
    detailStatusBtn.addEventListener("click", async () => {
        if (!selectedTicketId) return;

        toggleButtonLoading(detailStatusBtn, detailStatusSpinner, true);
        const newStatus = detailStatusSelect.value;

        try {
            const response = await fetch(`/api/tickets/${selectedTicketId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: newStatus,
                    notes: null // No note added here
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || "Failed to update ticket status.");
            }

            showToast(`Ticket status updated to ${newStatus}`, "success");
            
            // Reload ticket details and stats
            fetchTicketDetails(selectedTicketId);
            fetchTickets();
            fetchDashboardStats();

        } catch (error) {
            showToast(error.message, "danger");
        } finally {
            toggleButtonLoading(detailStatusBtn, detailStatusSpinner, false);
        }
    });

    // Add Note Form Submission
    addNoteForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!selectedTicketId) return;

        toggleButtonLoading(noteSubmitBtn, noteSpinner, true);
        const noteText = newNoteInput.value.trim();
        const currentStatus = detailStatusSelect.value;

        try {
            const response = await fetch(`/api/tickets/${selectedTicketId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: currentStatus,
                    notes: noteText
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || "Failed to append note.");
            }

            showToast("New note added successfully.", "success");
            newNoteInput.value = ""; // Clear input

            // Refresh ticket details
            fetchTicketDetails(selectedTicketId);

        } catch (error) {
            showToast(error.message, "danger");
        } finally {
            toggleButtonLoading(noteSubmitBtn, noteSpinner, false);
        }
    });

    // --- Core API Fetch Functions ---

    // Fetch Dashboard Stats
    async function fetchDashboardStats() {
        try {
            const response = await fetch("/api/stats");
            if (response.ok) {
                const data = await response.json();
                statTotal.textContent = data.total;
                statOpen.textContent = data.open;
                statProgress.textContent = data.progress;
                statClosed.textContent = data.closed;
            }
        } catch (error) {
            console.error("Error fetching stats:", error);
        }
    }

    // Fetch Tickets Listing
    async function fetchTickets() {
        // Toggle loading indicator
        tableContainer.classList.add("d-none");
        emptyState.classList.add("d-none");
        tableLoader.classList.remove("d-none");
        tableLoader.classList.add("d-flex");

        // Construct URL query params
        let url = "/api/tickets";
        const params = [];
        if (activeStatusFilter) params.push(`status=${encodeURIComponent(activeStatusFilter)}`);
        if (searchQuery) params.push(`search=${encodeURIComponent(searchQuery)}`);
        if (params.length > 0) url += `?${params.join("&")}`;

        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error("Could not retrieve tickets list.");
            const tickets = await response.json();

            renderTicketsList(tickets);

        } catch (error) {
            showToast(error.message, "danger");
            ticketsList.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4"><i class="fa-solid fa-triangle-exclamation me-2"></i>Error loading ticket data.</td></tr>`;
            tableContainer.classList.remove("d-none");
        } finally {
            tableLoader.classList.add("d-none");
            tableLoader.classList.remove("d-flex");
        }
    }

    // Fetch Single Ticket Details
    async function fetchTicketDetails(ticketId) {
        selectedTicketId = ticketId;
        
        try {
            const response = await fetch(`/api/tickets/${ticketId}`);
            if (!response.ok) throw new Error("Could not retrieve ticket details.");
            const data = await response.json();

            // Populate Modal Fields
            detailTicketId.textContent = data.ticket_id;
            detailSubject.textContent = data.subject;
            detailCustomerName.textContent = data.customer_name;
            detailCustomerEmail.textContent = data.customer_email;
            detailCreatedAt.textContent = formatDateTime(data.created_at);
            detailUpdatedAt.textContent = formatDateTime(data.updated_at);
            detailDescription.textContent = data.description;
            detailStatusSelect.value = data.status;

            // Render Notes Timeline
            renderNotes(data.notes);

            // Display details modal if not already open
            if (!ticketDetailsModalEl.classList.contains("show")) {
                ticketDetailsModal.show();
            }

        } catch (error) {
            showToast(error.message, "danger");
        }
    }

    // --- UI Render Helpers ---

    // Render Ticket Rows inside Table
    function renderTicketsList(tickets) {
        ticketsList.innerHTML = "";
        
        if (tickets.length === 0) {
            tableContainer.classList.add("d-none");
            emptyState.classList.remove("d-none");
            return;
        }

        tableContainer.classList.remove("d-none");
        emptyState.classList.add("d-none");

        tickets.forEach(ticket => {
            const tr = document.createElement("tr");
            tr.className = "transition";
            
            // Allow row click to open details
            tr.addEventListener("click", () => {
                fetchTicketDetails(ticket.ticket_id);
            });

            tr.innerHTML = `
                <td class="py-3 px-4 table-ticket-id font-outfit">${ticket.ticket_id}</td>
                <td class="py-3 px-4 text-white fw-medium truncate">${escapeHTML(ticket.customer_name)}</td>
                <td class="py-3 px-4 text-light text-opacity-90 truncate">${escapeHTML(ticket.subject)}</td>
                <td class="py-3 px-4">
                    <span class="badge-status ${getStatusClass(ticket.status)}">
                        ${getStatusIcon(ticket.status)} ${ticket.status}
                    </span>
                </td>
                <td class="py-3 px-4 text-light text-opacity-50 small">${formatDateTime(ticket.created_at)}</td>
                <td class="py-3 px-4 text-end" onclick="event.stopPropagation();">
                    <button class="btn btn-outline-primary btn-sm py-1.5 px-3 rounded-3 font-outfit transition shadow-sm" onclick="viewTicketDirectly('${ticket.ticket_id}')">
                        <i class="fa-solid fa-eye me-1"></i> View
                    </button>
                </td>
            `;
            ticketsList.appendChild(tr);
        });
    }

    // Render Timeline Notes
    function renderNotes(notes) {
        notesTimeline.innerHTML = "";

        if (!notes || notes.length === 0) {
            notesTimeline.innerHTML = `
                <div class="text-center py-4 text-light text-opacity-45 small">
                    <i class="fa-regular fa-comment-dots fa-lg mb-2 block"></i>
                    No notes recorded yet.
                </div>
            `;
            return;
        }

        // Display notes chronologically
        notes.forEach(note => {
            const item = document.createElement("div");
            item.className = "timeline-item transition";
            item.innerHTML = `
                <div class="timeline-marker"></div>
                <div class="timeline-content p-3 mb-2.5">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                        <span class="small fw-semibold text-primary">Support Agent</span>
                        <span class="small text-light text-opacity-50" style="font-size: 0.75rem;">${formatDateTime(note.created_at)}</span>
                    </div>
                    <p class="mb-0 text-light text-opacity-90 small" style="white-space: pre-wrap; line-height: 1.5;">${escapeHTML(note.note_text)}</p>
                </div>
            `;
            notesTimeline.appendChild(item);
        });
    }

    // Expose detail viewer globally for inline table click
    window.viewTicketDirectly = (ticketId) => {
        fetchTicketDetails(ticketId);
    };

    // --- Helpers Utilities ---

    // Enable/Disable Submit Spinner states
    function toggleButtonLoading(btnEl, spinnerEl, isLoading) {
        if (isLoading) {
            btnEl.setAttribute("disabled", "true");
            spinnerEl.classList.remove("d-none");
        } else {
            btnEl.removeAttribute("disabled");
            spinnerEl.classList.add("d-none");
        }
    }

    // Get color theme tag class based on status
    function getStatusClass(status) {
        switch (status) {
            case "Open": return "open";
            case "In Progress": return "in-progress";
            case "Closed": return "closed";
            default: return "open";
        }
    }

    // Get corresponding status icons
    function getStatusIcon(status) {
        switch (status) {
            case "Open": return '<i class="fa-solid fa-folder-open"></i>';
            case "In Progress": return '<i class="fa-solid fa-arrows-spin"></i>';
            case "Closed": return '<i class="fa-solid fa-circle-check"></i>';
            default: return '<i class="fa-solid fa-folder-open"></i>';
        }
    }

    // Safe HTML Escaper to prevent XSS injection
    function escapeHTML(str) {
        if (!str) return "";
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Date formatting (Local timezone)
    function formatDateTime(isoString) {
        if (!isoString) return "";
        
        // Append Z if it's missing to parse it as UTC, then format to local timezone
        const utcDateStr = isoString.endsWith("Z") ? isoString : `${isoString}Z`;
        const date = new Date(utcDateStr);
        
        if (isNaN(date.getTime())) return isoString;

        return date.toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Show Feedback Toast notification
    function showToast(message, type = "info") {
        const toastIcon = document.getElementById("toast-icon");
        const toastMsg = document.getElementById("toast-message");
        
        // Reset classes
        feedbackToastEl.className = "toast align-items-center text-white border-0 rounded-3 shadow-lg";
        toastIcon.className = "fa-solid";

        // Style mapping
        if (type === "success") {
            feedbackToastEl.classList.add("bg-success");
            toastIcon.classList.add("fa-circle-check");
        } else if (type === "danger") {
            feedbackToastEl.classList.add("bg-danger");
            toastIcon.classList.add("fa-triangle-exclamation");
        } else {
            feedbackToastEl.classList.add("bg-info");
            toastIcon.classList.add("fa-circle-info");
        }

        toastMsg.textContent = message;
        feedbackToast.show();
    }
});
