import type { EvidenceItem } from "@gonogo/core";

export type ChannelState = {
    idea: string;
    evidence: EvidenceItem[];
    rootTs: string; 
    decided: boolean;
};

const store = new Map<string, ChannelState>();

export function setState(channelId: string, state: ChannelState): void {
    store.set(channelId, state);
}

export function getState(channelId: string): ChannelState | undefined {
    return store.get(channelId);
}

export function clearState(channelId: string): void {
    store.delete(channelId);
}
