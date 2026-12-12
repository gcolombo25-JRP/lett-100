// ============================================================================
// 톡톡 100자문 — Supabase 전용 스키마(lett_100) 클라이언트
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

export async function syncProgressToCloud(codexState, stageLevel = 1) {
  if (!supabase) return null;
  try {
    const playerId = getOrCreatePlayerId();
    const { data, error } = await supabase
      .from('player_progress')
      .upsert(
        {
          player_id: playerId,
          nickname: (codexState.nickname || '선비').slice(0, 12),
          unlocked_slots: codexState.unlockedSlots || [],
          completed_phrases: codexState.completedPhrases || [],
          today_date: codexState.todayDate || '',
          today_rounds: Math.max(0, codexState.todayRounds || 0),
          total_score: Math.max(0, codexState.totalScore || 0),
          best_score: Math.max(0, codexState.bestScore || 0),
          first_visit_date: codexState.firstVisitDate || '',
          last_visit_date: codexState.lastVisitDate || '',
          visit_days: Math.max(1, codexState.visitDays || 1),
          visit_count: Math.max(1, codexState.visitCount || 1),
          total_games: Math.max(0, codexState.totalGames || 0),
          total_play_sec: Math.max(0, codexState.totalPlaySec || 0),
          total_correct: Math.max(0, codexState.totalCorrect || 0),
          total_mistakes: Math.max(0, codexState.totalMistakes || 0),
          stage_level: Math.max(1, Math.min(50, stageLevel || 1)),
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
  nickname,
  stageLevel,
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
        nickname: (nickname || '선비').slice(0, 12),
        stage_level: Math.max(1, Math.min(50, stageLevel || 1)),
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

export async function logVisitToCloud({
  nickname,
  visitDay,
  stageLevel,
  unlockedCount,
  isFirstVisit,
}) {
  if (!supabase) return null;
  try {
    const playerId = getOrCreatePlayerId();
    const referrer = typeof document !== 'undefined' ? (document.referrer || '').slice(0, 200) : '';
    const userAgent = typeof navigator !== 'undefined' ? (navigator.userAgent || '').slice(0, 240) : '';
    const viewport =
      typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '';

    const { data, error } = await supabase
      .from('visit_logs')
      .insert({
        player_id: playerId,
        nickname: (nickname || '선비').slice(0, 12),
        visit_day: Math.max(1, visitDay || 1),
        stage_level: Math.max(1, Math.min(50, stageLevel || 1)),
        unlocked_count: Math.max(0, Math.min(5000, unlockedCount || 0)),
        is_first_visit: Boolean(isFirstVisit),
        referrer,
        user_agent: userAgent,
        viewport,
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
      .select(
        'nickname, unlocked_slots, completed_phrases, today_date, today_rounds, total_score, best_score, first_visit_date, last_visit_date, visit_days, visit_count, total_games, total_play_sec, total_correct, total_mistakes, stage_level'
      )
      .eq('player_id', playerId)
      .maybeSingle();

    if (error || !data) return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchVisitorStats() {
  if (!supabase) {
    return { configured: false };
  }
  try {
    const kstOffsetMs = 9 * 60 * 60 * 1000;
    const toKstDate = (iso) =>
      new Date(new Date(iso).getTime() + kstOffsetMs).toISOString().slice(0, 10);
    const toKstTime = (iso) =>
      new Date(new Date(iso).getTime() + kstOffsetMs).toISOString().slice(11, 16);
    const todayKst = new Date(Date.now() + kstOffsetMs).toISOString().slice(0, 10);

    const [visitsRes, playersRes, gamesRes] = await Promise.all([
      supabase
        .from('visit_logs')
        .select('player_id, nickname, visit_day, stage_level, unlocked_count, is_first_visit, viewport, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('player_progress')
        .select('player_id, nickname, today_date, today_rounds, visit_days, visit_count, total_games, best_score, unlocked_slots, last_visit_date, updated_at')
        .order('updated_at', { ascending: false })
        .limit(200),
      supabase
        .from('game_records')
        .select('player_id, nickname, score, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);

    if (visitsRes.error) {
      return { configured: true, error: visitsRes.error.message };
    }

    const visits = visitsRes.data || [];
    const players = playersRes.data || [];
    const games = gamesRes.data || [];

    const todayVisits = visits.filter((v) => v.created_at && toKstDate(v.created_at) === todayKst);
    const todayUniqueIds = new Set(todayVisits.map((v) => v.player_id));
    const todayNewCount = todayVisits.filter((v) => v.is_first_visit).length;
    const todayGamesCount = games.filter((g) => g.created_at && toKstDate(g.created_at) === todayKst).length;

    const todayPlayers = players
      .filter((p) => p.today_date === todayKst || p.last_visit_date === todayKst)
      .slice(0, 30)
      .map((p) => ({
        nickname: p.nickname || '선비',
        todayRounds: p.today_rounds || 0,
        totalGames: p.total_games || 0,
        bestScore: p.best_score || 0,
        visitCount: p.visit_count || 1,
        unlockedCount: Array.isArray(p.unlocked_slots) ? p.unlocked_slots.length : 0,
      }));

    const recentVisits = visits.slice(0, 30).map((v) => ({
      dateKst: v.created_at ? toKstDate(v.created_at) : '',
      timeKst: v.created_at ? toKstTime(v.created_at) : '',
      nickname: v.nickname || '선비',
      visitDay: v.visit_day || 1,
      unlockedCount: v.unlocked_count || 0,
      isFirst: Boolean(v.is_first_visit),
      viewport: v.viewport || '-',
    }));

    return {
      configured: true,
      todayKst,
      summary: {
        todayUniqueVisitors: todayUniqueIds.size,
        todayNewVisitors: todayNewCount,
        todayVisitEvents: todayVisits.length,
        todayGamesCompleted: todayGamesCount,
        totalPlayers: players.length,
      },
      todayPlayers,
      recentVisits,
    };
  } catch (err) {
    return { configured: true, error: err?.message || '통계 조회 실패' };
  }
}
