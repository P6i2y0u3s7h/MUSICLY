import { Play } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from '../components/music/Artwork';
import { TrackRow } from '../components/music/TrackRow';
import { Button } from '../components/common/Button';

export function LikedSongsPage() {
  const { likedTracks } = useLibrary();
  const { playCollection } = usePlayer();

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col gap-6 rounded-2xl bg-gradient-to-b from-indigo-700/40 via-[#181818] to-[#121212] p-6 sm:flex-row sm:items-end">
        <Artwork variant="liked" size="lg" />
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-white">Playlist</p>
          <h1 className="text-3xl font-extrabold text-white sm:text-5xl">Liked Songs</h1>
          <p className="text-sm text-[#B3B3B3]">{likedTracks.length} songs</p>
          {likedTracks.length > 0 && (
            <div className="pt-2">
              <Button onClick={() => playCollection(likedTracks, 0)}>
                <Play className="h-4 w-4 fill-current" />
                <span>Play All</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {likedTracks.length === 0 ? (
        <div className="rounded-xl bg-[#181818] p-8 text-center text-sm text-[#B3B3B3]">
          Tap the heart icon on any song to save it here.
        </div>
      ) : (
        <div className="rounded-xl bg-[#181818] p-2 sm:p-3">
          {likedTracks.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} collection={likedTracks} />
          ))}
        </div>
      )}
    </div>
  );
}
