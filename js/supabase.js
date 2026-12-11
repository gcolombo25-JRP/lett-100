// ============================================================================
// 꾹꾹 100자문 — Supabase 전용 스키마(lett_100) 클라이언트
// 환경변수(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) 미설정 시 localStorage 폴백
// ============================================================================

import { createClient } from '@supabase/supabase-js';

export const SUPABASE_SCHEMA = 'lett_100';
const PLAYER_ID_STORAGE_KEY = 'lett100_player_id_v1';

const supabaseUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_SUPABASE_URL || '').trim()
    : '';
const supabaseAnonKey =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
    : '';

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        db: { schema: SUPABASE_SCHEMA },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

export function isSupabaseConfigured() {
  return supabase !== null;
}

export function getOrCreatePlayerId() {
  try {
    const existing = window.localStorage.getItem(PLAYER_ID_STORAGE_KEY);
    if (existing && existing.length >= 8 && existing.length <= 80) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(PLAYER_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `guest_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export async function syncProgressToCloud(codexState, bestScore = 0) {
  if (!supabase) return null;
  try {
    const playerId = getOrCreatePlayerId();
    const { data, error } = await supabase
      .from('player_progress')
      .upsert(
        {
          player_id: playerId,
          unlocked_slots: codexState.unlockedSlots || [],
          completed_phrases: codexState.completedPhrases || [],
          today_date: codexState.todayDate || '',
          today_rounds: codexState.todayRounds || 0,
          best_score: Math.max(0, bestScore || 0),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'player_id' }
      )
      .select()
      .maybeSingle();

    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function saveGameRecordToCloud({
  mode,
  score,
  elapsedSec,
  mistakes,
  brainAge,
  title,
  unlockedCount,
}) {
  if (!supabase) return null;
  try {
    const playerId = getOrCreatePlayerId();
    const { data, error } = await supabase
      .from('game_records')
      .insert({
        player_id: playerId,
        mode,
        score,
        elapsed_sec: elapsedSec,
        mistakes,
        brain_age: brainAge,
        title,
        unlocked_count: unlockedCount,
      })
      .select()
      .maybeSingle();

    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchCloudProgress() {
  if (!supabase) return null;
  try {
    const playerId = getOrCreatePlayerId();
    const { data, error } = await supabase
      .from('player_progress')
      .select('unlocked_slots, completed_phrases, today_date, today_rounds, best_score')
      .eq('player_id', playerId)
      .maybeSingle();

    if (error || !data) return null;
    return data;
  } catch {
    return null;
  }
}
