import { Link, NavLink, Outlet } from "react-router-dom";
import { BookPlus, GraduationCap, LayoutDashboard, Library, UserPlus } from "lucide-react";

export default function AdminLayout() {
  const link = ({ isActive }) => (isActive ? "active" : "");

  return (
    <div className="dashboard-wrapper">
      <div className="sidebar">
        <div className="logo">
          <Link to="/admin" className="logo-link" title="Go to dashboard">
            <h2><GraduationCap size={26} /> Edu-Portal</h2>
          </Link>
        </div>
        <ul className="menu">
          <li>
            <NavLink to="/admin" end className={link}>
              <LayoutDashboard size={19} /> Dashboard
            </NavLink>
          </li>
          <li>
            <NavLink to="/admin/students/new" className={link}>
              <UserPlus size={19} /> Add Student
            </NavLink>
          </li>
          <li>
            <NavLink to="/admin/courses" end className={link}>
              <Library size={19} /> Courses
            </NavLink>
          </li>
          <li>
            <NavLink to="/admin/courses/new" className={link}>
              <BookPlus size={19} /> Add Course
            </NavLink>
          </li>
        </ul>
      </div>

      <div className="main-content">
        <Outlet />
      </div>
    </div>
  );
}