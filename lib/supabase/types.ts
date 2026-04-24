/**
 * Supabase Database 型定義
 *
 * このファイルは Supabase CLI で自動生成することを推奨します:
 *   npx supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/supabase/database.types.ts
 *
 * 生成したら、このファイルを削除して database.types.ts に置き換えてください。
 * 今は暫定的に手動で定義しています。
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// テーマの initial_prompt JSONB 構造
export type InitialPrompt = {
  pitch: string;
  starter_prompt: string;
  tips: string[];
};

// 選択肢の weights JSONB 構造
export type ChoiceWeights = {
  A_C: number;
  S_O: number;
  M_R: number;
  F_L: number;
};

export interface Database {
  public: {
    Tables: {
      types: {
        Row: {
          id: string;
          code: string;
          kanji: string;
          title: string;
          description: string;
          axis_ac: number;
          axis_so: number;
          axis_mr: number;
          axis_fl: number;
          color_hex: string;
          sort_order: number;
        };
        Insert: Database['public']['Tables']['types']['Row'];
        Update: Partial<Database['public']['Tables']['types']['Row']>;
        Relationships: [];
      };
      themes: {
        Row: {
          id: string;
          title: string;
          category: 'efficiency' | 'sns' | 'learning' | 'team';
          description: string;
          tags: string[];
          difficulty: number;
          difficulty_label: string;
          estimated_hours: number;
          tech_stack_summary: string;
          best_for_types: string[];
          match_reason: Json;
          initial_prompt: InitialPrompt;
          is_active: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['themes']['Row'], 'created_at' | 'is_active'> & {
          is_active?: boolean;
        };
        Update: Partial<Database['public']['Tables']['themes']['Row']>;
        Relationships: [];
      };
      questions: {
        Row: {
          id: number;
          text: string;
          hint: string | null;
          question_type: 'single_choice' | 'free_text';
          is_required: boolean;
          axis_focus: string[] | null;
        };
        Insert: Database['public']['Tables']['questions']['Row'];
        Update: Partial<Database['public']['Tables']['questions']['Row']>;
        Relationships: [];
      };
      choices: {
        Row: {
          id: string;
          question_id: number;
          label: string;
          example: string | null;
          weights: ChoiceWeights;
          sort_order: number;
        };
        Insert: Database['public']['Tables']['choices']['Row'];
        Update: Partial<Database['public']['Tables']['choices']['Row']>;
        Relationships: [];
      };
      sessions: {
        Row: {
          id: string;
          nickname: string | null;
          fingerprint: string | null;
          user_agent: string | null;
          started_at: string;
          completed_at: string | null;
        };
        Insert: Partial<Database['public']['Tables']['sessions']['Row']>;
        Update: Partial<Database['public']['Tables']['sessions']['Row']>;
        Relationships: [];
      };
      answers: {
        Row: {
          id: number;
          session_id: string;
          question_id: number;
          choice_id: string | null;
          free_text: string | null;
          answered_at: string;
        };
        Insert: Omit<Database['public']['Tables']['answers']['Row'], 'id' | 'answered_at'>;
        Update: Partial<Database['public']['Tables']['answers']['Row']>;
        Relationships: [];
      };
      results: {
        Row: {
          id: string;
          session_id: string;
          type_id: string;
          nickname: string | null;
          axis_scores: ChoiceWeights;
          score_vector: Record<string, number>;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['results']['Row'], 'id' | 'created_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['results']['Row']>;
        Relationships: [];
      };
      result_themes: {
        Row: {
          id: number;
          result_id: string;
          theme_id: string;
          category: string;
          rank: number;
          is_step1: boolean;
          score: number;
        };
        Insert: Omit<Database['public']['Tables']['result_themes']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['result_themes']['Row']>;
        Relationships: [];
      };
      voices: {
        Row: {
          id: number;
          result_id: string | null;
          nickname: string | null;
          type_id: string | null;
          text: string;
          satisfaction: number | null;
          is_hidden: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['voices']['Row'], 'id' | 'created_at' | 'is_hidden'> & {
          is_hidden?: boolean;
        };
        Update: Partial<Database['public']['Tables']['voices']['Row']>;
        Relationships: [];
      };
    };
    Views: {
      v_type_distribution: {
        Row: {
          id: string;
          kanji: string;
          title: string;
          sort_order: number;
          count: number;
          percentage: number;
        };
        Relationships: [];
      };
      v_theme_rankings: {
        Row: {
          id: string;
          title: string;
          category: string;
          difficulty_label: string;
          recommended_count: number;
          unique_users: number;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
