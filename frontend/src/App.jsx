import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";
import Login from "./pages/Login";
import StudentHome from "./pages/StudentHome";
import Dashboard from "./pages/admin/Dashboard";
import StudentForm from "./pages/admin/StudentForm";
import AdminStudentProfile from "./pages/admin/AdminStudentProfile";
import Courses from "./pages/admin/Courses";
import CourseForm from "./pages/admin/CourseForm";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute role="Admin" />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/students/new" element={<StudentForm />} />
              <Route path="/admin/students/:id" element={<AdminStudentProfile />} />
              <Route path="/admin/students/:id/edit" element={<StudentForm />} />
              <Route path="/admin/courses" element={<Courses />} />
              <Route path="/admin/courses/new" element={<CourseForm />} />
              <Route path="/admin/courses/:id/edit" element={<CourseForm />} />
            </Route>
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