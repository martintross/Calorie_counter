// AI meal recognition.
//
// For now this returns a fixed example so the photo flow can be tried end to end. When Supabase is set up,
// this calls a Supabase Edge Function that sends the photo to Claude and returns foods and portions;
// the Anthropic API key stays on the server and never ships in the app.

export const AI_IS_SIMULATED = true;

export async function analyzeMealPhoto(_uri: string): Promise<{ fid: string; qty: number }[]> {
  await new Promise((r) => setTimeout(r, 1200));
  return [{ fid: 'egg', qty: 1 }, { fid: 'avocado', qty: 0.5 }, { fid: 'sweetpotato', qty: 1 }, { fid: 'broccoli', qty: 0.5 }];
}
