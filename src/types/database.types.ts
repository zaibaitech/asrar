// =====================================================
// ASRĀR EVERYDAY - GENERATED DATABASE TYPES
// =====================================================
// This file contains auto-generated types from Supabase
// 
// To regenerate these types, run:
// npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.types.ts
// 
// For now, this contains manual types matching our schema
// =====================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          user_id: string
          full_name: string | null
          date_of_birth: string | null
          location_name: string | null
          latitude: number | null
          longitude: number | null
          timezone: string
          preferred_language: string
          avatar_url: string | null
          metadata: Json
          profile_completed: boolean
          profile_completion_percentage: number
          created_at: string
          updated_at: string
          last_seen_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          full_name?: string | null
          date_of_birth?: string | null
          location_name?: string | null
          latitude?: number | null
          longitude?: number | null
          timezone?: string
          preferred_language?: string
          avatar_url?: string | null
          metadata?: Json
          profile_completed?: boolean
          profile_completion_percentage?: number
          created_at?: string
          updated_at?: string
          last_seen_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          full_name?: string | null
          date_of_birth?: string | null
          location_name?: string | null
          latitude?: number | null
          longitude?: number | null
          timezone?: string
          preferred_language?: string
          avatar_url?: string | null
          metadata?: Json
          profile_completed?: boolean
          profile_completion_percentage?: number
          created_at?: string
          updated_at?: string
          last_seen_at?: string | null
        }
      }
      saved_family_profiles: {
        Row: {
          id: string
          user_id: string
          label: string
          person_name: string | null
          mother_name: string | null
          date_of_birth: string | null
          relationship: string | null
          consent_given_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          label: string
          person_name?: string | null
          mother_name?: string | null
          date_of_birth?: string | null
          relationship?: string | null
          consent_given_at: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          label?: string
          person_name?: string | null
          mother_name?: string | null
          date_of_birth?: string | null
          relationship?: string | null
          updated_at?: string
        }
      }
      /** Read-only for users (no client write policies); written by the service role. */
      user_entitlements: {
        Row: {
          user_id: string
          plan: 'free' | 'plus'
          plus_expires_at: string | null
          updated_at: string
        }
        Insert: {
          user_id: string
          plan?: 'free' | 'plus'
          plus_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          plan?: 'free' | 'plus'
          plus_expires_at?: string | null
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      update_user_last_seen: {
        Args: {
          user_uuid: string
        }
        Returns: void
      }
      get_avatar_path: {
        Args: {
          user_uuid: string
          filename: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
