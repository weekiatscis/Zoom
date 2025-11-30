import { create } from 'zustand';
import { Participant, Message, ViewMode } from '../types';

interface MeetingState {
  // Meeting info
  meetingId: string;
  userName: string;
  userId: string;
  isInMeeting: boolean;

  // Participants
  participants: Map<string, Participant>;

  // Media states
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;

  // UI states
  viewMode: ViewMode;
  isChatOpen: boolean;
  isParticipantsOpen: boolean;

  // Chat
  messages: Message[];

  // Actions
  setMeetingId: (id: string) => void;
  setUserName: (name: string) => void;
  setUserId: (id: string) => void;
  setIsInMeeting: (value: boolean) => void;

  addParticipant: (participant: Participant) => void;
  removeParticipant: (id: string) => void;
  updateParticipant: (id: string, updates: Partial<Participant>) => void;

  toggleAudio: () => void;
  toggleVideo: () => void;
  setIsScreenSharing: (value: boolean) => void;

  setViewMode: (mode: ViewMode) => void;
  toggleChat: () => void;
  toggleParticipants: () => void;

  addMessage: (message: Message) => void;
  clearMessages: () => void;

  reset: () => void;
}

const initialState = {
  meetingId: '',
  userName: '',
  userId: '',
  isInMeeting: false,
  participants: new Map(),
  isAudioEnabled: true,
  isVideoEnabled: true,
  isScreenSharing: false,
  viewMode: 'gallery' as ViewMode,
  isChatOpen: false,
  isParticipantsOpen: false,
  messages: [],
};

export const useMeetingStore = create<MeetingState>((set) => ({
  ...initialState,

  setMeetingId: (id) => set({ meetingId: id }),
  setUserName: (name) => set({ userName: name }),
  setUserId: (id) => set({ userId: id }),
  setIsInMeeting: (value) => set({ isInMeeting: value }),

  addParticipant: (participant) =>
    set((state) => {
      const newParticipants = new Map(state.participants);
      newParticipants.set(participant.id, participant);
      return { participants: newParticipants };
    }),

  removeParticipant: (id) =>
    set((state) => {
      const newParticipants = new Map(state.participants);
      newParticipants.delete(id);
      return { participants: newParticipants };
    }),

  updateParticipant: (id, updates) =>
    set((state) => {
      const newParticipants = new Map(state.participants);
      const participant = newParticipants.get(id);
      if (participant) {
        newParticipants.set(id, { ...participant, ...updates });
      }
      return { participants: newParticipants };
    }),

  toggleAudio: () => set((state) => ({ isAudioEnabled: !state.isAudioEnabled })),
  toggleVideo: () => set((state) => ({ isVideoEnabled: !state.isVideoEnabled })),
  setIsScreenSharing: (value) => set({ isScreenSharing: value }),

  setViewMode: (mode) => set({ viewMode: mode }),
  toggleChat: () => set((state) => ({ isChatOpen: !state.isChatOpen })),
  toggleParticipants: () => set((state) => ({ isParticipantsOpen: !state.isParticipantsOpen })),

  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  clearMessages: () => set({ messages: [] }),

  reset: () => set(initialState),
}));
