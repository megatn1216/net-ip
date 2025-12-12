import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./layout/MainLayout.jsx";
import NetworkStatusPage from "./pages/NetworkStatusPage.jsx";
import ServerStatusPage from "./pages/ServerStatusPage.jsx";
import MonitoringPage from "./pages/MonitoringPage.jsx";
import { UIProvider } from "./shared/UIContext.jsx";

export default function App() {
  return (
    <UIProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to="/status/network" replace />} />
          <Route path="/status/network" element={<NetworkStatusPage />} />
          <Route path="/status/server" element={<ServerStatusPage />} />
          <Route path="/monitoring" element={<MonitoringPage />} />
          <Route path="*" element={<Navigate to="/status/network" replace />} />
        </Route>
      </Routes>
    </UIProvider>
  );
}
