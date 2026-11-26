import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import AdminHome from "./pages/AdminHome";
import StudentHome from "./pages/StudentHome";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute role="Admin" />}>
            <Route path="/admin" element={<AdminHome />} />
          </Route>

          <Route element={<ProtectedRoute role="Student" />}>
            <Route path="/me" element={<StudentHome />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}