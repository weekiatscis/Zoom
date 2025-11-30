import { useMeetingStore } from '../store/useMeetingStore';
import VideoTile from './VideoTile';
import './VideoGrid.css';

interface VideoGridProps {
  localVideoRef: React.RefObject<HTMLVideoElement>;
}

export default function VideoGrid({ localVideoRef }: VideoGridProps) {
  const { participants, userId, viewMode } = useMeetingStore();
  const participantsArray = Array.from(participants.values());

  const getGridClass = () => {
    const count = participantsArray.length;
    if (viewMode === 'speaker') return 'speaker-view';
    if (count === 1) return 'grid-1';
    if (count === 2) return 'grid-2';
    if (count <= 4) return 'grid-4';
    if (count <= 6) return 'grid-6';
    if (count <= 9) return 'grid-9';
    return 'grid-many';
  };

  return (
    <div className={`video-grid ${getGridClass()}`}>
      {participantsArray.map((participant) => (
        <VideoTile
          key={participant.id}
          participant={participant}
          isLocal={participant.id === userId}
          videoRef={participant.id === userId ? localVideoRef : undefined}
        />
      ))}
    </div>
  );
}
