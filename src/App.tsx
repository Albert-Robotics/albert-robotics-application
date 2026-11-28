import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Apply from './pages/Apply';
import ApplySuccess from './pages/ApplySuccess';
import Status from './pages/Status';
import Admin from './pages/Admin';
import AdminCallback from './pages/AdminCallback';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Apply />} />
        <Route path="/success" element={<ApplySuccess />} />
        <Route path="/status" element={<Status />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/callback" element={<AdminCallback />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
