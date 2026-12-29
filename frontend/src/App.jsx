import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Loading } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import LogIngestion from './pages/LogIngestion.jsx';
import Logs from './pages/Logs.jsx';
import Detection from './pages/Detection.jsx';
import Alerts from './pages/Alerts.jsx';
import Incidents from './pages/Incidents.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';
import Mitre from './pages/Mitre.jsx';
import Shap from './pages/Shap.jsx';
import Investigation from './pages/Investigation.jsx';
import Remediation from './pages/Remediation.jsx';
import Rules from './pages/Rules.jsx';
import Reports from './pages/Reports.jsx';
import Users from './pages/Users.jsx';

export default function App() {
  const { user, ready, isAdmin } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Routes><Route path="/login" element={<Login />} /><Route path="*" element={<Navigate to="/login" replace />} /></Routes>;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} /><Route path="/ingest" element={<LogIngestion />} /><Route path="/logs" element={<Logs />} /><Route path="/detection" element={<Detection />} />
        <Route path="/alerts" element={<Alerts />} /><Route path="/incidents" element={<Incidents />} /><Route path="/incidents/:id" element={<IncidentDetail />} />
        <Route path="/mitre" element={<Mitre />} /><Route path="/shap" element={<Shap />} /><Route path="/investigation" element={<Investigation />} /><Route path="/remediation" element={<Remediation />} />
        <Route path="/rules" element={<Rules />} /><Route path="/reports" element={<Reports />} />
        <Route path="/users" element={isAdmin ? <Users /> : <Navigate to="/" replace />} />
        <Route path="/login" element={<Navigate to="/" replace />} /><Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
