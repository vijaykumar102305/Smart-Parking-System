import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = "http://localhost:9090/api";

export default function Login() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    // If already logged in, go to dashboard
    if (localStorage.getItem("adminUsername")) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setIsSuccess(false);

    if (!username || !password) {
      setMessage("Please enter username and password.");
      return;
    }

    const namePattern = /^[A-Za-z][A-Za-z ]*$/;
    if (!namePattern.test(username)) {
      setMessage("Username must contain only letters and spaces.");
      return;
    }

    try {
      const endpoint = tab === 'login' ? '/admin/login' : '/admin/register';
      const res = await axios.post(`${API_BASE}${endpoint}`, { username, password });
      
      const { data } = res;
      setMessage(data.message);
      
      if (data.success) {
        setIsSuccess(true);
        if (tab === 'login') {
          setMessage("Login successful. Redirecting to dashboard...");
          localStorage.setItem("adminUsername", data.username);
          setTimeout(() => navigate('/dashboard'), 800);
        } else {
          setMessage("Registration successful. Please login with your credentials.");
          setUsername('');
          setPassword('');
          setTimeout(() => setTab('login'), 1500);
        }
      }
    } catch (err) {
      console.error("Auth Error", err);
      setMessage(err.response?.data?.message || `Error during ${tab}.`);
    }
  };

  return (
    <div className="layout-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 className="title">Smart Parking System</h1>
        <p className="subtitle">Admin Access</p>
      </div>

      <div className="glass animate-fade-in" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <button 
            className={`btn ${tab === 'login' ? 'btn-primary' : 'btn-ghost'}`} 
            style={{ flex: 1 }}
            onClick={() => { setTab('login'); setMessage(''); }}
          >
            Login
          </button>
          <button 
            className={`btn ${tab === 'register' ? 'btn-secondary' : 'btn-ghost'}`} 
            style={{ flex: 1 }}
            onClick={() => { setTab('register'); setMessage(''); }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input 
              id="username"
              type="text" 
              className="form-input" 
              placeholder="e.g. admin" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input 
              id="password"
              type="password" 
              className="form-input" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className={`btn ${tab === 'login' ? 'btn-primary' : 'btn-secondary'}`} style={{ marginTop: '1rem' }}>
            {tab === 'login' ? 'Login' : 'Register'}
          </button>
        </form>

        {message && (
          <div className="message" style={{ borderColor: isSuccess ? 'var(--success)' : 'var(--danger)' }}>
            {message}
          </div>
        )}
      </div>
    </div>
  );
}
