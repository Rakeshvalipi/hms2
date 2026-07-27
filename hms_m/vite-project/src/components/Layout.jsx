import { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="app-layout">
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="main-layout">
                <Header onMenuClick={() => setSidebarOpen(true)} />

                <main className="page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}