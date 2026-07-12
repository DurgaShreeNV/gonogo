export function extractJsonArray<T>(raw: string): T[] | null {
    const match = raw.match(/\[[\s\S]*\]/);
    const candidate = match ? match[0] : raw;
    try {
        const parsed = JSON.parse(candidate);
        return Array.isArray(parsed) ? (parsed as T[]) : null;
    } catch {
        return null;
    }
}

export function extractJsonObject<T>(raw: string): T | null {
    const match = raw.match(/\{[\s\S]*\}/);
    const candidate = match ? match[0] : raw;
    try {
        return JSON.parse(candidate) as T;
    } catch {
        return null;
    }
}
