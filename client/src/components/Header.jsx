import { Menu, Bell, UserCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Header({ onMenuClick }) {
  const { admin } = useAuth();

  return (
    <header className="admin-header">

      <button
        className="menu-button"
        onClick={onMenuClick}
      >
        <Menu size={23} />
      </button>

      <div className="header-welcome">
        <span>Welcome back,</span>
        <strong>{admin?.full_name || "Administrator"}</strong>
      </div>

      <div className="header-actions">
        <button className="header-icon" aria-label="Notifications">
          <Bell size={20} />
        </button>

        <div className="admin-profile">
          <UserCircle size={30} />
          <div>
            <strong>{admin?.full_name || "Admin"}</strong>
            <span>Administrator</span>
          </div>
        </div>
      </div>

    </header>
  );
}