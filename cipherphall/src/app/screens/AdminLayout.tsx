import { useEffect, useCallback } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

const ADMIN_ROUTES = [
  { path: "/admin/asset-pipeline", label: "Asset Pipeline", key: "1" },
  { path: "/admin/asset-image-gen", label: "Asset Image Gen", key: "2" },
  { path: "/admin/quest-manager", label: "Quest Manager", key: "4" },
  { path: "/admin/gear", label: "Gear", key: "5" },
  { path: "/admin/atmosphere", label: "Atmosphere", key: "6" },
  { path: "/admin/dialog", label: "Dialog", key: "7" },
  { path: "/admin/ops", label: "Ops", key: "8" },
  { path: "/admin/deck", label: "The Deck", key: "9" },
  { path: "/admin/world", label: "World", key: "0" },
] as const;

const AdminLayout = () => {
  const navigate = useNavigate();

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }

      // Check for number keys 1-9 and 0
      if (event.key === "0") {
        const route = ADMIN_ROUTES.find((r) => r.key === "0");
        if (route) navigate(route.path);
        return;
      }
      const keyNum = parseInt(event.key, 10);
      if (keyNum >= 1 && keyNum <= 9) {
        const route = ADMIN_ROUTES.find((r) => r.key === String(keyNum));
        if (route) navigate(route.path);
      }
    },
    [navigate]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="admin-layout">
      <nav className="admin-layout__tabs">
        {ADMIN_ROUTES.map((route) => (
          <NavLink
            key={route.path}
            to={route.path}
            className={({ isActive }) =>
              `admin-layout__tab ${isActive ? "admin-layout__tab--active" : ""}`
            }
            title={`Press ${route.key} to navigate`}
          >
            <span className="admin-layout__tab-key">{route.key}</span>
            {route.label}
          </NavLink>
        ))}
      </nav>
      <div className="admin-layout__content">
        <Outlet />
      </div>
    </div>
  );
};

export default AdminLayout;
