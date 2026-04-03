import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = "http://localhost:9090/api";
const FLOORS = ["G", "F1", "F2", "F3", "F4", "B1", "B2"];

export default function Dashboard() {
  const navigate = useNavigate();
  const [adminUsername, setAdminUsername] = useState('');
  
  const [summary, setSummary] = useState({ totalSlots: '-', occupiedSlots: '-', freeSlots: '-' });
  const [slots, setSlots] = useState([]);

  // Park form state
  const [parkVehicleNumber, setParkVehicleNumber] = useState('');
  const [parkFloor, setParkFloor] = useState('');
  const [parkSlotId, setParkSlotId] = useState('');
  const [parkMessage, setParkMessage] = useState('');

  // Unpark form state
  const [unparkFloor, setUnparkFloor] = useState('');
  const [unparkSlotId, setUnparkSlotId] = useState('');
  const [unparkDetails, setUnparkDetails] = useState('');

  useEffect(() => {
    const user = localStorage.getItem("adminUsername");
    if (!user) {
      navigate('/');
    } else {
      setAdminUsername(user);
      fetchData();
    }
  }, [navigate]);

  const fetchData = async () => {
    try {
      const [sumRes, slotsRes] = await Promise.all([
        axios.get(`${API_BASE}/summary`),
        axios.get(`${API_BASE}/slots`)
      ]);
      setSummary(sumRes.data);
      setSlots(slotsRes.data);
    } catch (err) {
      console.error("Failed to load data", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("adminUsername");
    navigate('/');
  };

  const handlePark = async (e) => {
    e.preventDefault();
    setParkMessage('');

    if (!parkFloor || !parkSlotId) {
      setParkMessage("Please select a floor and a slot.");
      return;
    }

    const vehiclePattern = /^[A-Za-z0-9]{10,}$/;
    if (!vehiclePattern.test(parkVehicleNumber)) {
      setParkMessage("Vehicle number must be alphanumeric and at least 10 characters.");
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/park`, {
        vehicleNumber: parkVehicleNumber.toUpperCase(),
        slotId: parseInt(parkSlotId, 10)
      });
      setParkMessage(`${res.data.message} (Slot: ${res.data.slotId})`);
      setParkVehicleNumber('');
      setParkSlotId('');
      fetchData();
    } catch (err) {
      console.error("Error parking", err);
      setParkMessage("Error while parking vehicle.");
    }
  };

  const handleUnpark = async (e) => {
    e.preventDefault();
    setUnparkDetails('');

    if (!unparkFloor || !unparkSlotId) {
      setUnparkDetails("Please select a floor and a slot.");
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/unpark`, {
        slotId: parseInt(unparkSlotId, 10)
      });
      
      const { data } = res;
      if (!data.vehicleNumber) {
        setUnparkDetails(data.message);
      } else {
        setUnparkDetails(data);
      }
      setUnparkSlotId('');
      fetchData();
    } catch (err) {
      console.error("Error unparking", err);
      setUnparkDetails("Error while unparking vehicle.");
    }
  };

  const printTicket = (data) => {
    const win = window.open("", "_blank");
    win.document.write(`
      <html>
      <head>
        <title>Parking Ticket</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 16px; }
          h3 { margin-bottom: 10px; }
          div { margin-bottom: 4px; }
        </style>
      </head>
      <body>
        <div>
          <h3>Parking Ticket</h3>
          <div>Message: ${data.message}</div>
          <div>Vehicle: <strong>${data.vehicleNumber}</strong></div>
          <div>Slot ID: ${data.slotId}</div>
          <div>Entry Time: ${data.entryTime ? data.entryTime.replace("T", " ") : "-"}</div>
          <div>Exit Time: ${data.exitTime ? data.exitTime.replace("T", " ") : "-"}</div>
          <div>Duration: ${data.totalMinutes} minutes</div>
          <div>Billable Hours: ${data.billableHours}</div>
          <div>Amount to Pay: ₹${data.amountToPay}</div>
        </div>
      </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  // Select options generators
  const getFreeSlotsForFloor = (floor) => {
    return slots.filter(s => !s.occupied && s.floor === floor);
  };
  
  const getOccupiedSlotsForFloor = (floor) => {
    return slots.filter(s => s.occupied && s.floor === floor);
  };

  return (
    <div className="layout-container">
      {/* Header */}
      <header className="header">
        <div>
          <h1 className="title" style={{ fontSize: '1.75rem' }}>Smart Parking System</h1>
          <p className="subtitle" style={{ fontSize: '1rem' }}>Real-time slot monitoring</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span className="subtitle">Logged in as: <strong>{adminUsername}</strong></span>
          <button className="btn btn-ghost" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      {/* Summary */}
      <div className="dashboard-grid">
        <div className="glass stat-card">
          <span className="label">Total Slots</span>
          <span className="value">{summary.totalSlots}</span>
        </div>
        <div className="glass stat-card">
          <span className="label">Occupied</span>
          <span className="value stat-occupied">{summary.occupiedSlots}</span>
        </div>
        <div className="glass stat-card">
          <span className="label">Free</span>
          <span className="value stat-free">{summary.freeSlots}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="dashboard-grid">
        {/* Park */}
        <div className="glass" style={{ padding: '1.5rem' }}>
          <h2 style={{ color: 'var(--accent-primary)', marginBottom: '1.5rem' }}>Park Vehicle</h2>
          <form onSubmit={handlePark}>
            <div className="form-group">
              <label>Vehicle Number</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="TS01AB1234" 
                value={parkVehicleNumber}
                onChange={(e) => setParkVehicleNumber(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Select Floor</label>
              <select className="form-input" value={parkFloor} onChange={(e) => { setParkFloor(e.target.value); setParkSlotId(''); }}>
                <option value="">Select a floor</option>
                {FLOORS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Select Slot</label>
              <select className="form-input" value={parkSlotId} onChange={e => setParkSlotId(e.target.value)} disabled={!parkFloor}>
                <option value="">{parkFloor ? "Select a slot" : "Select a floor first"}</option>
                {parkFloor && getFreeSlotsForFloor(parkFloor).map(slot => (
                  <option key={slot.id} value={slot.id}>Slot {slot.id}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Park Vehicle</button>
          </form>
          {parkMessage && <div className="message">{parkMessage}</div>}
        </div>

        {/* Unpark */}
        <div className="glass" style={{ padding: '1.5rem' }}>
          <h2 style={{ color: 'var(--accent-secondary)', marginBottom: '1.5rem' }}>Unpark Vehicle</h2>
          <form onSubmit={handleUnpark}>
            <div className="form-group">
              <label>Select Floor</label>
              <select className="form-input" value={unparkFloor} onChange={(e) => { setUnparkFloor(e.target.value); setUnparkSlotId(''); }}>
                <option value="">Select a floor</option>
                {FLOORS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Select Slot</label>
              <select className="form-input" value={unparkSlotId} onChange={e => setUnparkSlotId(e.target.value)} disabled={!unparkFloor}>
                <option value="">{unparkFloor ? "Select a slot" : "Select a floor first"}</option>
                {unparkFloor && getOccupiedSlotsForFloor(unparkFloor).map(slot => (
                  <option key={slot.id} value={slot.id}>Slot {slot.id}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>Unpark Vehicle</button>
          </form>
          
          {unparkDetails && (
            <div className="glass animate-fade-in" style={{ marginTop: '1.5rem', padding: '1rem', borderLeft: '4px solid var(--accent-secondary)' }}>
              {typeof unparkDetails === 'string' ? (
                <p>{unparkDetails}</p>
              ) : (
                <>
                  <h3 style={{ marginBottom: '0.5rem' }}>Parking Ticket</h3>
                  <div style={{ fontSize: '0.875rem', lineHeight: '1.6' }}>
                    <p>Vehicle: <strong>{unparkDetails.vehicleNumber}</strong></p>
                    <p>Duration: {unparkDetails.totalMinutes} mins</p>
                    <p>Amount to Pay: <strong style={{ color: 'var(--success)', fontSize: '1.1rem' }}>₹{unparkDetails.amountToPay}</strong></p>
                  </div>
                  <button onClick={() => printTicket(unparkDetails)} className="btn btn-ghost" style={{ marginTop: '1rem', width: '100%', fontSize: '0.875rem' }}>
                    Print Ticket
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Slots Table */}
      <h2 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Slots Status</h2>
      <div className="glass table-container">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Floor</th>
              <th>Status</th>
              <th>Vehicle</th>
              <th>Entry Time</th>
            </tr>
          </thead>
          <tbody>
            {slots.map(slot => (
              <tr key={slot.id}>
                <td>{slot.id}</td>
                <td><strong>{slot.floor || '-'}</strong></td>
                <td>
                  <span className={`badge ${slot.occupied ? 'badge-occupied' : 'badge-free'}`}>
                    {slot.occupied ? 'Occupied' : 'Free'}
                  </span>
                </td>
                <td>{slot.vehicleNumber || '-'}</td>
                <td style={{ color: 'var(--text-muted)' }}>{slot.entryTime ? slot.entryTime.replace("T", " ") : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
