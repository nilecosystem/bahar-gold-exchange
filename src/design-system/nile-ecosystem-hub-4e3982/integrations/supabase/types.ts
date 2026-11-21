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
      academy_messages: {
        Row: {
          created_at: string
          id: string
          parts: Json
          role: string
          thread_id: string
          ui_message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          parts?: Json
          role: string
          thread_id: string
          ui_message_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          parts?: Json
          role?: string
          thread_id?: string
          ui_message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "academy_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_threads: {
        Row: {
          created_at: string
          id: string
          lesson_slug: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          lesson_slug: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          lesson_slug?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          body: string
          category: string
          created_at: string
          created_by: string | null
          id: string
          published: boolean
          published_at: string | null
          title: string
          updated_at: string
        }
        Insert: {
          body: string
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          published?: boolean
          published_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          published?: boolean
          published_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      assets: {
        Row: {
          coingecko_id: string | null
          confirmations: number | null
          contract_address: string | null
          created_at: string
          decimals: number | null
          deposit_enabled: boolean
          enabled: boolean
          id: string
          min_deposit: number | null
          name: string
          network_code: string | null
          notes: string | null
          price_source: string | null
          price_updated_at: string | null
          price_usd: number | null
          symbol: string
          updated_at: string
          withdrawal_enabled: boolean
        }
        Insert: {
          coingecko_id?: string | null
          confirmations?: number | null
          contract_address?: string | null
          created_at?: string
          decimals?: number | null
          deposit_enabled?: boolean
          enabled?: boolean
          id?: string
          min_deposit?: number | null
          name: string
          network_code?: string | null
          notes?: string | null
          price_source?: string | null
          price_updated_at?: string | null
          price_usd?: number | null
          symbol: string
          updated_at?: string
          withdrawal_enabled?: boolean
        }
        Update: {
          coingecko_id?: string | null
          confirmations?: number | null
          contract_address?: string | null
          created_at?: string
          decimals?: number | null
          deposit_enabled?: boolean
          enabled?: boolean
          id?: string
          min_deposit?: number | null
          name?: string
          network_code?: string | null
          notes?: string | null
          price_source?: string | null
          price_updated_at?: string | null
          price_usd?: number | null
          symbol?: string
          updated_at?: string
          withdrawal_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "assets_network_code_fkey"
            columns: ["network_code"]
            isOneToOne: false
            referencedRelation: "networks"
            referencedColumns: ["code"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_table: string
          id: string
          new_data: Json | null
          old_data: Json | null
          seq: number
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_table: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          seq?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_table?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          seq?: never
        }
        Relationships: []
      }
      balance_adjustments: {
        Row: {
          amount_units: number
          asset_id: string
          balance_after: number | null
          balance_before: number | null
          bucket: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          reason: string
          reference: string | null
          requested_by: string
          status: string
          user_id: string
        }
        Insert: {
          amount_units: number
          asset_id: string
          balance_after?: number | null
          balance_before?: number | null
          bucket: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          reason: string
          reference?: string | null
          requested_by: string
          status?: string
          user_id: string
        }
        Update: {
          amount_units?: number
          asset_id?: string
          balance_after?: number | null
          balance_before?: number | null
          bucket?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          reason?: string
          reference?: string | null
          requested_by?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_adjustments_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          subject: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          subject?: string
        }
        Relationships: []
      }
      deposits: {
        Row: {
          asset_id: string
          confirmations: number | null
          created_at: string
          declared_amount_units: number
          id: string
          network_code: string | null
          position_id: string
          receiving_address: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          tx_hash: string
          user_id: string
          verified_amount_units: number | null
        }
        Insert: {
          asset_id: string
          confirmations?: number | null
          created_at?: string
          declared_amount_units: number
          id?: string
          network_code?: string | null
          position_id: string
          receiving_address: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          tx_hash: string
          user_id: string
          verified_amount_units?: number | null
        }
        Update: {
          asset_id?: string
          confirmations?: number | null
          created_at?: string
          declared_amount_units?: number
          id?: string
          network_code?: string | null
          position_id?: string
          receiving_address?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          tx_hash?: string
          user_id?: string
          verified_amount_units?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "deposits_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "investment_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_accruals: {
        Row: {
          accrual_date: string
          amount_units: number
          annual_rate_percent: number
          created_at: string
          id: string
          position_id: string
          principal_units: number
          user_id: string
        }
        Insert: {
          accrual_date: string
          amount_units: number
          annual_rate_percent: number
          created_at?: string
          id?: string
          position_id: string
          principal_units: number
          user_id: string
        }
        Update: {
          accrual_date?: string
          amount_units?: number
          annual_rate_percent?: number
          created_at?: string
          id?: string
          position_id?: string
          principal_units?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "investment_accruals_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "investment_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_plans: {
        Row: {
          annual_rate_percent: number | null
          asset_id: string | null
          bonus_percent: number | null
          capacity: number | null
          category: string
          created_at: string
          duration_days: number | null
          early_cancellation_terms: string | null
          eligible_asset_ids: string[]
          enabled: boolean
          group_label: string | null
          id: string
          lock_principal: boolean
          max_amount_usd: number | null
          min_amount_units: number | null
          min_amount_usd: number | null
          min_usd_equivalent: number | null
          name: string
          nile_multiplier: number | null
          notice_hours: number
          rate_basis: string | null
          sort_order: number
          terms: string | null
          updated_at: string
          withdrawal_window_days: number | null
        }
        Insert: {
          annual_rate_percent?: number | null
          asset_id?: string | null
          bonus_percent?: number | null
          capacity?: number | null
          category: string
          created_at?: string
          duration_days?: number | null
          early_cancellation_terms?: string | null
          eligible_asset_ids?: string[]
          enabled?: boolean
          group_label?: string | null
          id?: string
          lock_principal?: boolean
          max_amount_usd?: number | null
          min_amount_units?: number | null
          min_amount_usd?: number | null
          min_usd_equivalent?: number | null
          name: string
          nile_multiplier?: number | null
          notice_hours?: number
          rate_basis?: string | null
          sort_order?: number
          terms?: string | null
          updated_at?: string
          withdrawal_window_days?: number | null
        }
        Update: {
          annual_rate_percent?: number | null
          asset_id?: string | null
          bonus_percent?: number | null
          capacity?: number | null
          category?: string
          created_at?: string
          duration_days?: number | null
          early_cancellation_terms?: string | null
          eligible_asset_ids?: string[]
          enabled?: boolean
          group_label?: string | null
          id?: string
          lock_principal?: boolean
          max_amount_usd?: number | null
          min_amount_units?: number | null
          min_amount_usd?: number | null
          min_usd_equivalent?: number | null
          name?: string
          nile_multiplier?: number | null
          notice_hours?: number
          rate_basis?: string | null
          sort_order?: number
          terms?: string | null
          updated_at?: string
          withdrawal_window_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "investment_plans_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_positions: {
        Row: {
          amount_units: number
          amount_usd: number | null
          annual_rate_percent: number
          asset_id: string
          closed_at: string | null
          created_at: string
          id: string
          is_referral_reward: boolean
          maturity_at: string | null
          maturity_notice_sent_at: string | null
          plan_id: string
          price_at: string | null
          price_source: string | null
          price_usd: number | null
          started_at: string | null
          status: string
          terms_snapshot: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_units: number
          amount_usd?: number | null
          annual_rate_percent: number
          asset_id: string
          closed_at?: string | null
          created_at?: string
          id?: string
          is_referral_reward?: boolean
          maturity_at?: string | null
          maturity_notice_sent_at?: string | null
          plan_id: string
          price_at?: string | null
          price_source?: string | null
          price_usd?: number | null
          started_at?: string | null
          status?: string
          terms_snapshot: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_units?: number
          amount_usd?: number | null
          annual_rate_percent?: number
          asset_id?: string
          closed_at?: string | null
          created_at?: string
          id?: string
          is_referral_reward?: boolean
          maturity_at?: string | null
          maturity_notice_sent_at?: string | null
          plan_id?: string
          price_at?: string | null
          price_source?: string | null
          price_usd?: number | null
          started_at?: string | null
          status?: string
          terms_snapshot?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "investment_positions_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "investment_positions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "investment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_entries: {
        Row: {
          amount_units: number
          asset_id: string
          balance_after: number
          bucket: string
          created_at: string
          created_by: string | null
          entry_type: string
          id: string
          idempotency_key: string
          position_id: string | null
          reference: string | null
          seq: number
          user_id: string
        }
        Insert: {
          amount_units: number
          asset_id: string
          balance_after: number
          bucket: string
          created_at?: string
          created_by?: string | null
          entry_type: string
          id?: string
          idempotency_key: string
          position_id?: string | null
          reference?: string | null
          seq?: number
          user_id: string
        }
        Update: {
          amount_units?: number
          asset_id?: string
          balance_after?: number
          bucket?: string
          created_at?: string
          created_by?: string | null
          entry_type?: string
          id?: string
          idempotency_key?: string
          position_id?: string | null
          reference?: string | null
          seq?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "investment_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      networks: {
        Row: {
          chain_id: string | null
          code: string
          enabled: boolean
          explorer_url: string | null
          kind: string
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          chain_id?: string | null
          code: string
          enabled?: boolean
          explorer_url?: string | null
          kind?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          chain_id?: string | null
          code?: string
          enabled?: boolean
          explorer_url?: string | null
          kind?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      presale_phases: {
        Row: {
          accepted_assets: string[]
          allocation_tokens: number
          created_at: string
          ends_at: string | null
          id: string
          max_purchase_usd: number | null
          min_purchase_usd: number | null
          name: string
          price_usd: number
          sold_tokens: number
          sort_order: number
          starts_at: string | null
          status: string
          updated_at: string
          vesting_summary: string | null
        }
        Insert: {
          accepted_assets?: string[]
          allocation_tokens: number
          created_at?: string
          ends_at?: string | null
          id?: string
          max_purchase_usd?: number | null
          min_purchase_usd?: number | null
          name: string
          price_usd: number
          sold_tokens?: number
          sort_order?: number
          starts_at?: string | null
          status?: string
          updated_at?: string
          vesting_summary?: string | null
        }
        Update: {
          accepted_assets?: string[]
          allocation_tokens?: number
          created_at?: string
          ends_at?: string | null
          id?: string
          max_purchase_usd?: number | null
          min_purchase_usd?: number | null
          name?: string
          price_usd?: number
          sold_tokens?: number
          sort_order?: number
          starts_at?: string | null
          status?: string
          updated_at?: string
          vesting_summary?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_status: string
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          kyc_status: string
          preferred_language: string
          referral_code: string
          updated_at: string
        }
        Insert: {
          account_status?: string
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          kyc_status?: string
          preferred_language?: string
          referral_code?: string
          updated_at?: string
        }
        Update: {
          account_status?: string
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          kyc_status?: string
          preferred_language?: string
          referral_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      receiving_addresses: {
        Row: {
          active: boolean
          address: string
          asset_id: string
          created_at: string
          created_by: string | null
          id: string
          label: string | null
          memo: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          address: string
          asset_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          memo?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          address?: string
          asset_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          memo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "receiving_addresses_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_levels: {
        Row: {
          enabled: boolean
          level: number
          reward_percent: number | null
          updated_at: string
        }
        Insert: {
          enabled?: boolean
          level: number
          reward_percent?: number | null
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          level?: number
          reward_percent?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      referral_ranks: {
        Row: {
          benefits: string | null
          id: string
          min_direct_referrals: number | null
          min_team_size: number | null
          min_team_volume_usd: number | null
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          benefits?: string | null
          id?: string
          min_direct_referrals?: number | null
          min_team_size?: number | null
          min_team_volume_usd?: number | null
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          benefits?: string | null
          id?: string
          min_direct_referrals?: number | null
          min_team_size?: number | null
          min_team_volume_usd?: number | null
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      referral_rewards: {
        Row: {
          asset_id: string
          base_amount_units: number
          beneficiary_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          deposit_id: string
          id: string
          level: number
          position_id: string | null
          reward_percent: number
          reward_units: number
          source_user_id: string
          status: string
          void_reason: string | null
        }
        Insert: {
          asset_id: string
          base_amount_units: number
          beneficiary_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          deposit_id: string
          id?: string
          level: number
          position_id?: string | null
          reward_percent: number
          reward_units: number
          source_user_id: string
          status?: string
          void_reason?: string | null
        }
        Update: {
          asset_id?: string
          base_amount_units?: number
          beneficiary_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          deposit_id?: string
          id?: string
          level?: number
          position_id?: string | null
          reward_percent?: number
          reward_units?: number
          source_user_id?: string
          status?: string
          void_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_rewards_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_rewards_deposit_id_fkey"
            columns: ["deposit_id"]
            isOneToOne: false
            referencedRelation: "deposits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_rewards_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "investment_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          flag_reason: string | null
          referrer_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          flag_reason?: string | null
          referrer_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          flag_reason?: string | null
          referrer_id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          escalated: boolean
          id: string
          priority: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          escalated?: boolean
          id?: string
          priority?: string
          status?: string
          subject: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          escalated?: boolean
          id?: string
          priority?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ticket_messages: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          is_staff: boolean
          ticket_id: string
        }
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          id?: string
          is_staff?: boolean
          ticket_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_staff?: boolean
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      token_allocations: {
        Row: {
          created_at: string
          description: string | null
          id: string
          label: string
          percent: number
          sort_order: number
          updated_at: string
          vesting_summary: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          label: string
          percent: number
          sort_order?: number
          updated_at?: string
          vesting_summary?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          percent?: number
          sort_order?: number
          updated_at?: string
          vesting_summary?: string | null
        }
        Relationships: []
      }
      token_contracts: {
        Row: {
          address: string
          created_at: string
          id: string
          network_code: string
          verification_note: string | null
          verified: boolean
          verified_at: string | null
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          network_code: string
          verification_note?: string | null
          verified?: boolean
          verified_at?: string | null
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          network_code?: string
          verification_note?: string | null
          verified?: boolean
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "token_contracts_network_code_fkey"
            columns: ["network_code"]
            isOneToOne: false
            referencedRelation: "networks"
            referencedColumns: ["code"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          amount_units: number
          asset_id: string
          available_at: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          destination_address: string
          id: string
          is_early: boolean
          kind: string
          memo: string | null
          position_id: string | null
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          tx_hash: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_units: number
          asset_id: string
          available_at: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          destination_address: string
          id?: string
          is_early?: boolean
          kind: string
          memo?: string | null
          position_id?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          tx_hash?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_units?: number
          asset_id?: string
          available_at?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          destination_address?: string
          id?: string
          is_early?: boolean
          kind?: string
          memo?: string | null
          position_id?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          tx_hash?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawals_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "withdrawals_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "investment_positions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_finance: { Args: { _user: string }; Returns: boolean }
      cancel_pending_position: {
        Args: { _position_id: string }
        Returns: undefined
      }
      cancel_withdrawal: { Args: { _id: string }; Returns: undefined }
      claim_referral: { Args: { _code: string }; Returns: boolean }
      complete_withdrawal: {
        Args: { _id: string; _tx_hash: string }
        Returns: undefined
      }
      confirm_deposit: {
        Args: {
          _confirmations: number
          _deposit_id: string
          _note: string
          _verified_amount: number
        }
        Returns: undefined
      }
      credit_referral_reward: { Args: { _id: string }; Returns: string }
      decide_balance_adjustment: {
        Args: { _approve: boolean; _id: string; _note: string }
        Returns: undefined
      }
      get_deposit_address: {
        Args: { _position_id: string }
        Returns: {
          address: string
          asset_symbol: string
          memo: string
          min_confirmations: number
          network_code: string
          network_name: string
        }[]
      }
      grant_founder_role: {
        Args: { _confirmed: string; _email: string; _user_id: string }
        Returns: undefined
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_finance: { Args: { _user: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      ledger_balance: {
        Args: { _asset: string; _bucket: string; _user: string }
        Returns: number
      }
      mask_name: { Args: { _name: string }; Returns: string }
      my_direct_referrals: {
        Args: never
        Returns: {
          invested: boolean
          joined_at: string
          name: string
          status: string
        }[]
      }
      my_referral_stats: { Args: never; Returns: Json }
      plan_capacity_used: {
        Args: never
        Returns: {
          plan_id: string
          used: number
        }[]
      }
      plan_effective_rate: {
        Args: { _bonus: number; _mult: number; _rate: number }
        Returns: number
      }
      post_ledger: {
        Args: {
          _actor: string
          _amount: number
          _asset: string
          _bucket: string
          _key: string
          _position: string
          _ref: string
          _type: string
          _user: string
        }
        Returns: string
      }
      publish_tokenomics: { Args: { _publish: boolean }; Returns: undefined }
      referral_leaderboard: {
        Args: never
        Returns: {
          direct_referrals: number
          name: string
        }[]
      }
      referral_upline: {
        Args: { _user: string }
        Returns: {
          ancestor_id: string
          level: number
        }[]
      }
      reject_deposit: {
        Args: { _deposit_id: string; _reason: string }
        Returns: undefined
      }
      request_balance_adjustment: {
        Args: {
          _amount: number
          _asset: string
          _bucket: string
          _reason: string
          _reference: string
          _user: string
        }
        Returns: string
      }
      request_withdrawal: {
        Args: {
          _address: string
          _amount: number
          _asset_id: string
          _kind: string
          _memo: string
          _position_id: string
        }
        Returns: string
      }
      review_withdrawal: {
        Args: { _approve: boolean; _id: string; _reason: string }
        Returns: undefined
      }
      run_daily_accruals: { Args: { _date?: string }; Returns: number }
      set_referral_status: {
        Args: { _reason: string; _status: string; _user: string }
        Returns: undefined
      }
      setting_true: { Args: { _key: string }; Returns: boolean }
      submit_deposit: {
        Args: { _amount: number; _position_id: string; _tx_hash: string }
        Returns: string
      }
      subscribe_to_plan: {
        Args: { _amount: number; _asset_id: string; _plan_id: string }
        Returns: string
      }
      tokenomics_total: { Args: never; Returns: number }
      void_referral_reward: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "admin"
        | "support_manager"
        | "finance_operator"
        | "content_manager"
        | "auditor"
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
      app_role: [
        "super_admin",
        "admin",
        "support_manager",
        "finance_operator",
        "content_manager",
        "auditor",
      ],
    },
  },
} as const
