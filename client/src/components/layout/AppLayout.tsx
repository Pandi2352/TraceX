import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import ChatBot from "../chatbot/ChatBot";
import Footer from "./Footer";

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-surface-1">
      <Sidebar collapsed={sidebarCollapsed} />

      <div
        className="flex-1 flex flex-col min-w-0 transition-all duration-200"
        style={{ paddingLeft: sidebarCollapsed ? 52 : 220 }}
      >
        <Navbar onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <main className="flex-1 bg-white p-6 pb-20 min-h-[calc(100vh-56px)]">
          <Outlet />
        </main>
      </div>
      <Footer />
      <ChatBot />
    </div>
  );
}
