export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      daily_progress: {
        Row: {
          correct_answers: number;
          goal_completed: boolean;
          goal_target: number;
          practice_date: string;
          questions_answered: number;
          sessions_completed: number;
          time_spent_seconds: number;
          updated_at: string;
          user_id: string;
          xp_earned: number;
        };
        Insert: {
          correct_answers?: number;
          goal_completed?: boolean;
          goal_target?: number;
          practice_date: string;
          questions_answered?: number;
          sessions_completed?: number;
          time_spent_seconds?: number;
          updated_at?: string;
          user_id: string;
          xp_earned?: number;
        };
        Update: {
          correct_answers?: number;
          goal_completed?: boolean;
          goal_target?: number;
          practice_date?: string;
          questions_answered?: number;
          sessions_completed?: number;
          time_spent_seconds?: number;
          updated_at?: string;
          user_id?: string;
          xp_earned?: number;
        };
        Relationships: [];
      };
      fact_mastery: {
        Row: {
          attempts: number;
          avg_time_ms: number;
          best_time_ms: number | null;
          correct_count: number;
          difficulty_weight: number;
          factor_a: number;
          factor_b: number;
          last_practiced_at: string;
          mastery_level: number;
          streak: number;
          user_id: string;
          wrong_count: number;
        };
        Insert: {
          attempts?: number;
          avg_time_ms?: number;
          best_time_ms?: number | null;
          correct_count?: number;
          difficulty_weight?: number;
          factor_a: number;
          factor_b: number;
          last_practiced_at?: string;
          mastery_level?: number;
          streak?: number;
          user_id: string;
          wrong_count?: number;
        };
        Update: {
          attempts?: number;
          avg_time_ms?: number;
          best_time_ms?: number | null;
          correct_count?: number;
          difficulty_weight?: number;
          factor_a?: number;
          factor_b?: number;
          last_practiced_at?: string;
          mastery_level?: number;
          streak?: number;
          user_id?: string;
          wrong_count?: number;
        };
        Relationships: [];
      };
      practice_sessions: {
        Row: {
          accuracy_pct: number;
          avg_response_ms: number;
          best_combo: number;
          completed_at: string;
          correct_count: number;
          duration_seconds: number;
          id: string;
          mode: string;
          practice_date: string;
          questions_total: number;
          selected_tables: number[];
          user_id: string;
          wrong_count: number;
          xp_earned: number;
        };
        Insert: {
          accuracy_pct: number;
          avg_response_ms?: number;
          best_combo?: number;
          completed_at?: string;
          correct_count: number;
          duration_seconds?: number;
          id?: string;
          mode: string;
          practice_date: string;
          questions_total: number;
          selected_tables?: number[];
          user_id: string;
          wrong_count: number;
          xp_earned?: number;
        };
        Update: {
          accuracy_pct?: number;
          avg_response_ms?: number;
          best_combo?: number;
          completed_at?: string;
          correct_count?: number;
          duration_seconds?: number;
          id?: string;
          mode?: string;
          practice_date?: string;
          questions_total?: number;
          selected_tables?: number[];
          user_id?: string;
          wrong_count?: number;
          xp_earned?: number;
        };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          avatar_url: string | null;
          best_streak: number;
          best_time_attack_score: number;
          created_at: string;
          current_streak: number;
          daily_goal_questions: number;
          display_name: string | null;
          last_practice_date: string | null;
          max_multiplier: number;
          selected_tables: number[];
          sound_enabled: boolean;
          total_xp: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          avatar_url?: string | null;
          best_streak?: number;
          best_time_attack_score?: number;
          created_at?: string;
          current_streak?: number;
          daily_goal_questions?: number;
          display_name?: string | null;
          last_practice_date?: string | null;
          max_multiplier?: number;
          selected_tables?: number[];
          sound_enabled?: boolean;
          total_xp?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          avatar_url?: string | null;
          best_streak?: number;
          best_time_attack_score?: number;
          created_at?: string;
          current_streak?: number;
          daily_goal_questions?: number;
          display_name?: string | null;
          last_practice_date?: string | null;
          max_multiplier?: number;
          selected_tables?: number[];
          sound_enabled?: boolean;
          total_xp?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
