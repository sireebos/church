import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import { ScrollProgress } from './components/Reveal.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Ministries from './pages/Ministries.jsx';
import SermonList from './pages/SermonList.jsx';
import SermonPost from './pages/SermonPost.jsx';
import Events from './pages/Events.jsx';
import Contact from './pages/Contact.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import { SiteContentProvider, useSiteContent } from './lib/useSiteContent.js';
import { ThemeProvider } from './lib/ThemeContext.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function AppShell() {
  const { content } = useSiteContent();
  const settings = content?.settings || {};

  return (
    <ThemeProvider
      defaultTheme={settings.defaultTheme || 'light'}
      allowToggle={settings.allowThemeToggle !== false}
    >
      <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--bg)] text-[var(--ink)] transition-colors duration-300">
        <ScrollProgress />
        <ScrollToTop />
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/ministries" element={<Ministries />} />
            <Route path="/sermons" element={<SermonList />} />
            <Route path="/sermons/:slug" element={<SermonPost />} />
            <Route path="/events" element={<Events />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SiteContentProvider>
        <AppShell />
      </SiteContentProvider>
    </BrowserRouter>
  );
}
