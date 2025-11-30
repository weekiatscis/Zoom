import socketService from './socket';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ]
};

class WebRTCService {
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;

  async getLocalStream(audio = true, video = true): Promise<MediaStream> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audio ? {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } : false,
        video: video ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        } : false
      });

      this.localStream = stream;
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  async getScreenStream(): Promise<MediaStream> {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always'
        },
        audio: false
      });

      this.screenStream = stream;
      return stream;
    } catch (error) {
      console.error('Error accessing screen share:', error);
      throw error;
    }
  }

  createPeerConnection(
    userId: string,
    onIceCandidate: (candidate: RTCIceCandidate) => void,
    onTrack: (stream: MediaStream) => void
  ): RTCPeerConnection {
    const peerConnection = new RTCPeerConnection(ICE_SERVERS);

    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        onIceCandidate(event.candidate);
      }
    };

    peerConnection.ontrack = (event) => {
      onTrack(event.streams[0]);
    };

    peerConnection.oniceconnectionstatechange = () => {
      console.log(`ICE connection state for ${userId}:`, peerConnection.iceConnectionState);

      if (peerConnection.iceConnectionState === 'failed' ||
          peerConnection.iceConnectionState === 'disconnected') {
        console.log(`Connection issues with ${userId}`);
      }
    };

    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream!);
      });
    }

    this.peerConnections.set(userId, peerConnection);
    return peerConnection;
  }

  async createOffer(userId: string): Promise<RTCSessionDescriptionInit> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) {
      throw new Error('Peer connection not found');
    }

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    return offer;
  }

  async createAnswer(userId: string): Promise<RTCSessionDescriptionInit> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) {
      throw new Error('Peer connection not found');
    }

    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    return answer;
  }

  async setRemoteDescription(userId: string, description: RTCSessionDescriptionInit): Promise<void> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) {
      throw new Error('Peer connection not found');
    }

    await peerConnection.setRemoteDescription(new RTCSessionDescription(description));
  }

  async addIceCandidate(userId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) {
      console.warn('Peer connection not found for ICE candidate');
      return;
    }

    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('Error adding ICE candidate:', error);
    }
  }

  toggleAudio(enabled: boolean): void {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(track => {
        track.enabled = enabled;
      });
    }
  }

  async toggleVideo(enabled: boolean): Promise<void> {
    if (this.localStream) {
      const videoTracks = this.localStream.getVideoTracks();

      if (videoTracks.length > 0) {
        // Video track exists, just enable/disable it
        videoTracks.forEach(track => {
          track.enabled = enabled;
        });
      } else if (enabled) {
        // No video track exists but user wants to enable video
        // Request camera access
        try {
          const videoStream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 }
            }
          });

          const videoTrack = videoStream.getVideoTracks()[0];
          if (videoTrack) {
            this.localStream.addTrack(videoTrack);
            // Add the new video track to all existing peer connections
            this.addTrackToAllPeers(videoTrack);
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          throw error;
        }
      }
    }
  }

  hasVideoTrack(): boolean {
    return this.localStream ? this.localStream.getVideoTracks().length > 0 : false;
  }

  addTrackToAllPeers(track: MediaStreamTrack): void {
    if (!this.localStream) return;

    this.peerConnections.forEach((peerConnection, userId) => {
      // Check if this peer already has a sender for this track kind
      const existingSender = peerConnection.getSenders().find(s => s.track?.kind === track.kind);

      if (!existingSender) {
        // Add the track if no sender exists for this kind
        peerConnection.addTrack(track, this.localStream!);
        console.log(`Added ${track.kind} track to peer ${userId}`);
      } else if (!existingSender.track) {
        // Replace if sender exists but has no track
        existingSender.replaceTrack(track);
        console.log(`Replaced ${track.kind} track for peer ${userId}`);
      }
    });
  }

  async replaceTrack(userId: string, newTrack: MediaStreamTrack): Promise<void> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) return;

    const sender = peerConnection.getSenders().find(s => s.track?.kind === newTrack.kind);
    if (sender) {
      await sender.replaceTrack(newTrack);
    }
  }

  stopScreenShare(): void {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }
  }

  closePeerConnection(userId: string): void {
    const peerConnection = this.peerConnections.get(userId);
    if (peerConnection) {
      peerConnection.close();
      this.peerConnections.delete(userId);
    }
  }

  closeAllConnections(): void {
    this.peerConnections.forEach((peer, userId) => {
      peer.close();
    });
    this.peerConnections.clear();

    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    this.stopScreenShare();
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  getScreenStream(): MediaStream | null {
    return this.screenStream;
  }
}

export default new WebRTCService();
