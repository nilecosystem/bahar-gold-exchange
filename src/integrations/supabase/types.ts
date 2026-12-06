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
      categories: {
        Row: {
          active: boolean
          created_at: string
          description_en: string | null
          description_fa: string | null
          id: string
          image_url: string | null
          name_en: string
          name_fa: string
          sort: number
          storefront_group: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description_en?: string | null
          description_fa?: string | null
          id?: string
          image_url?: string | null
          name_en: string
          name_fa: string
          sort?: number
          storefront_group?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description_en?: string | null
          description_fa?: string | null
          id?: string
          image_url?: string | null
          name_en?: string
          name_fa?: string
          sort?: number
          storefront_group?: string
        }
        Relationships: []
      }
      commerce_audit: {
        Row: {
          actor: string | null
          changes: NonNullable<Json>
          created_at: string
          entity: string
          entity_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          changes: NonNullable<Json>
          created_at?: string
          entity: string
          entity_id: string
          id?: string
        }
        Update: {
          actor?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          entity?: string
          entity_id?: string
          id?: string
        }
        Relationships: []
      }
      commerce_settings: {
        Row: {
          currencies: string[]
          id: number
          updated_at: string
          usd_only: boolean
          whatsapp_url: string
        }
        ComputedFields: never
        Insert: {
          currencies?: string[]
          id?: number
          updated_at?: string
          usd_only?: boolean
          whatsapp_url?: string
        }
        Update: {
          currencies?: string[]
          id?: number
          updated_at?: string
          usd_only?: boolean
          whatsapp_url?: string
        }
        Relationships: []
      }
      compliance_items: {
        Row: {
          decided_at: string | null
          decided_by: string | null
          evidence_url: string | null
          id: string
          key: string
          notes: string | null
          required: boolean
          sort: number
          status: string
          title_en: string
          title_fa: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string | null
          decided_by?: string | null
          evidence_url?: string | null
          id?: string
          key: string
          notes?: string | null
          required?: boolean
          sort?: number
          status?: string
          title_en: string
          title_fa: string
          updated_at?: string
        }
        Update: {
          decided_at?: string | null
          decided_by?: string | null
          evidence_url?: string | null
          id?: string
          key?: string
          notes?: string | null
          required?: boolean
          sort?: number
          status?: string
          title_en?: string
          title_fa?: string
          updated_at?: string
        }
        Relationships: []
      }
      crypto_assets: {
        Row: {
          chain: string | null
          contract: string | null
          enabled: boolean
          name: string
          open24h: number | null
          price_quote_basis: string | null
          price_usd: number | null
          sort: number
          symbol: string
          updated_at: string | null
          vol_usd: number | null
        }
        ComputedFields: never
        Insert: {
          chain?: string | null
          contract?: string | null
          enabled?: boolean
          name?: string
          open24h?: number | null
          price_quote_basis?: string | null
          price_usd?: number | null
          sort?: number
          symbol: string
          updated_at?: string | null
          vol_usd?: number | null
        }
        Update: {
          chain?: string | null
          contract?: string | null
          enabled?: boolean
          name?: string
          open24h?: number | null
          price_quote_basis?: string | null
          price_usd?: number | null
          sort?: number
          symbol?: string
          updated_at?: string | null
          vol_usd?: number | null
        }
        Relationships: []
      }
      crypto_network_assets: {
        Row: {
          asset: string
          contract_address: string | null
          decimals: number | null
          enabled: boolean
          id: string
          is_native: boolean
          is_stable_usd: boolean
          network_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset: string
          contract_address?: string | null
          decimals?: number | null
          enabled?: boolean
          id?: string
          is_native?: boolean
          is_stable_usd?: boolean
          network_id: string
          updated_at?: string
        }
        Update: {
          asset?: string
          contract_address?: string | null
          decimals?: number | null
          enabled?: boolean
          id?: string
          is_native?: boolean
          is_stable_usd?: boolean
          network_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crypto_network_assets_network_id_fkey"
            columns: ["network_id"]
            isOneToOne: false
            referencedRelation: "crypto_networks"
            referencedColumns: ["id"]
          },
        ]
      }
      crypto_networks: {
        Row: {
          enabled: boolean
          explorer_tx_url: string | null
          family: string
          id: string
          min_confirmations: number
          name: string
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          explorer_tx_url?: string | null
          family: string
          id: string
          min_confirmations?: number
          name: string
          sort?: number
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          explorer_tx_url?: string | null
          family?: string
          id?: string
          min_confirmations?: number
          name?: string
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      crypto_orders: {
        Row: {
          amount_due: number | null
          amount_usd: number
          coin_qty: number
          completed_at: string | null
          created_at: string
          id: string
          method_id: string
          pay_currency: string | null
          pay_to_details: string | null
          payout_reference: string | null
          price_usd: number
          receipt_path: string | null
          receipt_reference: string | null
          receive_wallet: string
          status: string
          symbol: string
          tx_hash: string | null
          user_id: string
          verification_reference: string | null
          verified_amount: number | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_due?: number | null
          amount_usd: number
          coin_qty: number
          completed_at?: string | null
          created_at?: string
          id?: string
          method_id: string
          pay_currency?: string | null
          pay_to_details?: string | null
          payout_reference?: string | null
          price_usd: number
          receipt_path?: string | null
          receipt_reference?: string | null
          receive_wallet: string
          status?: string
          symbol: string
          tx_hash?: string | null
          user_id: string
          verification_reference?: string | null
          verified_amount?: number | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount_due?: number | null
          amount_usd?: number
          coin_qty?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          method_id?: string
          pay_currency?: string | null
          pay_to_details?: string | null
          payout_reference?: string | null
          price_usd?: number
          receipt_path?: string | null
          receipt_reference?: string | null
          receive_wallet?: string
          status?: string
          symbol?: string
          tx_hash?: string | null
          user_id?: string
          verification_reference?: string | null
          verified_amount?: number | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      crypto_sells: {
        Row: {
          admin_note: string | null
          bank_ref: string | null
          coin_qty: number
          completed_at: string | null
          created_at: string
          deposit_address: string | null
          id: string
          network: string
          payout_bank: string | null
          payout_toman: number
          price_usd: number
          receipt_path: string | null
          receipt_reference: string | null
          sheba: string
          status: string
          symbol: string
          tx_hash: string | null
          updated_at: string
          user_id: string
          verification_reference: string | null
          verified_amount: number | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          bank_ref?: string | null
          coin_qty: number
          completed_at?: string | null
          created_at?: string
          deposit_address?: string | null
          id?: string
          network: string
          payout_bank?: string | null
          payout_toman: number
          price_usd: number
          receipt_path?: string | null
          receipt_reference?: string | null
          sheba: string
          status?: string
          symbol: string
          tx_hash?: string | null
          updated_at?: string
          user_id: string
          verification_reference?: string | null
          verified_amount?: number | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          admin_note?: string | null
          bank_ref?: string | null
          coin_qty?: number
          completed_at?: string | null
          created_at?: string
          deposit_address?: string | null
          id?: string
          network?: string
          payout_bank?: string | null
          payout_toman?: number
          price_usd?: number
          receipt_path?: string | null
          receipt_reference?: string | null
          sheba?: string
          status?: string
          symbol?: string
          tx_hash?: string | null
          updated_at?: string
          user_id?: string
          verification_reference?: string | null
          verified_amount?: number | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      currency_quotes: {
        Row: {
          quoted_at: string
          source: string
          symbol: string
          units_per_usd: number
        }
        ComputedFields: never
        Insert: {
          quoted_at: string
          source: string
          symbol: string
          units_per_usd: number
        }
        Update: {
          quoted_at?: string
          source?: string
          symbol?: string
          units_per_usd?: number
        }
        Relationships: []
      }
      delivery_zones: {
        Row: {
          capital_max: number
          capital_min: number
          other_max: number
          other_min: number
          province: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          capital_max?: number
          capital_min?: number
          other_max?: number
          other_min?: number
          province: string
          sort?: number
        }
        Update: {
          capital_max?: number
          capital_min?: number
          other_max?: number
          other_min?: number
          province?: string
          sort?: number
        }
        Relationships: []
      }
      dev_requests: {
        Row: {
          admin_note: string | null
          budget_usd: number | null
          contact: string
          created_at: string
          details: string
          id: string
          network: string | null
          quote_usd: number | null
          service_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          budget_usd?: number | null
          contact: string
          created_at?: string
          details: string
          id?: string
          network?: string | null
          quote_usd?: number | null
          service_id: string
          status?: string
          user_id?: string
        }
        Update: {
          admin_note?: string | null
          budget_usd?: number | null
          contact?: string
          created_at?: string
          details?: string
          id?: string
          network?: string | null
          quote_usd?: number | null
          service_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dev_requests_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "dev_services"
            referencedColumns: ["id"]
          },
        ]
      }
      dev_services: {
        Row: {
          active: boolean
          description_en: string | null
          description_fa: string | null
          eta_days: string | null
          id: string
          kind: string
          name_en: string
          name_fa: string
          price_from_usd: number | null
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          description_en?: string | null
          description_fa?: string | null
          eta_days?: string | null
          id: string
          kind?: string
          name_en: string
          name_fa: string
          price_from_usd?: number | null
          sort?: number
        }
        Update: {
          active?: boolean
          description_en?: string | null
          description_fa?: string | null
          eta_days?: string | null
          id?: string
          kind?: string
          name_en?: string
          name_fa?: string
          price_from_usd?: number | null
          sort?: number
        }
        Relationships: []
      }
      geo_rules: {
        Row: {
          continent: string
          country_code: string
          id: string
          legal_approved: boolean
          legal_approved_at: string | null
          legal_reference: string | null
          note: string | null
          sale_enabled: boolean
          sort: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          continent: string
          country_code: string
          id?: string
          legal_approved?: boolean
          legal_approved_at?: string | null
          legal_reference?: string | null
          note?: string | null
          sale_enabled?: boolean
          sort?: number
          status?: string
          updated_at?: string
        }
        Update: {
          continent?: string
          country_code?: string
          id?: string
          legal_approved?: boolean
          legal_approved_at?: string | null
          legal_reference?: string | null
          note?: string | null
          sale_enabled?: boolean
          sort?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      gift_card_regions: {
        Row: {
          active: boolean
          code: string
          created_at: string
          name_en: string
          name_fa: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          name_en: string
          name_fa: string
          sort?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          name_en?: string
          name_fa?: string
          sort?: number
        }
        Relationships: []
      }
      invest_plans: {
        Row: {
          active: boolean
          apy_pct: number | null
          apy_updated_at: string | null
          asset: string
          created_at: string
          id: string
          image_url: string | null
          kind: string
          lock_days: number
          logo_url: string | null
          min_amount: number | null
          name_en: string
          name_fa: string
          note_en: string | null
          note_fa: string | null
          platform: string | null
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          apy_pct?: number | null
          apy_updated_at?: string | null
          asset: string
          created_at?: string
          id?: string
          image_url?: string | null
          kind?: string
          lock_days?: number
          logo_url?: string | null
          min_amount?: number | null
          name_en: string
          name_fa: string
          note_en?: string | null
          note_fa?: string | null
          platform?: string | null
          sort?: number
        }
        Update: {
          active?: boolean
          apy_pct?: number | null
          apy_updated_at?: string | null
          asset?: string
          created_at?: string
          id?: string
          image_url?: string | null
          kind?: string
          lock_days?: number
          logo_url?: string | null
          min_amount?: number | null
          name_en?: string
          name_fa?: string
          note_en?: string | null
          note_fa?: string | null
          platform?: string | null
          sort?: number
        }
        Relationships: []
      }
      invest_requests: {
        Row: {
          admin_note: string | null
          amount: number
          contact: string | null
          created_at: string
          deposit_amount: number | null
          deposit_currency: string | null
          deposit_expected_amount: number | null
          deposit_quote_usd: number | null
          deposit_receipt_path: string | null
          deposit_reference: string | null
          deposit_submitted_at: string | null
          execution_reference: string | null
          id: string
          paid_amount: number | null
          paid_asset: string | null
          paid_at: string | null
          paid_network: string | null
          payment_method_id: string | null
          payment_reference: string | null
          payment_status: string
          plan_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          contact?: string | null
          created_at?: string
          deposit_amount?: number | null
          deposit_currency?: string | null
          deposit_expected_amount?: number | null
          deposit_quote_usd?: number | null
          deposit_receipt_path?: string | null
          deposit_reference?: string | null
          deposit_submitted_at?: string | null
          execution_reference?: string | null
          id?: string
          paid_amount?: number | null
          paid_asset?: string | null
          paid_at?: string | null
          paid_network?: string | null
          payment_method_id?: string | null
          payment_reference?: string | null
          payment_status?: string
          plan_id: string
          status?: string
          user_id?: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          contact?: string | null
          created_at?: string
          deposit_amount?: number | null
          deposit_currency?: string | null
          deposit_expected_amount?: number | null
          deposit_quote_usd?: number | null
          deposit_receipt_path?: string | null
          deposit_reference?: string | null
          deposit_submitted_at?: string | null
          execution_reference?: string | null
          id?: string
          paid_amount?: number | null
          paid_asset?: string | null
          paid_at?: string | null
          paid_network?: string | null
          payment_method_id?: string | null
          payment_reference?: string | null
          payment_status?: string
          plan_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invest_requests_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invest_requests_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "invest_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          buyer_mobile: string | null
          buyer_name: string | null
          buyer_national_id: string | null
          id: string
          issued_at: string
          issued_by: string
          number: string
          order_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_mobile?: string | null
          buyer_name?: string | null
          buyer_national_id?: string | null
          id?: string
          issued_at?: string
          issued_by?: string
          number?: string
          order_id: string
          user_id: string
        }
        Update: {
          buyer_mobile?: string | null
          buyer_name?: string | null
          buyer_national_id?: string | null
          id?: string
          issued_at?: string
          issued_by?: string
          number?: string
          order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_levels: {
        Row: {
          active: boolean
          description_en: string | null
          description_fa: string | null
          level: number
          name_en: string
          name_fa: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          description_en?: string | null
          description_fa?: string | null
          level: number
          name_en: string
          name_fa: string
          sort?: number
        }
        Update: {
          active?: boolean
          description_en?: string | null
          description_fa?: string | null
          level?: number
          name_en?: string
          name_fa?: string
          sort?: number
        }
        Relationships: []
      }
      landing_items: {
        Row: {
          body_en: string | null
          body_fa: string | null
          created_at: string
          href: string | null
          icon: string | null
          id: string
          image_url: string | null
          section: string
          sort: number
          status: string | null
          title_en: string
          title_fa: string
          value_en: string | null
          value_fa: string | null
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          body_en?: string | null
          body_fa?: string | null
          created_at?: string
          href?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          section: string
          sort?: number
          status?: string | null
          title_en?: string
          title_fa?: string
          value_en?: string | null
          value_fa?: string | null
          visible?: boolean
        }
        Update: {
          body_en?: string | null
          body_fa?: string | null
          created_at?: string
          href?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          section?: string
          sort?: number
          status?: string | null
          title_en?: string
          title_fa?: string
          value_en?: string | null
          value_fa?: string | null
          visible?: boolean
        }
        Relationships: []
      }
      landing_sections: {
        Row: {
          key: string
          page: string
          sort: number
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          key: string
          page: string
          sort?: number
          visible?: boolean
        }
        Update: {
          key?: string
          page?: string
          sort?: number
          visible?: boolean
        }
        Relationships: []
      }
      landing_settings: {
        Row: {
          contract_address: string | null
          contract_network: string
          contract_public: boolean
          id: number
          presale_open: boolean
          site_logo_url: string | null
          token_image_url: string | null
          updated_at: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          contract_address?: string | null
          contract_network?: string
          contract_public?: boolean
          id?: number
          presale_open?: boolean
          site_logo_url?: string | null
          token_image_url?: string | null
          updated_at?: string
          youtube_url?: string | null
        }
        Update: {
          contract_address?: string | null
          contract_network?: string
          contract_public?: boolean
          id?: number
          presale_open?: boolean
          site_logo_url?: string | null
          token_image_url?: string | null
          updated_at?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      launch_controls: {
        Row: {
          airdrop_claims_enabled: boolean
          id: number
          presale_sales_enabled: boolean
          token_distribution_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          airdrop_claims_enabled?: boolean
          id?: number
          presale_sales_enabled?: boolean
          token_distribution_enabled?: boolean
          updated_at?: string
        }
        Update: {
          airdrop_claims_enabled?: boolean
          id?: number
          presale_sales_enabled?: boolean
          token_distribution_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      market: {
        Row: {
          announcement_en: string | null
          announcement_fa: string | null
          board: NonNullable<Json>
          gold_usd_oz: number
          id: number
          live_error: string | null
          live_fetched_at: string | null
          live_source: string | null
          price_mode: string
          sales_open: boolean
          spread_pct: number
          updated_at: string
          usd_rate: number
        }
        ComputedFields: never
        Insert: {
          announcement_en?: string | null
          announcement_fa?: string | null
          board?: NonNullable<Json>
          gold_usd_oz: number
          id?: number
          live_error?: string | null
          live_fetched_at?: string | null
          live_source?: string | null
          price_mode?: string
          sales_open?: boolean
          spread_pct?: number
          updated_at?: string
          usd_rate: number
        }
        Update: {
          announcement_en?: string | null
          announcement_fa?: string | null
          board?: NonNullable<Json>
          gold_usd_oz?: number
          id?: number
          live_error?: string | null
          live_fetched_at?: string | null
          live_source?: string | null
          price_mode?: string
          sales_open?: boolean
          spread_pct?: number
          updated_at?: string
          usd_rate?: number
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          footer_group: string
          href: string
          id: string
          label_en: string
          label_fa: string
          location: string
          sort: number
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          footer_group?: string
          href: string
          id?: string
          label_en: string
          label_fa: string
          location?: string
          sort?: number
          visible?: boolean
        }
        Update: {
          footer_group?: string
          href?: string
          id?: string
          label_en?: string
          label_fa?: string
          location?: string
          sort?: number
          visible?: boolean
        }
        Relationships: []
      }
      orders: {
        Row: {
          address: string | null
          amount_usd: number | null
          branch: string
          city: string | null
          created_at: string
          delivery_method: string
          eta_max: number | null
          eta_min: number | null
          handed_over_at: string | null
          id: string
          paid_amount: number | null
          paid_at: string | null
          pay_authority: string | null
          pay_ref: string | null
          payment_method: string | null
          pickup_code: string
          postal_code: string | null
          province: string | null
          qty: number
          reference: string | null
          region: string | null
          ship_name: string | null
          ship_phone: string | null
          shipped_at: string | null
          sku: string
          status: Database["public"]["Enums"]["order_status"]
          total: number
          tracking_code: string | null
          unit_price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          amount_usd?: number | null
          branch: string
          city?: string | null
          created_at?: string
          delivery_method?: string
          eta_max?: number | null
          eta_min?: number | null
          handed_over_at?: string | null
          id?: string
          paid_amount?: number | null
          paid_at?: string | null
          pay_authority?: string | null
          pay_ref?: string | null
          payment_method?: string | null
          pickup_code: string
          postal_code?: string | null
          province?: string | null
          qty: number
          reference?: string | null
          region?: string | null
          ship_name?: string | null
          ship_phone?: string | null
          shipped_at?: string | null
          sku: string
          status?: Database["public"]["Enums"]["order_status"]
          total: number
          tracking_code?: string | null
          unit_price: number
          user_id: string
        }
        Update: {
          address?: string | null
          amount_usd?: number | null
          branch?: string
          city?: string | null
          created_at?: string
          delivery_method?: string
          eta_max?: number | null
          eta_min?: number | null
          handed_over_at?: string | null
          id?: string
          paid_amount?: number | null
          paid_at?: string | null
          pay_authority?: string | null
          pay_ref?: string | null
          payment_method?: string | null
          pickup_code?: string
          postal_code?: string | null
          province?: string | null
          qty?: number
          reference?: string | null
          region?: string | null
          ship_name?: string | null
          ship_phone?: string | null
          shipped_at?: string | null
          sku?: string
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
          tracking_code?: string | null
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
      payment_events: {
        Row: {
          actor: string | null
          created_at: string
          detail: NonNullable<Json>
          event_type: string
          from_status: Database["public"]["Enums"]["payment_status"] | null
          id: number
          payment_id: string | null
          provider_event_id: string | null
          provider_id: string | null
          source: string
          to_status: Database["public"]["Enums"]["payment_status"] | null
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          event_type: string
          from_status?: Database["public"]["Enums"]["payment_status"] | null
          id?: number
          payment_id?: string | null
          provider_event_id?: string | null
          provider_id?: string | null
          source: string
          to_status?: Database["public"]["Enums"]["payment_status"] | null
        }
        Update: {
          actor?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          event_type?: string
          from_status?: Database["public"]["Enums"]["payment_status"] | null
          id?: number
          payment_id?: string | null
          provider_event_id?: string | null
          provider_id?: string | null
          source?: string
          to_status?: Database["public"]["Enums"]["payment_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_gateways: {
        Row: {
          api_key: string | null
          callback_url: string | null
          created_at: string
          enabled: boolean
          id: string
          merchant_id: string | null
          provider: string
          sandbox: boolean
          terminal_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          callback_url?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          merchant_id?: string | null
          provider: string
          sandbox?: boolean
          terminal_id?: string | null
          title: string
        }
        Update: {
          api_key?: string | null
          callback_url?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          merchant_id?: string | null
          provider?: string
          sandbox?: boolean
          terminal_id?: string | null
          title?: string
        }
        Relationships: []
      }
      payment_method_categories: {
        Row: {
          category_id: string
          method_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          method_id: string
        }
        Update: {
          category_id?: string
          method_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_method_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_method_categories_method_id_fkey"
            columns: ["method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          asset: string | null
          bank_details: string | null
          coming_soon: boolean
          confirmations_required: number | null
          currency: string
          description_en: string | null
          description_fa: string | null
          enabled: boolean
          expiry_minutes: number | null
          fee_fixed_usd: number
          fee_percent: number
          id: string
          instructions_en: string | null
          instructions_fa: string | null
          invest_enabled: boolean
          kind: string
          max_amount_usd: number | null
          min_amount_usd: number | null
          min_kyc_level: number
          name_en: string
          name_fa: string
          network: string | null
          provider: string | null
          provider_id: string | null
          recipient_card: string | null
          recipient_name: string | null
          region: string
          requires_license: boolean
          scopes: string[]
          sort: number
          visible: boolean
          wallet_address: string | null
          crypto_method_usable: boolean | null
          invest_method_usable: boolean | null
        }
        ComputedFields: "crypto_method_usable" | "invest_method_usable"
        Insert: {
          asset?: string | null
          bank_details?: string | null
          coming_soon?: boolean
          confirmations_required?: number | null
          currency?: string
          description_en?: string | null
          description_fa?: string | null
          enabled?: boolean
          expiry_minutes?: number | null
          fee_fixed_usd?: number
          fee_percent?: number
          id: string
          instructions_en?: string | null
          instructions_fa?: string | null
          invest_enabled?: boolean
          kind?: string
          max_amount_usd?: number | null
          min_amount_usd?: number | null
          min_kyc_level?: number
          name_en: string
          name_fa: string
          network?: string | null
          provider?: string | null
          provider_id?: string | null
          recipient_card?: string | null
          recipient_name?: string | null
          region?: string
          requires_license?: boolean
          scopes?: string[]
          sort?: number
          visible?: boolean
          wallet_address?: string | null
        }
        Update: {
          asset?: string | null
          bank_details?: string | null
          coming_soon?: boolean
          confirmations_required?: number | null
          currency?: string
          description_en?: string | null
          description_fa?: string | null
          enabled?: boolean
          expiry_minutes?: number | null
          fee_fixed_usd?: number
          fee_percent?: number
          id?: string
          instructions_en?: string | null
          instructions_fa?: string | null
          invest_enabled?: boolean
          kind?: string
          max_amount_usd?: number | null
          min_amount_usd?: number | null
          min_kyc_level?: number
          name_en?: string
          name_fa?: string
          network?: string | null
          provider?: string | null
          provider_id?: string | null
          recipient_card?: string | null
          recipient_name?: string | null
          region?: string
          requires_license?: boolean
          scopes?: string[]
          sort?: number
          visible?: boolean
          wallet_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "payment_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_providers: {
        Row: {
          adapter: string
          config: NonNullable<Json>
          description_en: string | null
          description_fa: string | null
          enabled: boolean
          id: string
          mode: string
          name_en: string
          name_fa: string
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adapter: string
          config?: NonNullable<Json>
          description_en?: string | null
          description_fa?: string | null
          enabled?: boolean
          id: string
          mode?: string
          name_en: string
          name_fa: string
          sort?: number
          updated_at?: string
        }
        Update: {
          adapter?: string
          config?: NonNullable<Json>
          description_en?: string | null
          description_fa?: string | null
          enabled?: boolean
          id?: string
          mode?: string
          name_en?: string
          name_fa?: string
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      payment_settings: {
        Row: {
          customer_note_en: string | null
          customer_note_fa: string | null
          default_expiry_minutes: number
          id: number
          live_payments_allowed: boolean
          max_payments_per_hour: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          customer_note_en?: string | null
          customer_note_fa?: string | null
          default_expiry_minutes?: number
          id?: number
          live_payments_allowed?: boolean
          max_payments_per_hour?: number
          updated_at?: string
        }
        Update: {
          customer_note_en?: string | null
          customer_note_fa?: string | null
          default_expiry_minutes?: number
          id?: number
          live_payments_allowed?: boolean
          max_payments_per_hour?: number
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          adapter: string
          amount_due: number
          amount_usd: number
          asset: string | null
          capture_ref: string | null
          completed_at: string | null
          confirmations: number | null
          contract_address: string | null
          created_at: string
          currency: string
          expires_at: string | null
          failure_reason: string | null
          fee_usd: number
          id: string
          idempotency_key: string
          method_id: string
          mode: string
          network: string | null
          order_id: string
          pay_to_address: string | null
          pay_to_details: string | null
          provider_id: string
          provider_ref: string | null
          quote_rate_usd: number | null
          receipt_path: string | null
          receipt_reference: string | null
          receipt_submitted_at: string | null
          received_amount: number | null
          reference: string
          status: Database["public"]["Enums"]["payment_status"]
          total_usd: number
          txid: string | null
          txid_submitted_at: string | null
          updated_at: string
          user_id: string
          verification_method: string | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          adapter: string
          amount_due: number
          amount_usd: number
          asset?: string | null
          capture_ref?: string | null
          completed_at?: string | null
          confirmations?: number | null
          contract_address?: string | null
          created_at?: string
          currency: string
          expires_at?: string | null
          failure_reason?: string | null
          fee_usd?: number
          id?: string
          idempotency_key: string
          method_id: string
          mode: string
          network?: string | null
          order_id: string
          pay_to_address?: string | null
          pay_to_details?: string | null
          provider_id: string
          provider_ref?: string | null
          quote_rate_usd?: number | null
          receipt_path?: string | null
          receipt_reference?: string | null
          receipt_submitted_at?: string | null
          received_amount?: number | null
          reference?: string
          status?: Database["public"]["Enums"]["payment_status"]
          total_usd: number
          txid?: string | null
          txid_submitted_at?: string | null
          updated_at?: string
          user_id: string
          verification_method?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          adapter?: string
          amount_due?: number
          amount_usd?: number
          asset?: string | null
          capture_ref?: string | null
          completed_at?: string | null
          confirmations?: number | null
          contract_address?: string | null
          created_at?: string
          currency?: string
          expires_at?: string | null
          failure_reason?: string | null
          fee_usd?: number
          id?: string
          idempotency_key?: string
          method_id?: string
          mode?: string
          network?: string | null
          order_id?: string
          pay_to_address?: string | null
          pay_to_details?: string | null
          provider_id?: string
          provider_ref?: string | null
          quote_rate_usd?: number | null
          receipt_path?: string | null
          receipt_reference?: string | null
          receipt_submitted_at?: string | null
          received_amount?: number | null
          reference?: string
          status?: Database["public"]["Enums"]["payment_status"]
          total_usd?: number
          txid?: string | null
          txid_submitted_at?: string | null
          updated_at?: string
          user_id?: string
          verification_method?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_method_id_fkey"
            columns: ["method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "payment_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_allocations: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          campaign_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          order_id: string
          phase_id: string
          sandbox: boolean
          status: string
          token_id: string
          token_qty: number
          updated_at: string
          user_id: string
          vesting_schedule_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          campaign_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          order_id: string
          phase_id: string
          sandbox?: boolean
          status?: string
          token_id: string
          token_qty: number
          updated_at?: string
          user_id: string
          vesting_schedule_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          order_id?: string
          phase_id?: string
          sandbox?: boolean
          status?: string
          token_id?: string
          token_qty?: number
          updated_at?: string
          user_id?: string
          vesting_schedule_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "presale_allocations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "presale_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_allocations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "presale_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_allocations_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "presale_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_allocations_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_allocations_vesting_schedule_id_fkey"
            columns: ["vesting_schedule_id"]
            isOneToOne: false
            referencedRelation: "vesting_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_approvals: {
        Row: {
          campaign_id: string
          decided_at: string | null
          decided_by: string | null
          decision: string
          decision_note: string | null
          id: string
          phase_id: string | null
          request_note: string | null
          requested_at: string
          requested_by: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: string
          decision_note?: string | null
          id?: string
          phase_id?: string | null
          request_note?: string | null
          requested_at?: string
          requested_by?: string | null
          target_type: string
        }
        Update: {
          campaign_id?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: string
          decision_note?: string | null
          id?: string
          phase_id?: string | null
          request_note?: string | null
          requested_at?: string
          requested_by?: string | null
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "presale_approvals_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "presale_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_approvals_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "presale_phases"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_campaign_countries: {
        Row: {
          campaign_id: string
          country_code: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          country_code: string
          created_at?: string
        }
        Update: {
          campaign_id?: string
          country_code?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presale_campaign_countries_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "presale_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_campaign_faqs: {
        Row: {
          answer_en: string | null
          answer_fa: string | null
          campaign_id: string
          created_at: string
          id: string
          question_en: string
          question_fa: string
          sort: number
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          answer_en?: string | null
          answer_fa?: string | null
          campaign_id: string
          created_at?: string
          id?: string
          question_en: string
          question_fa?: string
          sort?: number
          visible?: boolean
        }
        Update: {
          answer_en?: string | null
          answer_fa?: string | null
          campaign_id?: string
          created_at?: string
          id?: string
          question_en?: string
          question_fa?: string
          sort?: number
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "presale_campaign_faqs_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "presale_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_campaigns: {
        Row: {
          admin_notes: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          description_en: string | null
          description_fa: string | null
          disclosure_en: string | null
          disclosure_fa: string | null
          eligibility_en: string | null
          eligibility_fa: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          kyc_required: boolean
          min_kyc_level: number
          per_user_max: number | null
          price_currency: string
          sandbox: boolean
          slug: string
          sort: number
          starts_at: string | null
          status: string
          summary_en: string | null
          summary_fa: string | null
          terms_en: string | null
          terms_fa: string | null
          title_en: string
          title_fa: string
          token_id: string
          total_allocation: number | null
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_fa?: string | null
          disclosure_en?: string | null
          disclosure_fa?: string | null
          eligibility_en?: string | null
          eligibility_fa?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          kyc_required?: boolean
          min_kyc_level?: number
          per_user_max?: number | null
          price_currency?: string
          sandbox?: boolean
          slug: string
          sort?: number
          starts_at?: string | null
          status?: string
          summary_en?: string | null
          summary_fa?: string | null
          terms_en?: string | null
          terms_fa?: string | null
          title_en: string
          title_fa?: string
          token_id: string
          total_allocation?: number | null
          updated_at?: string
          visible?: boolean
        }
        Update: {
          admin_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_fa?: string | null
          disclosure_en?: string | null
          disclosure_fa?: string | null
          eligibility_en?: string | null
          eligibility_fa?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          kyc_required?: boolean
          min_kyc_level?: number
          per_user_max?: number | null
          price_currency?: string
          sandbox?: boolean
          slug?: string
          sort?: number
          starts_at?: string | null
          status?: string
          summary_en?: string | null
          summary_fa?: string | null
          terms_en?: string | null
          terms_fa?: string | null
          title_en?: string
          title_fa?: string
          token_id?: string
          total_allocation?: number | null
          updated_at?: string
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "presale_campaigns_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_distribution_records: {
        Row: {
          created_at: string
          id: string
          network: string
          notes: string | null
          onchain_verified: boolean
          recorded_by: string
          schedule_id: string
          token_qty: number
          tx_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          network: string
          notes?: string | null
          onchain_verified?: boolean
          recorded_by: string
          schedule_id: string
          token_qty: number
          tx_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          network?: string
          notes?: string | null
          onchain_verified?: boolean
          recorded_by?: string
          schedule_id?: string
          token_qty?: number
          tx_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "presale_distribution_records_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: true
            referencedRelation: "presale_distribution_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_distribution_schedules: {
        Row: {
          allocation_id: string
          approved_at: string | null
          approved_by: string | null
          created_at: string
          due_at: string | null
          id: string
          offset_days: number
          seq: number
          status: string
          token_qty: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allocation_id: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          offset_days: number
          seq: number
          status?: string
          token_qty: number
          updated_at?: string
        }
        Update: {
          allocation_id?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          offset_days?: number
          seq?: number
          status?: string
          token_qty?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presale_distribution_schedules_allocation_id_fkey"
            columns: ["allocation_id"]
            isOneToOne: false
            referencedRelation: "presale_allocations"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_orders: {
        Row: {
          admin_note: string | null
          campaign_id: string
          country_code: string
          created_at: string
          customer_reference: string | null
          customer_reference_at: string | null
          expires_at: string
          id: string
          idempotency_key: string
          order_no: number
          payment_method_id: string
          phase_id: string
          price_currency: string
          sandbox: boolean
          status: string
          token_id: string
          token_qty: number
          total_amount: number
          unit_price: number
          updated_at: string
          user_id: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          campaign_id: string
          country_code: string
          created_at?: string
          customer_reference?: string | null
          customer_reference_at?: string | null
          expires_at: string
          id?: string
          idempotency_key: string
          order_no?: never
          payment_method_id: string
          phase_id: string
          price_currency: string
          sandbox?: boolean
          status?: string
          token_id: string
          token_qty: number
          total_amount: number
          unit_price: number
          updated_at?: string
          user_id: string
          verification_status?: string
        }
        Update: {
          admin_note?: string | null
          campaign_id?: string
          country_code?: string
          created_at?: string
          customer_reference?: string | null
          customer_reference_at?: string | null
          expires_at?: string
          id?: string
          idempotency_key?: string
          order_no?: never
          payment_method_id?: string
          phase_id?: string
          price_currency?: string
          sandbox?: boolean
          status?: string
          token_id?: string
          token_qty?: number
          total_amount?: number
          unit_price?: number
          updated_at?: string
          user_id?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "presale_orders_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "presale_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_orders_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_orders_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "presale_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_orders_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_payment_verifications: {
        Row: {
          amount_received: number
          asset: string
          created_at: string
          evidence_url: string | null
          external_reference: string
          id: string
          network: string | null
          notes: string | null
          order_id: string
          result: string
          source: string
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          amount_received: number
          asset: string
          created_at?: string
          evidence_url?: string | null
          external_reference: string
          id?: string
          network?: string | null
          notes?: string | null
          order_id: string
          result: string
          source: string
          verified_by: string
        }
        Update: {
          amount_received?: number
          asset?: string
          created_at?: string
          evidence_url?: string | null
          external_reference?: string
          id?: string
          network?: string | null
          notes?: string | null
          order_id?: string
          result?: string
          source?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "presale_payment_verifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "presale_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_phase_payment_methods: {
        Row: {
          created_at: string
          method_id: string
          phase_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          method_id: string
          phase_id: string
        }
        Update: {
          created_at?: string
          method_id?: string
          phase_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presale_phase_payment_methods_method_id_fkey"
            columns: ["method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_phase_payment_methods_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "presale_phases"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_phases: {
        Row: {
          admin_notes: string | null
          allocation: number | null
          campaign_id: string
          created_at: string
          description_en: string | null
          description_fa: string | null
          eligibility_en: string | null
          eligibility_fa: string | null
          ends_at: string | null
          id: string
          max_purchase: number | null
          min_kyc_level: number | null
          min_purchase: number | null
          name_en: string
          name_fa: string
          per_user_max: number | null
          phase_no: number
          price_per_token: number | null
          starts_at: string | null
          status: string
          updated_at: string
          vesting_schedule_id: string | null
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          allocation?: number | null
          campaign_id: string
          created_at?: string
          description_en?: string | null
          description_fa?: string | null
          eligibility_en?: string | null
          eligibility_fa?: string | null
          ends_at?: string | null
          id?: string
          max_purchase?: number | null
          min_kyc_level?: number | null
          min_purchase?: number | null
          name_en: string
          name_fa?: string
          per_user_max?: number | null
          phase_no: number
          price_per_token?: number | null
          starts_at?: string | null
          status?: string
          updated_at?: string
          vesting_schedule_id?: string | null
          visible?: boolean
        }
        Update: {
          admin_notes?: string | null
          allocation?: number | null
          campaign_id?: string
          created_at?: string
          description_en?: string | null
          description_fa?: string | null
          eligibility_en?: string | null
          eligibility_fa?: string | null
          ends_at?: string | null
          id?: string
          max_purchase?: number | null
          min_kyc_level?: number | null
          min_purchase?: number | null
          name_en?: string
          name_fa?: string
          per_user_max?: number | null
          phase_no?: number
          price_per_token?: number | null
          starts_at?: string | null
          status?: string
          updated_at?: string
          vesting_schedule_id?: string | null
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "presale_phases_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "presale_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presale_phases_vesting_schedule_id_fkey"
            columns: ["vesting_schedule_id"]
            isOneToOne: false
            referencedRelation: "vesting_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      presale_settings: {
        Row: {
          id: number
          order_expiry_hours: number
          require_distinct_approver: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          order_expiry_hours?: number
          require_distinct_approver?: boolean
          updated_at?: string
        }
        Update: {
          id?: number
          order_expiry_hours?: number
          require_distinct_approver?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          category_id: string | null
          delivery_method: string | null
          description_en: string | null
          description_fa: string | null
          fineness: number
          fixed_price: number | null
          image_url: string | null
          max_per_order: number
          name_en: string
          name_fa: string
          premium: number
          price_usd: number | null
          redeem_guide: string | null
          refund_en: string | null
          refund_fa: string | null
          requires_region: boolean
          restrictions_en: string | null
          restrictions_fa: string | null
          sku: string
          sort: number
          stock: number
          validity: string | null
          weight_g: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id?: string | null
          delivery_method?: string | null
          description_en?: string | null
          description_fa?: string | null
          fineness?: number
          fixed_price?: number | null
          image_url?: string | null
          max_per_order?: number
          name_en: string
          name_fa: string
          premium?: number
          price_usd?: number | null
          redeem_guide?: string | null
          refund_en?: string | null
          refund_fa?: string | null
          requires_region?: boolean
          restrictions_en?: string | null
          restrictions_fa?: string | null
          sku: string
          sort?: number
          stock?: number
          validity?: string | null
          weight_g: number
        }
        Update: {
          active?: boolean
          category_id?: string | null
          delivery_method?: string | null
          description_en?: string | null
          description_fa?: string | null
          fineness?: number
          fixed_price?: number | null
          image_url?: string | null
          max_per_order?: number
          name_en?: string
          name_fa?: string
          premium?: number
          price_usd?: number | null
          redeem_guide?: string | null
          refund_en?: string | null
          refund_fa?: string | null
          requires_region?: boolean
          restrictions_en?: string | null
          restrictions_fa?: string | null
          sku?: string
          sort?: number
          stock?: number
          validity?: string | null
          weight_g?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          card_number: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          kyc_level: number
          kyc_note: string | null
          kyc_status: Database["public"]["Enums"]["kyc_status"]
          mobile: string | null
          national_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_number?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          kyc_level?: number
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
          kyc_level?: number
          kyc_note?: string | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"]
          mobile?: string | null
          national_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rate_history: {
        Row: {
          gold_usd_oz: number | null
          id: number
          recorded_at: string
          source: string | null
          usd_rate: number
        }
        ComputedFields: never
        Insert: {
          gold_usd_oz?: number | null
          id?: number
          recorded_at?: string
          source?: string | null
          usd_rate: number
        }
        Update: {
          gold_usd_oz?: number | null
          id?: number
          recorded_at?: string
          source?: string | null
          usd_rate?: number
        }
        Relationships: []
      }
      roadmap_items: {
        Row: {
          body_en: string | null
          body_fa: string | null
          created_at: string
          id: string
          period_en: string | null
          period_fa: string | null
          sort: number
          status: string
          title_en: string
          title_fa: string
          token_id: string | null
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          body_en?: string | null
          body_fa?: string | null
          created_at?: string
          id?: string
          period_en?: string | null
          period_fa?: string | null
          sort?: number
          status?: string
          title_en: string
          title_fa?: string
          token_id?: string | null
          visible?: boolean
        }
        Update: {
          body_en?: string | null
          body_fa?: string | null
          created_at?: string
          id?: string
          period_en?: string | null
          period_fa?: string | null
          sort?: number
          status?: string
          title_en?: string
          title_fa?: string
          token_id?: string | null
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "roadmap_items_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_rates: {
        Row: {
          active: boolean
          cost_toman: number | null
          country_en: string
          country_fa: string
          created_at: string
          direction: string
          eta_max: number
          eta_min: number
          id: string
          note_en: string | null
          note_fa: string | null
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cost_toman?: number | null
          country_en: string
          country_fa: string
          created_at?: string
          direction?: string
          eta_max?: number
          eta_min?: number
          id?: string
          note_en?: string | null
          note_fa?: string | null
          sort?: number
        }
        Update: {
          active?: boolean
          cost_toman?: number | null
          country_en?: string
          country_fa?: string
          created_at?: string
          direction?: string
          eta_max?: number
          eta_min?: number
          id?: string
          note_en?: string | null
          note_fa?: string | null
          sort?: number
        }
        Relationships: []
      }
      site_content: {
        Row: {
          en: string | null
          fa: string | null
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          en?: string | null
          fa?: string | null
          key: string
          updated_at?: string
        }
        Update: {
          en?: string | null
          fa?: string | null
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      tickets: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          order_id: string | null
          reply: string | null
          status: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          message: string
          order_id?: string | null
          reply?: string | null
          status?: string
          subject: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          order_id?: string | null
          reply?: string | null
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: []
      }
      token_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          published: boolean
          published_at: string | null
          sort: number
          summary_en: string | null
          summary_fa: string | null
          title_en: string
          title_fa: string
          token_id: string | null
          updated_at: string
          url: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          published?: boolean
          published_at?: string | null
          sort?: number
          summary_en?: string | null
          summary_fa?: string | null
          title_en: string
          title_fa?: string
          token_id?: string | null
          updated_at?: string
          url?: string | null
          version?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          published?: boolean
          published_at?: string | null
          sort?: number
          summary_en?: string | null
          summary_fa?: string | null
          title_en?: string
          title_fa?: string
          token_id?: string | null
          updated_at?: string
          url?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "token_documents_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      token_waitlist: {
        Row: {
          country_code: string
          created_at: string
          id: string
          region: string
          token_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_code: string
          created_at?: string
          id?: string
          region: string
          token_id: string
          user_id?: string
        }
        Update: {
          country_code?: string
          created_at?: string
          id?: string
          region?: string
          token_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_waitlist_region_fkey"
            columns: ["region"]
            isOneToOne: false
            referencedRelation: "waitlist_regions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "token_waitlist_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      tokens: {
        Row: {
          contract_address: string | null
          contract_public: boolean
          contract_status: string
          created_at: string
          decimals: number
          description_en: string | null
          description_fa: string | null
          id: string
          image_url: string | null
          max_supply: number | null
          name: string
          network: string
          sort: number
          standard: string
          status: string
          symbol: string
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          contract_address?: string | null
          contract_public?: boolean
          contract_status?: string
          created_at?: string
          decimals?: number
          description_en?: string | null
          description_fa?: string | null
          id?: string
          image_url?: string | null
          max_supply?: number | null
          name: string
          network?: string
          sort?: number
          standard?: string
          status?: string
          symbol: string
          updated_at?: string
          visible?: boolean
        }
        Update: {
          contract_address?: string | null
          contract_public?: boolean
          contract_status?: string
          created_at?: string
          decimals?: number
          description_en?: string | null
          description_fa?: string | null
          id?: string
          image_url?: string | null
          max_supply?: number | null
          name?: string
          network?: string
          sort?: number
          standard?: string
          status?: string
          symbol?: string
          updated_at?: string
          visible?: boolean
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      vesting_schedules: {
        Row: {
          active: boolean
          cliff_days: number
          created_at: string
          id: string
          interval_days: number
          name_en: string
          name_fa: string
          tge_percent: number
          token_id: string | null
          updated_at: string
          vesting_days: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cliff_days?: number
          created_at?: string
          id?: string
          interval_days?: number
          name_en: string
          name_fa?: string
          tge_percent?: number
          token_id?: string | null
          updated_at?: string
          vesting_days?: number
        }
        Update: {
          active?: boolean
          cliff_days?: number
          created_at?: string
          id?: string
          interval_days?: number
          name_en?: string
          name_fa?: string
          tge_percent?: number
          token_id?: string | null
          updated_at?: string
          vesting_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "vesting_schedules_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_regions: {
        Row: {
          key: string
          name_en: string
          name_fa: string
          open: boolean
          sort: number
        }
        ComputedFields: never
        Insert: {
          key: string
          name_en: string
          name_fa: string
          open?: boolean
          sort?: number
        }
        Update: {
          key?: string
          name_en?: string
          name_fa?: string
          open?: boolean
          sort?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _payment_complete: {
        Args: {
          _actor: string
          _capture_ref: string
          _detail: Json
          _payment: string
          _source: string
          _verification: string
        }
        Returns: boolean
      }
      _payment_set_status: {
        Args: {
          _actor: string
          _detail?: Json
          _event: string
          _failure?: string
          _payment: string
          _source: string
          _to: Database["public"]["Enums"]["payment_status"]
        }
        Returns: undefined
      }
      admin_token_contract: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      attach_invest_receipt: {
        Args: { _id: string; _path: string }
        Returns: undefined
      }
      checkout_methods: {
        Args: { _sku: string }
        Returns: {
          adapter: string
          asset: string
          description_en: string
          description_fa: string
          fee_fixed_usd: number
          fee_percent: number
          id: string
          instructions_en: string
          instructions_fa: string
          is_live: boolean
          kind: string
          max_amount_usd: number
          min_amount_usd: number
          min_kyc_level: number
          name_en: string
          name_fa: string
          network: string
          region: string
          sort: number
        }[]
      }
      create_payment: {
        Args: { _key: string; _method: string; _order: string }
        Returns: string
      }
      crypto_admin_confirm: {
        Args: {
          _amount: number
          _id: string
          _reference: string
          _side: string
          _stage: string
        }
        Returns: undefined
      }
      crypto_checkout_methods: {
        Args: Record<PropertyKey, never>
        Returns: {
          asset: string | null
          bank_details: string | null
          coming_soon: boolean
          confirmations_required: number | null
          currency: string
          description_en: string | null
          description_fa: string | null
          enabled: boolean
          expiry_minutes: number | null
          fee_fixed_usd: number
          fee_percent: number
          id: string
          instructions_en: string | null
          instructions_fa: string | null
          invest_enabled: boolean
          kind: string
          max_amount_usd: number | null
          min_amount_usd: number | null
          min_kyc_level: number
          name_en: string
          name_fa: string
          network: string | null
          provider: string | null
          provider_id: string | null
          recipient_card: string | null
          recipient_name: string | null
          region: string
          requires_license: boolean
          scopes: string[]
          sort: number
          visible: boolean
          wallet_address: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "payment_methods"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      crypto_method_usable: {
        Args: {
          m: Omit<
            Database["public"]["Tables"]["payment_methods"]["Row"],
            Database["public"]["Tables"]["payment_methods"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      crypto_submit_evidence: {
        Args: { _id: string; _path?: string; _reference: string; _side: string }
        Returns: undefined
      }
      crypto_usd_price: { Args: { _asset: string }; Returns: number }
      current_prices: {
        Args: Record<PropertyKey, never>
        Returns: {
          buy_price: number
          category_id: string
          description_en: string
          description_fa: string
          fineness: number
          image_url: string
          max_per_order: number
          name_en: string
          name_fa: string
          price_mode: string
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
      invest_method_usable: {
        Args: {
          m: Omit<
            Database["public"]["Tables"]["payment_methods"]["Row"],
            Database["public"]["Tables"]["payment_methods"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      invest_payment_methods: {
        Args: Record<PropertyKey, never>
        Returns: {
          asset: string | null
          bank_details: string | null
          coming_soon: boolean
          confirmations_required: number | null
          currency: string
          description_en: string | null
          description_fa: string | null
          enabled: boolean
          expiry_minutes: number | null
          fee_fixed_usd: number
          fee_percent: number
          id: string
          instructions_en: string | null
          instructions_fa: string | null
          invest_enabled: boolean
          kind: string
          max_amount_usd: number | null
          min_amount_usd: number | null
          min_kyc_level: number
          name_en: string
          name_fa: string
          network: string | null
          provider: string | null
          provider_id: string | null
          recipient_card: string | null
          recipient_name: string | null
          region: string
          requires_license: boolean
          scopes: string[]
          sort: number
          visible: boolean
          wallet_address: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "payment_methods"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      invest_payment_quote: {
        Args: { _id: string; _method: string }
        Returns: Json
      }
      issue_invoice: { Args: { _order: string }; Returns: string }
      kyc_exempt_sku: { Args: { _sku: string }; Returns: boolean }
      launch_ready: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_digital_delivered: { Args: { _order: string }; Returns: boolean }
      payment_admin_set_status: {
        Args: {
          _payment: string
          _reason: string
          _status: Database["public"]["Enums"]["payment_status"]
        }
        Returns: undefined
      }
      payment_admin_verify_crypto: {
        Args: {
          _confirmations: number
          _note?: string
          _payment: string
          _received: number
        }
        Returns: undefined
      }
      payment_admin_verify_receipt: {
        Args: { _note?: string; _payment: string; _received: number }
        Returns: undefined
      }
      payment_cancel_mine: { Args: { _payment: string }; Returns: undefined }
      payment_method_ok: {
        Args: { _method: string; _sku: string }
        Returns: boolean
      }
      payment_provider_complete: {
        Args: {
          _amount: number
          _capture_ref: string
          _currency: string
          _detail?: Json
          _payment: string
          _provider_ref: string
          _source: string
        }
        Returns: boolean
      }
      payment_provider_update: {
        Args: {
          _detail?: Json
          _event: string
          _failure?: string
          _payment: string
          _provider_ref: string
          _status: Database["public"]["Enums"]["payment_status"]
        }
        Returns: undefined
      }
      payment_submit_receipt: {
        Args: { _path: string; _payment: string; _reference: string }
        Returns: undefined
      }
      payment_submit_txid: {
        Args: { _payment: string; _txid: string }
        Returns: undefined
      }
      payment_transition_ok: {
        Args: {
          _from: Database["public"]["Enums"]["payment_status"]
          _to: Database["public"]["Enums"]["payment_status"]
        }
        Returns: boolean
      }
      payment_webhook_seen: {
        Args: {
          _detail?: Json
          _event_id: string
          _event_type: string
          _payment: string
          _provider: string
        }
        Returns: boolean
      }
      payments_expire_stale: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      place_crypto_order: {
        Args: {
          _amount_usd: number
          _method_id: string
          _receive_wallet: string
          _symbol: string
        }
        Returns: {
          amount_due: number | null
          amount_usd: number
          coin_qty: number
          completed_at: string | null
          created_at: string
          id: string
          method_id: string
          pay_currency: string | null
          pay_to_details: string | null
          payout_reference: string | null
          price_usd: number
          receipt_path: string | null
          receipt_reference: string | null
          receive_wallet: string
          status: string
          symbol: string
          tx_hash: string | null
          user_id: string
          verification_reference: string | null
          verified_amount: number | null
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "crypto_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      place_crypto_sell: {
        Args: {
          _network: string
          _qty: number
          _sheba: string
          _symbol: string
        }
        Returns: string
      }
      place_crypto_sell_rial: {
        Args: {
          _bank: string
          _network: string
          _qty: number
          _sheba: string
          _symbol: string
        }
        Returns: string
      }
      place_order: {
        Args: { _payment: string; _qty: number; _region?: string; _sku: string }
        Returns: string
      }
      place_presale_order: {
        Args: {
          _country: string
          _idempotency: string
          _method: string
          _phase: string
          _qty: number
        }
        Returns: string
      }
      presale_cancel_order: {
        Args: { _note?: string; _order: string }
        Returns: undefined
      }
      presale_decide_allocation: {
        Args: { _approve: boolean; _id: string; _note?: string }
        Returns: undefined
      }
      presale_decide_approval: {
        Args: { _approve: boolean; _id: string; _note?: string }
        Returns: undefined
      }
      presale_duplicate_campaign: { Args: { _id: string }; Returns: string }
      presale_duplicate_phase: { Args: { _id: string }; Returns: string }
      presale_generate_schedule: {
        Args: { _allocation: string }
        Returns: number
      }
      presale_internal: { Args: Record<PropertyKey, never>; Returns: boolean }
      presale_is_live: {
        Args: { _ends: string; _starts: string; _status: string }
        Returns: boolean
      }
      presale_move_phase: {
        Args: { _dir: number; _id: string }
        Returns: undefined
      }
      presale_my_orders: { Args: Record<PropertyKey, never>; Returns: Json }
      presale_phase_sold: { Args: { _phase: string }; Returns: number }
      presale_phase_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          orders: number
          phase_id: string
          reserved: number
          sold: number
        }[]
      }
      presale_phase_used: {
        Args: { _exclude_order?: string; _phase: string }
        Returns: number
      }
      presale_public_campaign: {
        Args: { _slug: string; _symbol: string }
        Returns: Json
      }
      presale_public_list: { Args: { _symbol?: string }; Returns: Json }
      presale_record_distribution: {
        Args: { _notes?: string; _schedule: string; _tx_hash: string }
        Returns: undefined
      }
      presale_record_verification: {
        Args: {
          _amount: number
          _asset: string
          _evidence: string
          _network: string
          _notes: string
          _order: string
          _reference: string
          _reject?: boolean
          _source: string
        }
        Returns: string
      }
      presale_set_schedule_status: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      presale_set_status: {
        Args: { _id: string; _note?: string; _status: string; _target: string }
        Returns: undefined
      }
      presale_submit_reference: {
        Args: { _order: string; _reference: string }
        Returns: undefined
      }
      presale_transition_ok: {
        Args: { _from: string; _to: string }
        Returns: boolean
      }
      public_token_contract: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          network: string
        }[]
      }
      site_file_is_public: { Args: { _path: string }; Returns: boolean }
      submit_crypto_tx: {
        Args: { _id: string; _tx: string }
        Returns: undefined
      }
      submit_invest_deposit: {
        Args: {
          _amount: number
          _id: string
          _method: string
          _reference: string
        }
        Returns: undefined
      }
      submit_sell_tx: { Args: { _id: string; _tx: string }; Returns: undefined }
      token_contracts: {
        Args: Record<PropertyKey, never>
        Returns: {
          contract_address: string
          id: string
        }[]
      }
      token_waitlist_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          region: string
          token_id: string
          total: number
        }[]
      }
      txid_format_ok: {
        Args: { _family: string; _txid: string }
        Returns: boolean
      }
      upcoming_payment_methods: {
        Args: Record<PropertyKey, never>
        Returns: {
          currency: string
          id: string
          kind: string
          name_en: string
          name_fa: string
          requires_license: boolean
          sort: number
        }[]
      }
      valid_card: { Args: { v: string }; Returns: boolean }
      valid_national_id: { Args: { v: string }; Returns: boolean }
      waitlist_region_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          key: string
          name_en: string
          name_fa: string
          open: boolean
          sort: number
        }[]
      }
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
      payment_status:
        | "created"
        | "pending"
        | "awaiting_payment"
        | "processing"
        | "completed"
        | "failed"
        | "expired"
        | "cancelled"
        | "refunded"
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
      payment_status: [
        "created",
        "pending",
        "awaiting_payment",
        "processing",
        "completed",
        "failed",
        "expired",
        "cancelled",
        "refunded",
      ],
    },
  },
} as const
