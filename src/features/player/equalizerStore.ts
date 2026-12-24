import { create } from 'zustand';

import { getSetting, setSetting } from '@/core/db/libraryRepo';
import MusicLibrary from '../../../modules/music-library';

import { getAudioSessionId, setChannelMix, setOutputGain } from './audioEngine';

export type OutputId = 'speaker' | 'headset' | 'usb' | 'bluetooth';

export type EqProfile = {
  enabled: boolean;
  preset: string;
  bands: number[];
  bassBoost: number;
  surround: number;
  preamp: number;
  volume: number;
  mono: boolean;
  balance: number;
};

export const EQ_PRESETS: { id: string; label: string; curve: number[] }[] = [
  { id: 'flat', label: 'Flat', curve: [0, 0, 0, 0, 0] },
  { id: 'bass', label: 'Bass', curve: [600, 400, 100, 0, 0] },
  { id: 'treble', label: 'Treble', curve: [0, 0, 100, 400, 600] },
  { id: 'rock', label: 'Rock', curve: [400, 200, -100, 200, 400] },
  { id: 'pop', label: 'Pop', curve: [-100, 200, 400, 200, -100] },
  { id: 'jazz', label: 'Jazz', curve: [300, 100, -100, 100, 300] },
  { id: 'classical', label: 'Classical', curve: [400, 200, 0, 200, 300] },
  { id: 'vocal', label: 'Vocal', curve: [-200, 0, 400, 300, 0] },
  { id: 'dance', label: 'Dance', curve: [500, 300, 0, 200, 400] },
  { id: 'electronic', label: 'Electronic', curve: [400, 200, 0, 100, 500] },
  { id: 'custom', label: 'Custom', curve: [0, 0, 0, 0, 0] },
];

const DEFAULT_PROFILE: EqProfile = {
  enabled: false,
  preset: 'flat',
  bands: [0, 0, 0, 0, 0],
  bassBoost: 0,
  surround: 0,
  preamp: 0,
  volume: 100,
  mono: false,
  balance: 0,
};

type OutputInfo = { id: OutputId; name: string; connected?: boolean };

type EqualizerState = {
  ready: boolean;
  outputs: OutputInfo[];
  activeOutput: OutputId;
  editingOutput: OutputId;
  profiles: Record<string, EqProfile>;
  bandCount: number;
  minLevel: number;
  maxLevel: number;
  centers: number[];
  hydrate: () => Promise<void>;
  refreshOutputs: () => void;
  selectOutput: (id: OutputId) => void;
  updateProfile: (patch: Partial<EqProfile>) => void;
  applyPreset: (presetId: string) => void;
  syncEngine: () => void;
};

function profileFor(profiles: Record<string, EqProfile>, id: string): EqProfile {
  return profiles[id] ?? DEFAULT_PROFILE;
}

function fitBands(curve: number[], count: number): number[] {
  if (count <= 0) return curve;
  if (curve.length === count) return curve;
  return Array.from({ length: count }, (_, index) => {
    const position = count === 1 ? 0 : (index / (count - 1)) * (curve.length - 1);
    const left = Math.floor(position);
    const right = Math.min(curve.length - 1, left + 1);
    const mix = position - left;
    return Math.round(curve[left] * (1 - mix) + curve[right] * mix);
  });
}

async function persist(state: Pick<EqualizerState, 'profiles' | 'editingOutput'>) {
  await setSetting('equalizer', JSON.stringify({ profiles: state.profiles, editingOutput: state.editingOutput }));
}

function applyNative(profile: EqProfile) {
  const volume = profile.enabled ? profile.volume / 100 : 1;
  const cut = profile.enabled && profile.preamp < 0 ? 10 ** (profile.preamp / 2000) : 1;
  setOutputGain(volume * cut);
  setChannelMix(profile.enabled, profile.mono, profile.balance);
  MusicLibrary?.applyEqualizer?.(
    JSON.stringify({
      enabled: profile.enabled,
      bands: profile.bands,
      bassBoost: profile.bassBoost,
      surround: profile.surround,
      preamp: Math.max(0, profile.preamp),
    }),
  );
}

export const useEqualizerStore = create<EqualizerState>((set, get) => ({
  ready: false,
  outputs: [{ id: 'speaker', name: 'Built-in speaker' }],
  activeOutput: 'speaker',
  editingOutput: 'speaker',
  profiles: { speaker: DEFAULT_PROFILE },
  bandCount: 5,
  minLevel: -1500,
  maxLevel: 1500,
  centers: [60, 230, 910, 3600, 14000],
  hydrate: async () => {
    try {
      const raw = await getSetting('equalizer');
      if (raw) {
        const parsed = JSON.parse(raw) as { profiles?: Record<string, EqProfile>; editingOutput?: OutputId };
        set({
          profiles: { speaker: DEFAULT_PROFILE, ...parsed.profiles },
          editingOutput: parsed.editingOutput ?? 'speaker',
        });
      }
    } catch {
      // Keep the default flat profile when saved equalizer data is unreadable.
    }
    get().refreshOutputs();
    get().syncEngine();
    set({ ready: true });
  },
  refreshOutputs: () => {
    try {
      const parsed = JSON.parse(MusicLibrary?.getAudioOutputs?.() ?? '{}') as
        | OutputInfo[]
        | { outputs?: OutputInfo[]; active?: OutputId };
      const outputs = Array.isArray(parsed) ? parsed : (parsed.outputs ?? []);
      if (outputs.length > 0) {
        const active = Array.isArray(parsed) ? (outputs[outputs.length - 1]?.id ?? 'speaker') : (parsed.active ?? 'speaker');
        set({ outputs, activeOutput: active });
      }
    } catch {
      // Keep the last known outputs.
    }
  },
  selectOutput: (id) => {
    set({ editingOutput: id });
    void persist(get());
    if (id === get().activeOutput) {
      get().syncEngine();
    }
  },
  updateProfile: (patch) => {
    const id = get().editingOutput;
    const current = profileFor(get().profiles, id);
    const next = { ...current, ...patch, preset: patch.preset ?? (patch.bands ? 'custom' : current.preset) };
    const profiles = { ...get().profiles, [id]: next };
    set({ profiles });
    void persist({ profiles, editingOutput: id });
    if (id === get().activeOutput) {
      applyNative(next);
    }
  },
  applyPreset: (presetId) => {
    const preset = EQ_PRESETS.find((item) => item.id === presetId) ?? EQ_PRESETS[0];
    const bands = fitBands(preset.curve, get().bandCount);
    get().updateProfile({ preset: preset.id, bands });
  },
  syncEngine: () => {
    get().refreshOutputs();
    const sessionId = getAudioSessionId();
    if (sessionId > 0) {
      try {
        const info = JSON.parse(MusicLibrary?.attachEqualizer?.(sessionId) ?? '{"ready":false}') as {
          ready?: boolean;
          minLevel?: number;
          maxLevel?: number;
          bands?: { centerHz: number; level: number }[];
        };
        if (info.ready && info.bands) {
          set({
            bandCount: info.bands.length,
            minLevel: info.minLevel ?? -1500,
            maxLevel: info.maxLevel ?? 1500,
            centers: info.bands.map((band) => band.centerHz),
          });
        }
      } catch {
        // Equalizer stays off until the audio session is ready.
      }
    }
    const state = get();
    applyNative(profileFor(state.profiles, state.activeOutput));
  },
}));

export function currentEqProfile(): EqProfile {
  const state = useEqualizerStore.getState();
  return profileFor(state.profiles, state.editingOutput);
}
