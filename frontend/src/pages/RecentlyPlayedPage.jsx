import { Play } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from '../components/music/Artwork';
import { TrackRow } from '../components/music/TrackRow';
import { Button } from '../components/common/Button';

export function RecentlyPlayedPage() {
  const { recentlyPlayedTracks } = useLibrary();
  const { playCollection } = usePlayer();

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col gap-6 rounded-2xl bg-gradient-to-b from-emerald-800/40 via-[#181818] to-[#121212] p-6 sm:flex-row sm:items-end">
        <Artwork variant="recent" size="lg" />
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-white">History</p>
          <h1 className="text-3xl font-extrabold text-white sm:text-5xl">Recently Played</h1>
          <p className="text-sm text-[#B3B3B3]">{recentlyPlayedTracks.length} tracks</p>
          {recentlyPlayedTracks.length > 0 && (
            <div className="pt-2">
              <Button onClick={() => playCollection(recentlyPlayedTracks, 0)}>
                <Play className="h-4 w-4 fill-current" />
                <span>Play History</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-[#181818] p-2 sm:p-3">
        {recentlyPlayedTracks.map((track, idx) => (
          <TrackRow
            key={track.id}
            track={track}
            index={idx}
            collection={recentlyPlayedTracks}
          />
        ))}
      </div>
    </div>
  );
}
