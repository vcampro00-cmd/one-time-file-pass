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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_code_files: {
        Row: {
          code_id: string
          file_id: string
        }
        ComputedFields: never
        Insert: {
          code_id: string
          file_id: string
        }
        Update: {
          code_id?: string
          file_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_code_files_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "access_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_code_files_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "files"
            referencedColumns: ["id"]
          },
        ]
      }
      access_codes: {
        Row: {
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          model: string | null
          owner_id: string
          reseller: boolean
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          model?: string | null
          owner_id?: string
          reseller?: boolean
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          model?: string | null
          owner_id?: string
          reseller?: boolean
          used_at?: string | null
        }
        Relationships: []
      }
      code_purchases: {
        Row: {
          code: string
          code_id: string
          created_at: string
          environment: string
          expires_at: string
          reseller: boolean
          session_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          code_id: string
          created_at?: string
          environment: string
          expires_at: string
          reseller?: boolean
          session_id: string
        }
        Update: {
          code?: string
          code_id?: string
          created_at?: string
          environment?: string
          expires_at?: string
          reseller?: boolean
          session_id?: string
        }
        Relationships: []
      }
      customer_steps: {
        Row: {
          dns: boolean
          files: boolean
          id: boolean
          link: boolean
          warranty: boolean
        }
        ComputedFields: never
        Insert: {
          dns?: boolean
          files?: boolean
          id?: boolean
          link?: boolean
          warranty?: boolean
        }
        Update: {
          dns?: boolean
          files?: boolean
          id?: boolean
          link?: boolean
          warranty?: boolean
        }
        Relationships: []
      }
      devices: {
        Row: {
          access_code_id: string | null
          app_name: string | null
          app_version: string | null
          bundle_id: string | null
          cancelled_at: string | null
          created_at: string
          customer_phone: string | null
          id: string
          installed_at: string | null
          installer_model: string | null
          ios_version: string | null
          ipa_path: string | null
          label: string | null
          product: string | null
          ready_at: string | null
          reseller: boolean
          reseller_id: string | null
          serial: string | null
          token: string
          udid: string
        }
        ComputedFields: never
        Insert: {
          access_code_id?: string | null
          app_name?: string | null
          app_version?: string | null
          bundle_id?: string | null
          cancelled_at?: string | null
          created_at?: string
          customer_phone?: string | null
          id?: string
          installed_at?: string | null
          installer_model?: string | null
          ios_version?: string | null
          ipa_path?: string | null
          label?: string | null
          product?: string | null
          ready_at?: string | null
          reseller?: boolean
          reseller_id?: string | null
          serial?: string | null
          token: string
          udid: string
        }
        Update: {
          access_code_id?: string | null
          app_name?: string | null
          app_version?: string | null
          bundle_id?: string | null
          cancelled_at?: string | null
          created_at?: string
          customer_phone?: string | null
          id?: string
          installed_at?: string | null
          installer_model?: string | null
          ios_version?: string | null
          ipa_path?: string | null
          label?: string | null
          product?: string | null
          ready_at?: string | null
          reseller?: boolean
          reseller_id?: string | null
          serial?: string | null
          token?: string
          udid?: string
        }
        Relationships: [
          {
            foreignKeyName: "devices_access_code_id_fkey"
            columns: ["access_code_id"]
            isOneToOne: false
            referencedRelation: "access_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devices_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      download_operators: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      files: {
        Row: {
          created_at: string
          id: string
          model: string
          name: string
          owner_id: string
          size: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          model?: string
          name: string
          owner_id?: string
          size?: number
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          model?: string
          name?: string
          owner_id?: string
          size?: number
          storage_path?: string
        }
        Relationships: []
      }
      license_operators: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      reseller_certificate_purchases: {
        Row: {
          amount: number
          created_at: string
          environment: string
          link_token: string
          model: string
          reseller_id: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          environment: string
          link_token: string
          model: string
          reseller_id?: string | null
          session_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          environment?: string
          link_token?: string
          model?: string
          reseller_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_certificate_purchases_link_token_fkey"
            columns: ["link_token"]
            isOneToOne: false
            referencedRelation: "reseller_links"
            referencedColumns: ["token"]
          },
          {
            foreignKeyName: "reseller_certificate_purchases_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_credit_purchases: {
        Row: {
          created_at: string
          credits: number
          reseller_id: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits: number
          reseller_id?: string | null
          session_id: string
        }
        Update: {
          created_at?: string
          credits?: number
          reseller_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_credit_purchases_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_links: {
        Row: {
          created_at: string
          device_udid: string | null
          expires_at: string
          label: string | null
          model: string | null
          reissued: boolean
          replaced_by: string | null
          reseller_id: string
          short_code: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_udid?: string | null
          expires_at: string
          label?: string | null
          model?: string | null
          reissued?: boolean
          replaced_by?: string | null
          reseller_id: string
          short_code: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          device_udid?: string | null
          expires_at?: string
          label?: string | null
          model?: string | null
          reissued?: boolean
          replaced_by?: string | null
          reseller_id?: string
          short_code?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reseller_links_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_prices: {
        Row: {
          amount: number
          model: string
          reseller_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          model: string
          reseller_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          model?: string
          reseller_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_prices_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_sessions: {
        Row: {
          created_at: string
          expires_at: string
          reseller_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          reseller_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          reseller_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_sessions_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      resellers: {
        Row: {
          access_key_hash: string
          active: boolean
          created_at: string
          credits: number
          id: string
          name: string
          password_hash: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          access_key_hash: string
          active?: boolean
          created_at?: string
          credits?: number
          id?: string
          name: string
          password_hash?: string | null
          username?: string | null
        }
        Update: {
          access_key_hash?: string
          active?: boolean
          created_at?: string
          credits?: number
          id?: string
          name?: string
          password_hash?: string | null
          username?: string | null
        }
        Relationships: []
      }
      vcampro_license_payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          environment: string
          license_id: string
          plan: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          environment: string
          license_id: string
          plan: string
          session_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          environment?: string
          license_id?: string
          plan?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vcampro_license_payments_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "vcampro_licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      vcampro_licenses: {
        Row: {
          code: string
          created_at: string
          customer_label: string
          environment: string
          expires_at: string
          id: string
          owner_id: string
          revoked: boolean
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          customer_label?: string
          environment: string
          expires_at: string
          id?: string
          owner_id: string
          revoked?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          customer_label?: string
          environment?: string
          expires_at?: string
          id?: string
          owner_id?: string
          revoked?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_reseller_credits: {
        Args: { _qty: number; _reseller: string; _session: string }
        Returns: boolean
      }
      certify_reseller_device: {
        Args: {
          p_device_token: string
          p_ios: string
          p_link: string
          p_product: string
          p_serial: string
          p_udid: string
        }
        Returns: string
      }
      consume_reseller_credit: {
        Args: {
          _expires: string
          _key_hash: string
          _label: string
          _token: string
        }
        Returns: number
      }
      consume_reseller_credit_for:
        | {
            Args: {
              _expires: string
              _label: string
              _reseller: string
              _token: string
            }
            Returns: number
          }
        | {
            Args: {
              _expires: string
              _label: string
              _reseller: string
              _short_code: string
              _token: string
            }
            Returns: number
          }
      fulfill_reseller_certificate: {
        Args: {
          p_amount: number
          p_env: string
          p_label: string
          p_model: string
          p_reseller: string
          p_session: string
          p_short_code: string
          p_token: string
        }
        Returns: Json
      }
      fulfill_vcampro_license: {
        Args: {
          p_code: string
          p_env: string
          p_license?: string
          p_plan: string
          p_session: string
        }
        Returns: Json
      }
      reissue_reseller_link: {
        Args: {
          p_expires: string
          p_new_short_code: string
          p_reseller: string
          p_short_code: string
          p_token: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
