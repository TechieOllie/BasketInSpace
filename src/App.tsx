import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./bootstrap/HomePage";

// TP5 Green IT : l'accueil (point d'entrée) est dans le bundle principal ; les autres
// pages sont dans un seul fichier séparé (bootstrap/pages.ts), téléchargé à la première
// visite de l'une d'elles. Un visiteur de l'accueil ne charge pas leur code.
const loadPages = () => import("./bootstrap/pages");
const CalendarPage = lazy(() => loadPages().then((m) => ({ default: m.CalendarPage })));
const AuthPage = lazy(() => loadPages().then((m) => ({ default: m.AuthPage })));
const ClubPage = lazy(() => loadPages().then((m) => ({ default: m.ClubPage })));
const ClubsPage = lazy(() => loadPages().then((m) => ({ default: m.ClubsPage })));
const ScoresPage = lazy(() => loadPages().then((m) => ({ default: m.ScoresPage })));
const ShopPage = lazy(() => loadPages().then((m) => ({ default: m.ShopPage })));
const AccountPage = lazy(() => loadPages().then((m) => ({ default: m.AccountPage })));
const AdminPage = lazy(() => loadPages().then((m) => ({ default: m.AdminPage })));
const ReservationPage = lazy(() => loadPages().then((m) => ({ default: m.ReservationPage })));
const LegalPage = lazy(() => loadPages().then((m) => ({ default: m.LegalPage })));
const NotFoundPage = lazy(() => loadPages().then((m) => ({ default: m.NotFoundPage })));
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
        if (!response.ok) throw new Error(`Session request failed: ${response.status}`);
        const result = await response.json() as { user: User | null };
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
          <Route path="/clubs/:id" element={<ClubPage user={user} sessionChecked={sessionChecked} onUserChange={setUser} onLogout={onLogout} />} />
          <Route path="/scores" element={<ScoresPage user={user} onLogout={onLogout} />} />
          <Route path="/boutique" element={<ShopPage user={user} onLogout={onLogout} />} />
          <Route path="/mentions-legales" element={<LegalPage user={user} onLogout={onLogout} />} />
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
          <Route path="*" element={<NotFoundPage user={user} onLogout={onLogout} />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
