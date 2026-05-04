import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.auth.login({ email, password });
    if (res.token) {
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      navigate('/');
    } else {
      setError(res.error || 'Login failed');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="max-w-md w-full glass-card p-10 bg-white/40">
        <h2 className="text-3xl font-mono font-bold mb-8 italic">LOGIN</h2>
        {error && <p className="text-red-500 mb-4 font-mono text-xs uppercase">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-1">Email Address</label>
            <input
              type="email"
              className="tech-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-1">Password</label>
            <input
              type="password"
              className="tech-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="tech-button w-full mt-4">Connect Account</button>
        </form>
        <p className="mt-8 text-center text-xs font-mono">
          First time? <Link to="/signup" className="underline font-bold">Register Business</Link>
        </p>
      </div>
    </div>
  );
}

export function Signup() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.auth.signup({ username, email, password });
    if (res.id) {
      navigate('/login');
    } else {
      setError(res.error || 'Signup failed');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="max-w-md w-full glass-card p-10 bg-white/40">
        <h2 className="text-3xl font-mono font-bold mb-8 italic">SIGNUP</h2>
        {error && <p className="text-red-500 mb-4 font-mono text-xs uppercase">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-1">Username</label>
            <input
              type="text"
              className="tech-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-1">Email</label>
            <input
              type="email"
              className="tech-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-1">Password</label>
            <input
              type="password"
              className="tech-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="tech-button w-full mt-4">Create Platform</button>
        </form>
        <p className="mt-8 text-center text-xs font-mono">
          Already have an account? <Link to="/login" className="underline font-bold">Login Here</Link>
        </p>
      </div>
    </div>
  );
}
