export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      chat_groups: {
        Row: {
          avatar_url: string | null
          name: string | null
          participant_key: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          name?: string | null
          participant_key: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          avatar_url?: string | null
          name?: string | null
          participant_key?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      collection_follows: {
        Row: {
          categories: string[] | null
          created_at: string
          id: string
          image_path: string | null
          kind: string
          last_checked_at: string | null
          name: string
          ref_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[] | null
          created_at?: string
          id?: string
          image_path?: string | null
          kind: string
          last_checked_at?: string | null
          name: string
          ref_id: string
          user_id: string
        }
        Update: {
          categories?: string[] | null
          created_at?: string
          id?: string
          image_path?: string | null
          kind?: string
          last_checked_at?: string | null
          name?: string
          ref_id?: string
          user_id?: string
        }
        Relationships: []
      }
      curated_collections: {
        Row: {
          accent: string | null
          company_ids: number[] | null
          description: string | null
          keyword_query: string
          name: string
          position: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          company_ids?: number[] | null
          description?: string | null
          keyword_query: string
          name: string
          position?: number
          slug: string
        }
        Update: {
          accent?: string | null
          company_ids?: number[] | null
          description?: string | null
          keyword_query?: string
          name?: string
          position?: number
          slug?: string
        }
        Relationships: []
      }
      dropped_shows: {
        Row: {
          dropped_at: string
          id: string
          tmdb_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dropped_at?: string
          id?: string
          tmdb_id: number
          user_id: string
        }
        Update: {
          dropped_at?: string
          id?: string
          tmdb_id?: number
          user_id?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          added_at: string
          id: string
          media_type: string
          poster_path: string | null
          title: string
          tmdb_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          id?: string
          media_type: string
          poster_path?: string | null
          title: string
          tmdb_id: number
          user_id: string
        }
        Update: {
          added_at?: string
          id?: string
          media_type?: string
          poster_path?: string | null
          title?: string
          tmdb_id?: number
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      friend_group_members: {
        Row: {
          group_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "friend_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      list_saves: {
        Row: {
          created_at: string
          id: string
          list_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          list_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          list_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_saves_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "user_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      media_cache: {
        Row: {
          backdrop_path: string | null
          episode_count_aired: number | null
          genre_ids: number[]
          media_type: string
          next_air_date: string | null
          poster_path: string | null
          release_date: string | null
          series_status: string | null
          title: string | null
          tmdb_id: number
          updated_at: string
          vote_average: number | null
        }
        ComputedFields: never
        Insert: {
          backdrop_path?: string | null
          episode_count_aired?: number | null
          genre_ids?: number[]
          media_type: string
          next_air_date?: string | null
          poster_path?: string | null
          release_date?: string | null
          series_status?: string | null
          title?: string | null
          tmdb_id: number
          updated_at?: string
          vote_average?: number | null
        }
        Update: {
          backdrop_path?: string | null
          episode_count_aired?: number | null
          genre_ids?: number[]
          media_type?: string
          next_air_date?: string | null
          poster_path?: string | null
          release_date?: string | null
          series_status?: string | null
          title?: string | null
          tmdb_id?: number
          updated_at?: string
          vote_average?: number | null
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          created_at: string
          follows: boolean
          moderation: boolean
          new_episodes: boolean
          new_releases: boolean
          recommendations: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follows?: boolean
          moderation?: boolean
          new_episodes?: boolean
          new_releases?: boolean
          recommendations?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          follows?: boolean
          moderation?: boolean
          new_episodes?: boolean
          new_releases?: boolean
          recommendations?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          dedupe_key: string | null
          id: string
          link: string | null
          read: boolean
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          link?: string | null
          read?: boolean
          title: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pending_media_imports: {
        Row: {
          attempts: number
          created_at: string
          episode_number: number
          id: string
          kind: string
          last_error: string | null
          runtime_minutes: number | null
          season_number: number
          source: string
          source_id: string
          title: string | null
          updated_at: string
          user_id: string
          watched_at: string | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          episode_number?: number
          id?: string
          kind: string
          last_error?: string | null
          runtime_minutes?: number | null
          season_number?: number
          source: string
          source_id: string
          title?: string | null
          updated_at?: string
          user_id: string
          watched_at?: string | null
          year?: number | null
        }
        Update: {
          attempts?: number
          created_at?: string
          episode_number?: number
          id?: string
          kind?: string
          last_error?: string | null
          runtime_minutes?: number | null
          season_number?: number
          source?: string
          source_id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
          watched_at?: string | null
          year?: number | null
        }
        Relationships: []
      }
      profile_reports: {
        Row: {
          action_taken: string | null
          admin_notes: string | null
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_user_id: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_user_id: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: string
        }
        Update: {
          action_taken?: string | null
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_user_id?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banner_url: string | null
          bio: string | null
          country_code: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          username: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          country_code?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
          username?: string | null
          visibility?: string
        }
        Update: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          country_code?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          username?: string | null
          visibility?: string
        }
        Relationships: []
      }
      recommendation_dismissals: {
        Row: {
          created_at: string
          id: string
          media_type: string
          tmdb_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_type: string
          tmdb_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          media_type?: string
          tmdb_id?: number
          user_id?: string
        }
        Relationships: []
      }
      recommendation_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id: string
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "recommendation_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_participants: {
        Row: {
          hidden_at: string | null
          id: string
          last_read_at: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          hidden_at?: string | null
          id?: string
          last_read_at?: string
          thread_id: string
          user_id: string
        }
        Update: {
          hidden_at?: string | null
          id?: string
          last_read_at?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_participants_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "recommendation_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_threads: {
        Row: {
          created_at: string
          created_by: string
          id: string
          last_message_at: string
          media_type: string
          participant_key: string
          poster_path: string | null
          title: string
          tmdb_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          last_message_at?: string
          media_type: string
          participant_key: string
          poster_path?: string | null
          title: string
          tmdb_id: number
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          last_message_at?: string
          media_type?: string
          participant_key?: string
          poster_path?: string | null
          title?: string
          tmdb_id?: number
        }
        Relationships: []
      }
      rewatches: {
        Row: {
          created_at: string
          episodes_count: number
          id: string
          media_type: string
          minutes: number
          poster_path: string | null
          season_number: number | null
          title: string | null
          tmdb_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          episodes_count?: number
          id?: string
          media_type: string
          minutes?: number
          poster_path?: string | null
          season_number?: number | null
          title?: string | null
          tmdb_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          episodes_count?: number
          id?: string
          media_type?: string
          minutes?: number
          poster_path?: string | null
          season_number?: number | null
          title?: string | null
          tmdb_id?: number
          user_id?: string
        }
        Relationships: []
      }
      trend_events: {
        Row: {
          country_code: string | null
          created_at: string
          id: string
          kind: string
          media_type: string
          tmdb_id: number
          user_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          id?: string
          kind: string
          media_type: string
          tmdb_id: number
          user_id: string
          weight: number
        }
        Update: {
          country_code?: string | null
          created_at?: string
          id?: string
          kind?: string
          media_type?: string
          tmdb_id?: number
          user_id?: string
          weight?: number
        }
        Relationships: []
      }
      user_list_items: {
        Row: {
          added_at: string
          id: string
          list_id: string
          media_type: string
          poster_path: string | null
          title: string
          tmdb_id: number
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          id?: string
          list_id: string
          media_type: string
          poster_path?: string | null
          title: string
          tmdb_id: number
        }
        Update: {
          added_at?: string
          id?: string
          list_id?: string
          media_type?: string
          poster_path?: string | null
          title?: string
          tmdb_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "user_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      user_lists: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_ratings: {
        Row: {
          created_at: string
          id: string
          media_type: string
          poster_path: string | null
          rating: number
          title: string | null
          tmdb_id: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_type: string
          poster_path?: string | null
          rating: number
          title?: string | null
          tmdb_id: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          media_type?: string
          poster_path?: string | null
          rating?: number
          title?: string | null
          tmdb_id?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      watched_episodes: {
        Row: {
          episode_name: string | null
          episode_number: number
          id: string
          runtime_minutes: number | null
          season_number: number
          tmdb_id: number
          user_id: string
          watched_at: string
        }
        ComputedFields: never
        Insert: {
          episode_name?: string | null
          episode_number: number
          id?: string
          runtime_minutes?: number | null
          season_number: number
          tmdb_id: number
          user_id: string
          watched_at?: string
        }
        Update: {
          episode_name?: string | null
          episode_number?: number
          id?: string
          runtime_minutes?: number | null
          season_number?: number
          tmdb_id?: number
          user_id?: string
          watched_at?: string
        }
        Relationships: []
      }
      watched_movies: {
        Row: {
          id: string
          runtime_minutes: number | null
          title: string | null
          tmdb_id: number
          user_id: string
          watched_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          runtime_minutes?: number | null
          title?: string | null
          tmdb_id: number
          user_id: string
          watched_at?: string
        }
        Update: {
          id?: string
          runtime_minutes?: number | null
          title?: string | null
          tmdb_id?: number
          user_id?: string
          watched_at?: string
        }
        Relationships: []
      }
      watchlist: {
        Row: {
          added_at: string
          backdrop_path: string | null
          first_air_date: string | null
          id: string
          media_type: string
          poster_path: string | null
          series_name: string
          status: string | null
          tmdb_id: number
          user_id: string
          vote_average: number | null
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          backdrop_path?: string | null
          first_air_date?: string | null
          id?: string
          media_type?: string
          poster_path?: string | null
          series_name: string
          status?: string | null
          tmdb_id: number
          user_id: string
          vote_average?: number | null
        }
        Update: {
          added_at?: string
          backdrop_path?: string | null
          first_air_date?: string | null
          id?: string
          media_type?: string
          poster_path?: string | null
          series_name?: string
          status?: string | null
          tmdb_id?: number
          user_id?: string
          vote_average?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_profile: { Args: { _owner: string }; Returns: boolean }
      get_cowatch_scores: {
        Args: { _media_type: string }
        Returns: {
          peers: number
          tmdb_id: number
        }[]
      }
      get_follow_counts: {
        Args: { _user_id: string }
        Returns: {
          followers_count: number
          following_count: number
        }[]
      }
      get_follower_ids: {
        Args: { _user_id: string }
        Returns: {
          user_id: string
        }[]
      }
      get_following_ids: {
        Args: { _user_id: string }
        Returns: {
          user_id: string
        }[]
      }
      get_trending_scores: {
        Args: { _country: string; _limit?: number; _media_type: string }
        Returns: {
          score: number
          tmdb_id: number
          users: number
        }[]
      }
      get_user_watch_totals: {
        Args: { _user_id: string }
        Returns: {
          episode_minutes: number
          movie_minutes: number
          total_episodes: number
          total_movies: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_follower: {
        Args: { _follower: string; _following: string }
        Returns: boolean
      }
      user_thread_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
