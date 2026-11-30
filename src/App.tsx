import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import HomePage from "./bootstrap/HomePage";
import CalendarPage from "./bootstrap/CalendarPage";
import AuthPage from "./bootstrap/AuthPage";
import ShopPage from "./bootstrap/ShopPage";
import ScrollManager from "./ScrollManager";
import type { User } from "./shared/types";

export default function App() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/auth/me")
      .then(async (response) => {
        if (response.status === 401) return null;
        if (!response.ok) throw new Error(`Session request failed: ${response.status}`);
        const result = await response.json() as { user: User };
        return result.user;
      })
      .then((sessionUser) => {
        if (active) setUser(sessionUser);
      })
      .catch((error: unknown) => {
        console.error("Impossible de vérifier la session :", error);
      });

    return () => {
      active = false;
    };
  }, []);

  const onLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error(`Logout request failed: ${response.status}`);
      setUser(null);
      window.location.href = "/connexion";
    } catch (error: unknown) {
      console.error("Impossible de se déconnecter :", error);
    }
  };

  return (
    <BrowserRouter>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage user={user} onLogout={onLogout} />} />
        <Route path="/calendrier" element={<CalendarPage user={user} onLogout={onLogout} />} />
        <Route path="/boutique" element={<ShopPage user={user} onLogout={onLogout} />} />
        <Route path="/connexion" element={<AuthPage initialMode="login" user={user} />} />
        <Route path="/inscription" element={<AuthPage initialMode="register" user={user} />} />
        <Route path="*" element={<HomePage user={user} onLogout={onLogout} />} />
      </Routes>
    </BrowserRouter>
  );
}
