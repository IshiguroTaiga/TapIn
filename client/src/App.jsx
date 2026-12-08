import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { usePath, navigate, adminTabFromPath, adminPathFor } from './lib/router';
import { BRAND } from './config/brand';
import StudentHeader from './components/StudentHeader';
import AdminNavbar from './components/Navbar';
import BackgroundNoticeModal from './components/BackgroundNoticeModal';
import AdminLogin from './pages/AdminLogin';
import StudentHome from './pages/StudentHome';
import AdminDashboard from './pages/AdminDashboard';
import EventManagement from './pages/EventManagement';
import AttendanceLogs from './pages/AttendanceLogs';
import PenaltyEngineView from './pages/PenaltyEngineView';
import SpoofResearchLab from './pages/SpoofResearchLab';
import SuperadminAdmins from './pages/SuperadminAdmins';
import TaskSubmissionsReview from './pages/TaskSubmissionsReview';

function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white py-5 px-4 text-center text-xs text-gray-500 space-y-0.5">
      <div className="font-semibold text-gray-700">
        {BRAND.appName} · {BRAND.university}
      </div>
      <div>© {new Date().getFullYear()} {BRAND.universityShort}. For help, contact your event organizer.</div>
    </footer>
  );
}

/* ---------------- Student site: "/" ---------------- */
function StudentApp() {
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gray-100 text-gray-900 flex flex-col">
      <StudentHeader onOpenHelp={() => setIsHelpOpen(true)} />
      <main className="flex-1 w-full pb-10">
        <StudentHome onOpenPwaNotice={() => setIsHelpOpen(true)} />
      </main>
      <Footer />
      <BackgroundNoticeModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
}

/* ---------------- Admin portal: "/admin/*" ---------------- */
function AdminApp({ path }) {
  const { user } = useAuth();
  const activeTab = adminTabFromPath(path);

  useEffect(() => {
    document.title = `Admin · ${BRAND.appName} ${BRAND.universityShort}`;
    return () => { document.title = `${BRAND.appName} · ${BRAND.universityShort} Attendance`; };
  }, []);

  if (!user) {
    return <AdminLogin onSuccess={() => navigate(adminPathFor('dashboard'), { replace: true })} />;
  }

  // Non-superadmins can't open the accounts page
  const tab = activeTab === 'admins' && user.role !== 'superadmin' ? 'dashboard' : activeTab;
  const goTo = (id) => navigate(adminPathFor(id));

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gray-100 text-gray-900 flex flex-col">
      <AdminNavbar activeTab={tab} onNavigate={goTo} />
      <main className="flex-1 w-full max-w-7xl mx-auto pt-2 sm:pt-4 pb-24 lg:pb-12 px-2 sm:px-4">
        {tab === 'dashboard' && <AdminDashboard onNavigate={goTo} />}
        {tab === 'task-reviews' && <TaskSubmissionsReview />}
        {tab === 'events' && <EventManagement />}
        {tab === 'history' && <AttendanceLogs />}
        {tab === 'penalties' && <PenaltyEngineView />}
        {tab === 'spoof-lab' && <SpoofResearchLab />}
        {tab === 'admins' && <SuperadminAdmins />}
      </main>
      <Footer />
    </div>
  );
}

function Router() {
  const path = usePath();
  if (path === '/admin' || path.startsWith('/admin/')) {
    return <AdminApp path={path} />;
  }
  return <StudentApp />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
