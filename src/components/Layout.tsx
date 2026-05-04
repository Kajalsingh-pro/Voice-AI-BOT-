import React from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Mic, Database, LogOut, Building2, UserCircle } from 'lucide-react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (!user && !['/login', '/signup'].includes(location.pathname)) {
    return <>{children}</>;
  }

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Voice AI', path: '/assistant', icon: Mic },
    { name: 'Customer View', path: '/customer-sim', icon: UserCircle },
    { name: 'Manager CRM', path: '/crm', icon: Database },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[#141414] text-[#E4E3E0] flex-shrink-0 p-6 flex flex-col">
        <div className="mb-10">
          <h1 className="text-2xl font-mono font-bold tracking-tighter italic">VOICE.AI</h1>
          <p className="text-[10px] uppercase tracking-widest opacity-50">Business Assistant SaaS</p>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                location.pathname === item.path ? 'bg-white text-[#141414]' : 'hover:bg-white/10'
              }`}
            >
              <item.icon size={20} />
              <span className="font-mono text-sm uppercase tracking-tight">{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-white/10">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-mono text-xs">
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-bold leading-none">{user?.username}</p>
              <p className="text-[10px] opacity-50">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
          >
            <LogOut size={20} />
            <span className="font-mono text-sm uppercase">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}
