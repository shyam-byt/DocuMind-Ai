
import { NavLink } from "react-router-dom";

function Sidebar() {
  const navigationItems = [
    { path: "/home", label: "Home", icon: "⌂" },
    { path: "/documents", label: "My Documents", icon: "▤" },
    { path: "/assistant", label: "AI Assistant", icon: "✦" },
    { path: "/search", label: "Smart Search", icon: "⌕" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">D</div>

        <div>
          <h2>DocuMind</h2>
          <span>AI Workspace</span>
        </div>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-section-title">WORKSPACE</p>

        <nav className="sidebar-nav">
          {navigationItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }: { isActive: boolean }) =>
                isActive ? "nav-item active" : "nav-item"
              }
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <NavLink
          to="/settings"
          className={({ isActive }: { isActive: boolean }) =>
            isActive ? "nav-item active" : "nav-item"
          }
        >
          <span className="nav-icon">⚙</span>
          <span>Settings</span>
        </NavLink>
      </div>
    </aside>
  );
}

export default Sidebar;
