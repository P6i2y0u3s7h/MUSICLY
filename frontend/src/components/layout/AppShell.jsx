import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MainFooter } from './MainFooter';
import { PlayerBar } from '../player/PlayerBar';
import { MobileNav } from './MobileNav';
import { NowPlayingPanel } from '../player/NowPlayingPanel';
import { QueueDrawer } from '../player/QueueDrawer';
import { FullScreenPlayer } from '../player/FullScreenPlayer';
import { CreatePlaylistModal } from '../common/CreatePlaylistModal';

export function AppShell() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-black text-white">
      {/* Top Global Navigation Bar */}
      <TopBar onMenuClick={() => setSidebarOpen(true)} />

      {/* 3-Panel Rounded Content Area */}
      <div className="flex min-h-0 flex-1 gap-2 overflow-hidden px-0 sm:px-2">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onCreatePlaylist={() => setCreatePlaylistOpen(true)}
        />

        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#121212] px-3 py-4 sm:rounded-lg sm:px-6">
          <Outlet />
          <MainFooter />
        </main>

        <NowPlayingPanel />
      </div>

      {/* Bottom Music Player & Mobile Bottom Nav */}
      <PlayerBar />
      <MobileNav />

      <QueueDrawer />
      <FullScreenPlayer />

      <CreatePlaylistModal
        isOpen={createPlaylistOpen}
        onClose={() => setCreatePlaylistOpen(false)}
        onCreated={(pl) => navigate(`/playlist/${pl.id}`)}
      />
    </div>
  );
}
