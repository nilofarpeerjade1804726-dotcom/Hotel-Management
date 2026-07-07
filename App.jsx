// frontend/apiDemo/src/App.jsx

import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  // Initial Empty State Structure for Forms
  const initialFormState = {
    guest_name: '',
    email: '',
    phone: '',
    room_number: '',
    room_type: 'Standard',
    check_in_date: '',
    check_out_date: '',
    status: 'Booked'
  };

  // State Declarations
  const [bookings, setBookings] = useState([]);
  const [formData, setFormData] = useState(initialFormState);
  const [editingId, setEditingId] = useState(null);
  
  // Query Filters & Metadata States
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');
  const [apiError, setApiError] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  const API_URL = 'http://localhost:5000/rooms';

  // Toggle Dark Mode Class on body tag
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  }, [darkMode]);

  // Fetch data on parameters update
  useEffect(() => {
    fetchBookings();
  }, [page, search]);

  // Read Operation: Fetch all matching entries
  const fetchBookings = async () => {
    setLoading(true);
    setApiError('');
    try {
      const response = await fetch(`${API_URL}?page=${page}&limit=5&search=${encodeURIComponent(search)}`);
      const resData = await response.json();
      if (response.ok) {
        setBookings(resData.data);
        setTotalPages(resData.totalPages);
        setLastUpdated(new Date().toLocaleTimeString());
      } else {
        setApiError(resData.error || 'Failed to fetch bookings.');
      }
    } catch (err) {
      setApiError('Unable to connect to server backend.');
    } finally {
      setLoading(false);
    }
  };

  // Form Field Interactive Value Syncing
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Client-side Enforced Limitation Guard for Character Counter
    if (name === 'guest_name' && value.length > 40) return;
    
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Client Validation Logic before pipeline dispatching
  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    const { guest_name, email, room_number, room_type, check_in_date, check_out_date } = formData;
    if (!guest_name || !email || !room_number || !room_type || !check_in_date || !check_out_date) {
      setApiError('Please fill out all mandatory required fields.');
      return;
    }

    try {
      let response;
      if (editingId) {
        // PUT Mode Strategy Execution
        response = await fetch(`${API_URL}/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      } else {
        // POST Mode Strategy Execution
        response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      }

      const resData = await response.json();

      if (response.ok) {
        setFormData(initialFormState);
        setEditingId(null);
        fetchBookings();
      } else {
        // Intercept API errors directly and map to UI view area
        setApiError(resData.error || 'An error occurred processing the request.');
      }
    } catch (err) {
      setApiError('Network connection issue encountered.');
    }
  };

  // Triggers selection into temporary runtime context variable fields
  const handleEditSelect = (booking) => {
    setEditingId(booking.id);
    setFormData({
      guest_name: booking.guest_name,
      email: booking.email,
      phone: booking.phone || '',
      room_number: booking.room_number,
      room_type: booking.room_type,
      check_in_date: booking.check_in_date,
      check_out_date: booking.check_out_date,
      status: booking.status
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cancel currently ongoing Edit configuration
  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData(initialFormState);
    setApiError('');
  };

  // DELETE Endpoint interaction logic handler 
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this booking entry?')) return;
    setApiError('');
    try {
      const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (response.ok) {
        // Handle situational page offset downshifting
        if (bookings.length === 1 && page > 1) {
          setPage(page - 1);
        } else {
          fetchBookings();
        }
      } else {
        const resData = await response.json();
        setApiError(resData.error || 'Failed to delete booking entry.');
      }
    } catch (err) {
      setApiError('Network communication loss.');
    }
  };

  // Utility logic resolving avatar styling display text patterns
  const getInitials = (name) => {
    if (!name) return '??';
    const fragments = name.trim().split(' ');
    if (fragments.length > 1) {
      return (fragments[0][0] + fragments[1][0]).toUpperCase();
    }
    return fragments[0].substring(0, 2).toUpperCase();
  };

  return (
    <div className="app-container">
      {/* Header Panel Toolbar */}
      <header className="app-header">
        <h1>Grand Horizon Hotel Dashboard</h1>
        <button className="theme-toggle-btn" onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
      </header>

      {/* Primary Context Container Grid Structure */}
      <main className="main-content">
        
        {/* Section 1: Dynamic Form Processing */}
        <section className="form-section">
          <h2>{editingId ? '📝 Edit Booking Record' : '🏨 Register New Booking'}</h2>
          
          {apiError && <div className="error-banner">{apiError}</div>}

          <form onSubmit={handleSubmit} className="booking-form">
            <div className="form-group">
              <label>Guest Name *</label>
              <input
                type="text"
                name="guest_name"
                value={formData.guest_name}
                onChange={handleInputChange}
                placeholder="John Doe"
                required
              />
              <span className="character-counter">
                {formData.guest_name.length} / 40 chars maximum
              </span>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Email Address *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="john@example.com"
                  required
                />
              </div>
              <div className="form-group">
                <label>Phone Number (Optional)</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+1 (555) 019-2834"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Room Number *</label>
                <input
                  type="text"
                  name="room_number"
                  value={formData.room_number}
                  onChange={handleInputChange}
                  placeholder="304"
                  required
                />
              </div>
              <div className="form-group">
                <label>Room Type *</label>
                <select name="room_type" value={formData.room_type} onChange={handleInputChange}>
                  <option value="Standard">Standard</option>
                  <option value="Deluxe">Deluxe</option>
                  <option value="Suite">Suite</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Check-in Date *</label>
                <input
                  type="date"
                  name="check_in_date"
                  value={formData.check_in_date}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label>Check-out Date *</label>
                <input
                  type="date"
                  name="check_out_date"
                  value={formData.check_out_date}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Booking Status</label>
              <select name="status" value={formData.status} onChange={handleInputChange}>
                <option value="Booked">Booked</option>
                <option value="Checked In">Checked In</option>
                <option value="Checked Out">Checked Out</option>
              </select>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-submit">
                {editingId ? 'Apply Update' : 'Save Booking'}
              </button>
              {editingId && (
                <button type="button" className="btn btn-cancel" onClick={handleCancelEdit}>
                  Cancel Editing
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Section 2: Real-time Content Listing Operations */}
        <section className="list-section">
          <div className="list-header">
            <h2>
              Current Hotel Bookings
              {lastUpdated && <span className="timestamp-badge">Updated at: {lastUpdated}</span>}
            </h2>
            
            {/* Filter Query Search box */}
            <div className="search-wrapper">
              <input
                type="text"
                placeholder="Search by name, room, type..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="search-input"
              />
            </div>
          </div>

          {/* Conditional Visual State Flags Loading Display logic */}
          {loading ? (
            <div className="loader-container">
              <div className="loading-spinner"></div>
              <p>Fetching hotel records...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className="empty-state">No matching room records found.</div>
          ) : (
            <div className="bookings-grid">
              {bookings.map((item) => (
                <div key={item.id} className="booking-card">
                  
                  {/* Card Main Block Elements */}
                  <div className="card-main">
                    <div className="avatar-circle">
                      {getInitials(item.guest_name)}
                    </div>
                    <div className="guest-details">
                      <h3>{item.guest_name}</h3>
                      <p className="email-txt">📧 {item.email}</p>
                      {item.phone && <p className="phone-txt">📞 {item.phone}</p>}
                    </div>
                    <div className="status-badge-container">
                      <span className={`status-badge ${item.status.toLowerCase().replace(' ', '-')}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>

                  {/* Card Metadata Parameters Blocks */}
                  <div className="card-sub-details">
                    <div><strong>Room:</strong> #{item.room_number} ({item.room_type})</div>
                    <div><strong>Check-In:</strong> {item.check_in_date}</div>
                    <div><strong>Check-Out:</strong> {item.check_out_date}</div>
                  </div>

                  <div className="card-footer">
                    <span className="created-stamp">Logged: {new Date(item.created_at).toLocaleString()}</span>
                    <div className="card-actions">
                      <button className="btn-icon btn-edit" onClick={() => handleEditSelect(item)}>⚙️ Edit</button>
                      <button className="btn-icon btn-delete" onClick={() => handleDelete(item.id)}>🗑️ Del</button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}

          {/* Pagination Command Controls Grid Area Panel */}
          {totalPages > 1 && (
            <div className="pagination-bar">
              <button 
                disabled={page === 1} 
                onClick={() => setPage((prev) => prev - 1)}
                className="pagination-btn"
              >
                ◀ Prev
              </button>
              <span className="page-indicator">Page <strong>{page}</strong> of {totalPages}</span>
              <button 
                disabled={page === totalPages} 
                onClick={() => setPage((prev) => prev + 1)}
                className="pagination-btn"
              >
                Next ▶
              </button>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}

export default App;