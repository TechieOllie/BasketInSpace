import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./bootstrap/HomePage";

// TP5 Green IT : chaque page (sauf l'accueil, point d'entrée) est un fichier JS
// séparé, téléchargé seulement quand on la visite. Un visiteur de l'accueil ne
// charge plus le code de l'admin, du compte, du calendrier ou de la boutique.
const CalendarPage = lazy(() => import("./bootstrap/CalendarPage"));
const AuthPage = lazy(() => import("./bootstrap/AuthPage"));
const ClubPage = lazy(() => import("./bootstrap/ClubPage"));
const ClubsPage = lazy(() => import("./bootstrap/ClubsPage"));
const ShopPage = lazy(() => import("./bootstrap/ShopPage"));
const AccountPage = lazy(() => import("./bootstrap/AccountPage"));
const AdminPage = lazy(() => import("./bootstrap/AdminPage"));
const ReservationPage = lazy(() => import("./bootstrap/ReservationPage"));
import ScrollManager from "./ScrollManager";
import { isAdmin, type User } from "./shared/types";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  // Tant que /api/auth/me n'a pas répondu, on ne redirige pas les pages protégées.
  const [sessionChecked, setSessionChecked] = useState(false);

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
      })
      .finally(() => {
        if (active) setSessionChecked(true);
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
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<HomePage user={user} onLogout={onLogout} />} />
          <Route path="/calendrier" element={<CalendarPage user={user} onLogout={onLogout} />} />
          <Route path="/clubs" element={<ClubsPage user={user} onLogout={onLogout} />} />
          <Route path="/clubs/:id" element={<ClubPage user={user} onLogout={onLogout} />} />
          <Route path="/boutique" element={<ShopPage user={user} onLogout={onLogout} />} />
          <Route path="/connexion" element={<AuthPage initialMode="login" user={user} />} />
          <Route path="/inscription" element={<AuthPage initialMode="register" user={user} />} />
          <Route
            path="/compte"
            element={
              !sessionChecked ? null
                : user ? <AccountPage user={user} onUserChange={setUser} onLogout={onLogout} />
                : <Navigate to="/connexion" replace />
            }
          />
          <Route
            path="/reservation"
            element={
              !sessionChecked ? null
                : user ? <ReservationPage user={user} onLogout={onLogout} />
                : <Navigate to="/connexion" replace />
            }
          />
          <Route
            path="/admin"
            element={
              !sessionChecked ? null
                : user && isAdmin(user) ? <AdminPage user={user} onLogout={onLogout} />
                : <Navigate to={user ? "/" : "/connexion"} replace />
            }
          />
          <Route path="*" element={<HomePage user={user} onLogout={onLogout} />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
