const API_BASE = "/api";

function getHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const api = {
  auth: {
    signup: (data: any) => fetch(`${API_BASE}/auth/signup`, { method: "POST", body: JSON.stringify(data), headers: getHeaders() }).then(r => r.json()),
    login: (data: any) => fetch(`${API_BASE}/auth/login`, { method: "POST", body: JSON.stringify(data), headers: getHeaders() }).then(r => r.json()),
  },
  business: {
    get: () => fetch(`${API_BASE}/business`, { headers: getHeaders() }).then(r => r.json()),
    save: (data: any) => fetch(`${API_BASE}/business`, { method: "POST", body: JSON.stringify(data), headers: getHeaders() }).then(r => r.json()),
  },
  calls: {
    list: () => fetch(`${API_BASE}/calls`, { headers: getHeaders() }).then(r => r.json()),
    save: (data: any) => fetch(`${API_BASE}/calls`, { method: "POST", body: JSON.stringify(data), headers: getHeaders() }).then(r => r.json()),
    export: () => {
      const token = localStorage.getItem("token");
      window.location.href = `${API_BASE}/calls/export?token=${token}`; // Simpler for exports
    }
  },
  slots: {
    list: () => fetch(`${API_BASE}/slots`, { headers: getHeaders() }).then(r => r.json()),
    save: (data: any) => fetch(`${API_BASE}/slots`, { method: "POST", body: JSON.stringify(data), headers: getHeaders() }).then(r => r.json()),
    delete: (id: number) => fetch(`${API_BASE}/slots/${id}`, { method: "DELETE", headers: getHeaders() }).then(r => r.json()),
  }
};
