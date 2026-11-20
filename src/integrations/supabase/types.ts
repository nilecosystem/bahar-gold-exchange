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
          changes: Json
          created_at: string
          entity: string
          entity_id: string
          id: string
        }
        Insert: {
          actor?: string | null
          changes: Json
          created_at?: string
          entity: string
          entity_id: string
          id?: string
        }
        Update: {
          actor?: string | null
          changes?: Json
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
          price_usd: number | null
          sort: number
          symbol: string
          updated_at: string | null
          vol_usd: number | null
        }
        Insert: {
          chain?: string | null
          contract?: string | null
          enabled?: boolean
          name?: string
          open24h?: number | null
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
          price_usd?: number | null
          sort?: number
          symbol?: string
          updated_at?: string | null
          vol_usd?: number | null
        }
        Relationships: []
      }
      crypto_orders: {
        Row: {
          amount_usd: number
          coin_qty: number
          created_at: string
          id: string
          method_id: string
          price_usd: number
          receive_wallet: string
          status: string
          symbol: string
          tx_hash: string | null
          user_id: string
        }
        Insert: {
          amount_usd: number
          coin_qty: number
          created_at?: string
          id?: string
          method_id: string
          price_usd: number
          receive_wallet: string
          status?: string
          symbol: string
          tx_hash?: string | null
          user_id: string
        }
        Update: {
          amount_usd?: number
          coin_qty?: number
          created_at?: string
          id?: string
          method_id?: string
          price_usd?: number
          receive_wallet?: string
          status?: string
          symbol?: string
          tx_hash?: string | null
          user_id?: string
        }
        Relationships: []
      }
      crypto_sells: {
        Row: {
          admin_note: string | null
          bank_ref: string | null
          coin_qty: number
          created_at: string
          deposit_address: string | null
          id: string
          network: string
          payout_toman: number
          price_usd: number
          sheba: string
          status: string
          symbol: string
          tx_hash: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          bank_ref?: string | null
          coin_qty: number
          created_at?: string
          deposit_address?: string | null
          id?: string
          network: string
          payout_toman: number
          price_usd: number
          sheba: string
          status?: string
          symbol: string
          tx_hash?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          bank_ref?: string | null
          coin_qty?: number
          created_at?: string
          deposit_address?: string | null
          id?: string
          network?: string
          payout_toman?: number
          price_usd?: number
          sheba?: string
          status?: string
          symbol?: string
          tx_hash?: string | null
          updated_at?: string
          user_id?: string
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
      invest_plans: {
        Row: {
          active: boolean
          apy_pct: number | null
          apy_updated_at: string | null
          asset: string
          created_at: string
          id: string
          kind: string
          lock_days: number
          min_amount: number | null
          name_en: string
          name_fa: string
          note_en: string | null
          note_fa: string | null
          platform: string | null
          sort: number
        }
        Insert: {
          active?: boolean
          apy_pct?: number | null
          apy_updated_at?: string | null
          asset: string
          created_at?: string
          id?: string
          kind?: string
          lock_days?: number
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
          kind?: string
          lock_days?: number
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
        Insert: {
          admin_note?: string | null
          amount: number
          contact?: string | null
          created_at?: string
          deposit_amount?: number | null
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
          board: Json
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
        Insert: {
          announcement_en?: string | null
          announcement_fa?: string | null
          board?: Json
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
          board?: Json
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
        Insert: {
          address?: string | null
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
      payment_methods: {
        Row: {
          asset: string | null
          coming_soon: boolean
          currency: string
          enabled: boolean
          id: string
          instructions_en: string | null
          instructions_fa: string | null
          invest_enabled: boolean
          kind: string
          min_kyc_level: number
          name_en: string
          name_fa: string
          network: string | null
          provider: string | null
          recipient_card: string | null
          recipient_name: string | null
          requires_license: boolean
          sort: number
          wallet_address: string | null
        }
        Insert: {
          asset?: string | null
          coming_soon?: boolean
          currency?: string
          enabled?: boolean
          id: string
          instructions_en?: string | null
          instructions_fa?: string | null
          invest_enabled?: boolean
          kind?: string
          min_kyc_level?: number
          name_en: string
          name_fa: string
          network?: string | null
          provider?: string | null
          recipient_card?: string | null
          recipient_name?: string | null
          requires_license?: boolean
          sort?: number
          wallet_address?: string | null
        }
        Update: {
          asset?: string | null
          coming_soon?: boolean
          currency?: string
          enabled?: boolean
          id?: string
          instructions_en?: string | null
          instructions_fa?: string | null
          invest_enabled?: boolean
          kind?: string
          min_kyc_level?: number
          name_en?: string
          name_fa?: string
          network?: string | null
          provider?: string | null
          recipient_card?: string | null
          recipient_name?: string | null
          requires_license?: boolean
          sort?: number
          wallet_address?: string | null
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
          refund_en: string | null
          refund_fa: string | null
          restrictions_en: string | null
          restrictions_fa: string | null
          sku: string
          sort: number
          stock: number
          validity: string | null
          weight_g: number
        }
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
          refund_en?: string | null
          refund_fa?: string | null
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
          refund_en?: string | null
          refund_fa?: string | null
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
      waitlist_regions: {
        Row: {
          key: string
          name_en: string
          name_fa: string
          open: boolean
          sort: number
        }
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
      admin_token_contract: { Args: never; Returns: string }
      current_prices: {
        Args: never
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
      issue_invoice: { Args: { _order: string }; Returns: string }
      launch_ready: { Args: never; Returns: boolean }
      place_crypto_order: {
        Args: {
          _amount_usd: number
          _method_id: string
          _receive_wallet: string
          _symbol: string
        }
        Returns: {
          amount_usd: number
          coin_qty: number
          created_at: string
          id: string
          method_id: string
          price_usd: number
          receive_wallet: string
          status: string
          symbol: string
          tx_hash: string | null
          user_id: string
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
      place_order: {
        Args: {
          _address?: string
          _branch: string
          _capital?: boolean
          _city?: string
          _delivery: string
          _payment: string
          _postal?: string
          _province?: string
          _qty: number
          _sku: string
        }
        Returns: string
      }
      public_token_contract: {
        Args: never
        Returns: {
          address: string
          network: string
        }[]
      }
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
        Args: never
        Returns: {
          contract_address: string
          id: string
        }[]
      }
      token_waitlist_counts: {
        Args: never
        Returns: {
          region: string
          token_id: string
          total: number
        }[]
      }
      upcoming_payment_methods: {
        Args: never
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
        Args: never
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
