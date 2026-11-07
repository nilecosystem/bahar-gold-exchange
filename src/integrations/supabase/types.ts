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
      market: {
        Row: {
          gold_usd_oz: number
          id: number
          sales_open: boolean
          spread_pct: number
          updated_at: string
          usd_rate: number
        }
        Insert: {
          gold_usd_oz: number
          id?: number
          sales_open?: boolean
          spread_pct?: number
          updated_at?: string
          usd_rate: number
        }
        Update: {
          gold_usd_oz?: number
          id?: number
          sales_open?: boolean
          spread_pct?: number
          updated_at?: string
          usd_rate?: number
        }
        Relationships: []
      }
      orders: {
        Row: {
          branch: string
          created_at: string
          handed_over_at: string | null
          id: string
          pickup_code: string
          qty: number
          sku: string
          status: Database["public"]["Enums"]["order_status"]
          total: number
          unit_price: number
          user_id: string
        }
        Insert: {
          branch: string
          created_at?: string
          handed_over_at?: string | null
          id?: string
          pickup_code: string
          qty: number
          sku: string
          status?: Database["public"]["Enums"]["order_status"]
          total: number
          unit_price: number
          user_id: string
        }
        Update: {
          branch?: string
          created_at?: string
          handed_over_at?: string | null
          id?: string
          pickup_code?: string
          qty?: number
          sku?: string
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
          unit_price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_sku_fkey"
            columns: ["sku"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["sku"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          fineness: number
          name_en: string
          name_fa: string
          premium: number
          sku: string
          sort: number
          stock: number
          weight_g: number
        }
        Insert: {
          active?: boolean
          fineness?: number
          name_en: string
          name_fa: string
          premium?: number
          sku: string
          sort?: number
          stock?: number
          weight_g: number
        }
        Update: {
          active?: boolean
          fineness?: number
          name_en?: string
          name_fa?: string
          premium?: number
          sku?: string
          sort?: number
          stock?: number
          weight_g?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          card_number: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          kyc_note: string | null
          kyc_status: Database["public"]["Enums"]["kyc_status"]
          mobile: string | null
          national_id: string | null
          updated_at: string
        }
        Insert: {
          card_number?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          kyc_note?: string | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"]
          mobile?: string | null
          national_id?: string | null
          updated_at?: string
        }
        Update: {
          card_number?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          kyc_note?: string | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"]
          mobile?: string | null
          national_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tickets: {
        Row: {
          created_at: string
          id: string
          message: string
          reply: string | null
          status: string
          subject: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          reply?: string | null
          status?: string
          subject: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          reply?: string | null
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_prices: {
        Args: never
        Returns: {
          buy_price: number
          name_en: string
          name_fa: string
          sales_open: boolean
          sell_price: number
          sku: string
          stock: number
          updated_at: string
          weight_g: number
        }[]
      }
      hand_over: { Args: { _code: string; _order: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_order: {
        Args: { _branch: string; _qty: number; _sku: string }
        Returns: string
      }
      valid_card: { Args: { v: string }; Returns: boolean }
      valid_national_id: { Args: { v: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
      kyc_status: "none" | "pending" | "approved" | "rejected"
      order_status:
        | "pending_payment"
        | "paid"
        | "ready"
        | "handed_over"
        | "cancelled"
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
      app_role: ["admin", "user"],
      kyc_status: ["none", "pending", "approved", "rejected"],
      order_status: [
        "pending_payment",
        "paid",
        "ready",
        "handed_over",
        "cancelled",
      ],
    },
  },
} as const
