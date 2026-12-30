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
      admin_message_templates: {
        Row: {
          audience: string
          body: string
          created_at: string
          created_by: string | null
          id: string
          subject: string
          title: string
          updated_at: string
        }
        Insert: {
          audience: string
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          subject?: string
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          created_at: string
          id: string
          notification_email: string | null
          notify_on_deal_interest: boolean
          notify_on_new_resident: boolean
          notify_on_new_supplier: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          notification_email?: string | null
          notify_on_deal_interest?: boolean
          notify_on_new_resident?: boolean
          notify_on_new_supplier?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notification_email?: string | null
          notify_on_deal_interest?: boolean
          notify_on_new_resident?: boolean
          notify_on_new_supplier?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          display_order: number
          execution_order: number | null
          icon: string
          id: string
          is_active: boolean
          is_deleted: boolean
          is_featured: boolean
          is_new: boolean
          is_popular: boolean
          level: number
          name: string
          name_en: string | null
          parent_id: string | null
          participation_fee_amount: number | null
          participation_fee_mode: string
          path: string | null
          search_keywords: string[]
          slug: string | null
          stage: string | null
          stage_key: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          display_order?: number
          execution_order?: number | null
          icon?: string
          id: string
          is_active?: boolean
          is_deleted?: boolean
          is_featured?: boolean
          is_new?: boolean
          is_popular?: boolean
          level?: number
          name: string
          name_en?: string | null
          parent_id?: string | null
          participation_fee_amount?: number | null
          participation_fee_mode?: string
          path?: string | null
          search_keywords?: string[]
          slug?: string | null
          stage?: string | null
          stage_key?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          display_order?: number
          execution_order?: number | null
          icon?: string
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          is_featured?: boolean
          is_new?: boolean
          is_popular?: boolean
          level?: number
          name?: string
          name_en?: string | null
          parent_id?: string | null
          participation_fee_amount?: number | null
          participation_fee_mode?: string
          path?: string | null
          search_keywords?: string[]
          slug?: string | null
          stage?: string | null
          stage_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_history: {
        Row: {
          action: string
          after_data: Json | null
          before_data: Json | null
          category_id: string
          changed_by: string | null
          created_at: string
          id: string
          note: string | null
        }
        Insert: {
          action: string
          after_data?: Json | null
          before_data?: Json | null
          category_id: string
          changed_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
        }
        Update: {
          action?: string
          after_data?: Json | null
          before_data?: Json | null
          category_id?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
        }
        Relationships: []
      }
      category_migration_map: {
        Row: {
          created_at: string
          id: string
          mapping_confidence: string
          needs_manual_review: boolean
          new_category_id: string | null
          notes: string | null
          old_category_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          mapping_confidence?: string
          needs_manual_review?: boolean
          new_category_id?: string | null
          notes?: string | null
          old_category_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          mapping_confidence?: string
          needs_manual_review?: boolean
          new_category_id?: string | null
          notes?: string | null
          old_category_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_migration_map_new_category_id_fkey"
            columns: ["new_category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_project_stages: {
        Row: {
          category_id: string
          created_at: string
          display_order: number
          id: string
          project_type: string
          stage_key: string
        }
        Insert: {
          category_id: string
          created_at?: string
          display_order?: number
          id?: string
          project_type: string
          stage_key: string
        }
        Update: {
          category_id?: string
          created_at?: string
          display_order?: number
          id?: string
          project_type?: string
          stage_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_project_stages_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          council_id: string | null
          created_at: string
          id: string
          name_he: string
          region_id: string
          slug: string | null
        }
        Insert: {
          council_id?: string | null
          created_at?: string
          id?: string
          name_he: string
          region_id: string
          slug?: string | null
        }
        Update: {
          council_id?: string | null
          created_at?: string
          id?: string
          name_he?: string
          region_id?: string
          slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cities_council_id_fkey"
            columns: ["council_id"]
            isOneToOne: false
            referencedRelation: "regional_councils"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cities_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      committee_quote_requests: {
        Row: {
          category_id: string | null
          created_at: string
          deadline: string | null
          description: string | null
          id: string
          project_id: string
          residents_count: number
          status: string
          supplier_id: string | null
          target_price_per_unit: number | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          id?: string
          project_id: string
          residents_count: number
          status?: string
          supplier_id?: string | null
          target_price_per_unit?: number | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          id?: string
          project_id?: string
          residents_count?: number
          status?: string
          supplier_id?: string | null
          target_price_per_unit?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      committee_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          id: string
          notes: string | null
          project_id: string
          requested_at: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          id?: string
          notes?: string | null
          project_id: string
          requested_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          id?: string
          notes?: string | null
          project_id?: string
          requested_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "committee_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          admin_notes: string | null
          attachments: Json
          created_at: string
          deal_id: string | null
          description: string
          id: string
          issue_type: string
          status: string
          supplier_id: string | null
          updated_at: string
          user_id: string
          voucher_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          attachments?: Json
          created_at?: string
          deal_id?: string | null
          description: string
          id?: string
          issue_type: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
          user_id: string
          voucher_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          attachments?: Json
          created_at?: string
          deal_id?: string | null
          description?: string
          id?: string
          issue_type?: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
          user_id?: string
          voucher_id?: string | null
        }
        Relationships: []
      }
      deal_cities: {
        Row: {
          city_id: string
          created_at: string
          deal_id: string
        }
        Insert: {
          city_id: string
          created_at?: string
          deal_id: string
        }
        Update: {
          city_id?: string
          created_at?: string
          deal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_cities_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_cities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_interests: {
        Row: {
          city: string | null
          conditional_status: string
          created_at: string
          deal_id: string
          deleted_at: string | null
          deposit_amount: number
          deposit_required: boolean
          deposit_status: string
          direct_deposit_amount: number | null
          direct_deposit_status: string | null
          estimated_quantity: number | null
          full_name: string | null
          id: string
          is_deleted: boolean
          is_demo: boolean
          join_condition: string
          lead_status: string
          min_tier_locked: number | null
          notes: string | null
          participation_status: string | null
          phone: string | null
          project_id: string | null
          project_name: string | null
          reapproval_deadline_at: string | null
          resident_marked_paid_at: string | null
          status: string
          supplier_confirmed_at: string | null
          supplier_confirmed_by: string | null
          supplier_dispute_reason: string | null
          supplier_notes: string | null
          supplier_starred: boolean
          terms_accepted_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          city?: string | null
          conditional_status?: string
          created_at?: string
          deal_id: string
          deleted_at?: string | null
          deposit_amount?: number
          deposit_required?: boolean
          deposit_status?: string
          direct_deposit_amount?: number | null
          direct_deposit_status?: string | null
          estimated_quantity?: number | null
          full_name?: string | null
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          join_condition?: string
          lead_status?: string
          min_tier_locked?: number | null
          notes?: string | null
          participation_status?: string | null
          phone?: string | null
          project_id?: string | null
          project_name?: string | null
          reapproval_deadline_at?: string | null
          resident_marked_paid_at?: string | null
          status?: string
          supplier_confirmed_at?: string | null
          supplier_confirmed_by?: string | null
          supplier_dispute_reason?: string | null
          supplier_notes?: string | null
          supplier_starred?: boolean
          terms_accepted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string | null
          conditional_status?: string
          created_at?: string
          deal_id?: string
          deleted_at?: string | null
          deposit_amount?: number
          deposit_required?: boolean
          deposit_status?: string
          direct_deposit_amount?: number | null
          direct_deposit_status?: string | null
          estimated_quantity?: number | null
          full_name?: string | null
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          join_condition?: string
          lead_status?: string
          min_tier_locked?: number | null
          notes?: string | null
          participation_status?: string | null
          phone?: string | null
          project_id?: string | null
          project_name?: string | null
          reapproval_deadline_at?: string | null
          resident_marked_paid_at?: string | null
          status?: string
          supplier_confirmed_at?: string | null
          supplier_confirmed_by?: string | null
          supplier_dispute_reason?: string | null
          supplier_notes?: string | null
          supplier_starred?: boolean
          terms_accepted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_interests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_marketing_ai: {
        Row: {
          created_at: string
          cta: string | null
          deal_id: string
          enhanced_image_url: string | null
          headline: string | null
          id: string
          recommended_template: string | null
          subheadline: string | null
          updated_at: string
          urgency_tag: string | null
        }
        Insert: {
          created_at?: string
          cta?: string | null
          deal_id: string
          enhanced_image_url?: string | null
          headline?: string | null
          id?: string
          recommended_template?: string | null
          subheadline?: string | null
          updated_at?: string
          urgency_tag?: string | null
        }
        Update: {
          created_at?: string
          cta?: string | null
          deal_id?: string
          enhanced_image_url?: string | null
          headline?: string | null
          id?: string
          recommended_template?: string | null
          subheadline?: string | null
          updated_at?: string
          urgency_tag?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_marketing_ai_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_regions: {
        Row: {
          created_at: string
          deal_id: string
          region_id: string
        }
        Insert: {
          created_at?: string
          deal_id: string
          region_id: string
        }
        Update: {
          created_at?: string
          deal_id?: string
          region_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_regions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_regions_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_reminder_log: {
        Row: {
          deadline_date: string
          deal_id: string
          id: string
          reminder_kind: string
          sent_at: string
          user_id: string
        }
        Insert: {
          deadline_date: string
          deal_id: string
          id?: string
          reminder_kind: string
          sent_at?: string
          user_id: string
        }
        Update: {
          deadline_date?: string
          deal_id?: string
          id?: string
          reminder_kind?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      deals: {
        Row: {
          appointment_required: boolean
          auto_closed_at: string | null
          base_price: number | null
          category_id: string | null
          cover_image_url: string | null
          created_at: string
          deleted_at: string | null
          deposit_amount: number
          deposit_required: boolean
          description: string | null
          discount_percentage: number | null
          discounted_price: number | null
          ends_at: string | null
          gallery_images: Json
          highlights: Json
          id: string
          is_deleted: boolean
          is_demo: boolean
          join_deadline: string | null
          listing_type: string
          max_redemptions: number | null
          offer_terms: string | null
          offer_type: string
          original_price: number
          participation_fee_amount: number | null
          participation_fee_base_price: number | null
          participation_fee_locked_at: string | null
          participation_fee_rule_id: string | null
          participation_fee_source: string | null
          product_details: string | null
          project_id: string | null
          redemption_deadline: string | null
          restrictions: string | null
          serves_all_country: boolean
          service_areas: string[]
          status: string
          supplier_commitment_accepted: boolean
          supplier_id: string
          supplier_payment_instructions: string | null
          supplier_payment_link: string | null
          target_participants: number | null
          tiers: Json
          title: string
          updated_at: string
          visibility_project_id: string | null
          visibility_region_ids: string[]
          visibility_type: string
        }
        Insert: {
          appointment_required?: boolean
          auto_closed_at?: string | null
          base_price?: number | null
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          deleted_at?: string | null
          deposit_amount?: number
          deposit_required?: boolean
          description?: string | null
          discount_percentage?: number | null
          discounted_price?: number | null
          ends_at?: string | null
          gallery_images?: Json
          highlights?: Json
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          join_deadline?: string | null
          listing_type?: string
          max_redemptions?: number | null
          offer_terms?: string | null
          offer_type?: string
          original_price?: number
          participation_fee_amount?: number | null
          participation_fee_base_price?: number | null
          participation_fee_locked_at?: string | null
          participation_fee_rule_id?: string | null
          participation_fee_source?: string | null
          product_details?: string | null
          project_id?: string | null
          redemption_deadline?: string | null
          restrictions?: string | null
          serves_all_country?: boolean
          service_areas?: string[]
          status?: string
          supplier_commitment_accepted?: boolean
          supplier_id: string
          supplier_payment_instructions?: string | null
          supplier_payment_link?: string | null
          target_participants?: number | null
          tiers?: Json
          title: string
          updated_at?: string
          visibility_project_id?: string | null
          visibility_region_ids?: string[]
          visibility_type?: string
        }
        Update: {
          appointment_required?: boolean
          auto_closed_at?: string | null
          base_price?: number | null
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          deleted_at?: string | null
          deposit_amount?: number
          deposit_required?: boolean
          description?: string | null
          discount_percentage?: number | null
          discounted_price?: number | null
          ends_at?: string | null
          gallery_images?: Json
          highlights?: Json
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          join_deadline?: string | null
          listing_type?: string
          max_redemptions?: number | null
          offer_terms?: string | null
          offer_type?: string
          original_price?: number
          participation_fee_amount?: number | null
          participation_fee_base_price?: number | null
          participation_fee_locked_at?: string | null
          participation_fee_rule_id?: string | null
          participation_fee_source?: string | null
          product_details?: string | null
          project_id?: string | null
          redemption_deadline?: string | null
          restrictions?: string | null
          serves_all_country?: boolean
          service_areas?: string[]
          status?: string
          supplier_commitment_accepted?: boolean
          supplier_id?: string
          supplier_payment_instructions?: string | null
          supplier_payment_link?: string | null
          target_participants?: number | null
          tiers?: Json
          title?: string
          updated_at?: string
          visibility_project_id?: string | null
          visibility_region_ids?: string[]
          visibility_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "deals_participation_fee_rule_id_fkey"
            columns: ["participation_fee_rule_id"]
            isOneToOne: false
            referencedRelation: "platform_fees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_activity_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          demand_id: string
          id: string
          payload: Json
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          demand_id: string
          id?: string
          payload?: Json
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          demand_id?: string
          id?: string
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "demand_activity_log_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "demand_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_invitations: {
        Row: {
          created_at: string
          demand_id: string
          id: string
          invited_at: string
          offer_deal_id: string | null
          responded_at: string | null
          status: string
          supplier_id: string
          updated_at: string
          viewed_at: string | null
        }
        Insert: {
          created_at?: string
          demand_id: string
          id?: string
          invited_at?: string
          offer_deal_id?: string | null
          responded_at?: string | null
          status?: string
          supplier_id: string
          updated_at?: string
          viewed_at?: string | null
        }
        Update: {
          created_at?: string
          demand_id?: string
          id?: string
          invited_at?: string
          offer_deal_id?: string | null
          responded_at?: string | null
          status?: string
          supplier_id?: string
          updated_at?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demand_invitations_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "demand_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_invitations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_messages: {
        Row: {
          admin_id: string | null
          body: string
          demand_id: string
          id: string
          recipients_count: number
          sent_at: string
          subject: string
        }
        Insert: {
          admin_id?: string | null
          body: string
          demand_id: string
          id?: string
          recipients_count?: number
          sent_at?: string
          subject: string
        }
        Update: {
          admin_id?: string | null
          body?: string
          demand_id?: string
          id?: string
          recipients_count?: number
          sent_at?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "demand_messages_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "demand_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_participants: {
        Row: {
          demand_id: string
          full_name: string
          id: string
          joined_at: string
          phone: string | null
          user_id: string | null
        }
        Insert: {
          demand_id: string
          full_name: string
          id?: string
          joined_at?: string
          phone?: string | null
          user_id?: string | null
        }
        Update: {
          demand_id?: string
          full_name?: string
          id?: string
          joined_at?: string
          phone?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demand_participants_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "demand_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_requests: {
        Row: {
          admin_notes: string | null
          admin_status: string
          budget_max: number | null
          budget_min: number | null
          category_id: string | null
          city_id: string | null
          closed_at: string | null
          created_at: string
          deadline: string | null
          deal_id: string | null
          description: string
          first_reviewed_at: string | null
          id: string
          matched_count: number
          participants_count: number
          project_id: string | null
          project_type: string | null
          region_id: string | null
          resident_user_id: string
          status: string
          target_qty: number | null
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          admin_status?: string
          budget_max?: number | null
          budget_min?: number | null
          category_id?: string | null
          city_id?: string | null
          closed_at?: string | null
          created_at?: string
          deadline?: string | null
          deal_id?: string | null
          description: string
          first_reviewed_at?: string | null
          id?: string
          matched_count?: number
          participants_count?: number
          project_id?: string | null
          project_type?: string | null
          region_id?: string | null
          resident_user_id: string
          status?: string
          target_qty?: number | null
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          admin_status?: string
          budget_max?: number | null
          budget_min?: number | null
          category_id?: string | null
          city_id?: string | null
          closed_at?: string | null
          created_at?: string
          deadline?: string | null
          deal_id?: string | null
          description?: string
          first_reviewed_at?: string | null
          id?: string
          matched_count?: number
          participants_count?: number
          project_id?: string | null
          project_type?: string | null
          region_id?: string | null
          resident_user_id?: string
          status?: string
          target_qty?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demand_requests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_requests_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_requests_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      deposit_attempt_logs: {
        Row: {
          attempted_amount: number | null
          created_at: string
          deal_id: string | null
          id: string
          metadata: Json
          reason: string
          user_id: string | null
        }
        Insert: {
          attempted_amount?: number | null
          created_at?: string
          deal_id?: string | null
          id?: string
          metadata?: Json
          reason: string
          user_id?: string | null
        }
        Update: {
          attempted_amount?: number | null
          created_at?: string
          deal_id?: string | null
          id?: string
          metadata?: Json
          reason?: string
          user_id?: string | null
        }
        Relationships: []
      }
      deposit_audit_log: {
        Row: {
          action: string
          created_at: string
          deposit_id: string
          id: string
          metadata: Json
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          deposit_id: string
          id?: string
          metadata?: Json
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          deposit_id?: string
          id?: string
          metadata?: Json
          user_id?: string | null
        }
        Relationships: []
      }
      deposits: {
        Row: {
          amount: number
          card_amount: number | null
          confirmed_by: string | null
          created_at: string
          credit_amount: number
          credit_transaction_id: string | null
          currency: string
          deal_id: string
          deal_price_snapshot: number | null
          declared_paid_at: string | null
          declared_payment_method: string | null
          deleted_at: string | null
          gross_deposit_amount: number
          hidden_at: string | null
          hidden_by: string | null
          id: string
          is_deleted: boolean
          is_demo: boolean
          is_hidden: boolean
          join_email_sent_at: string | null
          last_refund_attempt_at: string | null
          metadata: Json | null
          net_deposit_amount: number
          paid_at: string | null
          payment_environment: string | null
          payment_fee_absorber: string
          payment_kind: string
          payment_processing_fee_amount: number | null
          payment_processing_fee_status: string
          payment_provider: Database["public"]["Enums"]["payment_provider_enum"]
          platform_fee_amount: number | null
          platform_fee_rule_id: string | null
          project_id: string | null
          provider_payment_url: string | null
          provider_refund_id: string | null
          provider_transaction_id: string | null
          refund_attempts: number
          refund_email_sent_at: string | null
          refund_error_code: string | null
          refund_error_description: string | null
          refund_reason: string | null
          refund_status: string | null
          refunded_at: string | null
          status: Database["public"]["Enums"]["deposit_status"]
          supplier_deduction_amount: number
          supplier_deduction_basis: string
          supplier_id: string | null
          user_id: string
        }
        Insert: {
          amount: number
          card_amount?: number | null
          confirmed_by?: string | null
          created_at?: string
          credit_amount?: number
          credit_transaction_id?: string | null
          currency?: string
          deal_id: string
          deal_price_snapshot?: number | null
          declared_paid_at?: string | null
          declared_payment_method?: string | null
          deleted_at?: string | null
          gross_deposit_amount: number
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          is_hidden?: boolean
          join_email_sent_at?: string | null
          last_refund_attempt_at?: string | null
          metadata?: Json | null
          net_deposit_amount: number
          paid_at?: string | null
          payment_environment?: string | null
          payment_fee_absorber?: string
          payment_kind?: string
          payment_processing_fee_amount?: number | null
          payment_processing_fee_status?: string
          payment_provider: Database["public"]["Enums"]["payment_provider_enum"]
          platform_fee_amount?: number | null
          platform_fee_rule_id?: string | null
          project_id?: string | null
          provider_payment_url?: string | null
          provider_refund_id?: string | null
          provider_transaction_id?: string | null
          refund_attempts?: number
          refund_email_sent_at?: string | null
          refund_error_code?: string | null
          refund_error_description?: string | null
          refund_reason?: string | null
          refund_status?: string | null
          refunded_at?: string | null
          status?: Database["public"]["Enums"]["deposit_status"]
          supplier_deduction_amount: number
          supplier_deduction_basis?: string
          supplier_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          card_amount?: number | null
          confirmed_by?: string | null
          created_at?: string
          credit_amount?: number
          credit_transaction_id?: string | null
          currency?: string
          deal_id?: string
          deal_price_snapshot?: number | null
          declared_paid_at?: string | null
          declared_payment_method?: string | null
          deleted_at?: string | null
          gross_deposit_amount?: number
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          is_hidden?: boolean
          join_email_sent_at?: string | null
          last_refund_attempt_at?: string | null
          metadata?: Json | null
          net_deposit_amount?: number
          paid_at?: string | null
          payment_environment?: string | null
          payment_fee_absorber?: string
          payment_kind?: string
          payment_processing_fee_amount?: number | null
          payment_processing_fee_status?: string
          payment_provider?: Database["public"]["Enums"]["payment_provider_enum"]
          platform_fee_amount?: number | null
          platform_fee_rule_id?: string | null
          project_id?: string | null
          provider_payment_url?: string | null
          provider_refund_id?: string | null
          provider_transaction_id?: string | null
          refund_attempts?: number
          refund_email_sent_at?: string | null
          refund_error_code?: string | null
          refund_error_description?: string | null
          refund_reason?: string | null
          refund_status?: string | null
          refunded_at?: string | null
          status?: Database["public"]["Enums"]["deposit_status"]
          supplier_deduction_amount?: number
          supplier_deduction_basis?: string
          supplier_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposits_credit_tx_fkey"
            columns: ["credit_transaction_id"]
            isOneToOne: false
            referencedRelation: "resident_credit_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_platform_fee_rule_id_fkey"
            columns: ["platform_fee_rule_id"]
            isOneToOne: false
            referencedRelation: "platform_fees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      device_tokens: {
        Row: {
          app_profile: string
          created_at: string
          device_info: Json | null
          id: string
          last_active_at: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          app_profile?: string
          created_at?: string
          device_info?: Json | null
          id?: string
          last_active_at?: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          app_profile?: string
          created_at?: string
          device_info?: Json | null
          id?: string
          last_active_at?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          category: string
          created_at: string
          deleted_at: string | null
          file_name: string
          file_size: number | null
          file_url: string
          id: string
          is_deleted: boolean
          project_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          file_name: string
          file_size?: number | null
          file_url: string
          id?: string
          is_deleted?: boolean
          project_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          file_name?: string
          file_size?: number | null
          file_url?: string
          id?: string
          is_deleted?: boolean
          project_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      email_outbox: {
        Row: {
          body_preview: string | null
          created_at: string
          email_type: string
          error_message: string | null
          id: string
          metadata: Json
          recipient_email: string
          recipient_user_id: string | null
          sent_at: string | null
          status: string
          subject: string
        }
        Insert: {
          body_preview?: string | null
          created_at?: string
          email_type: string
          error_message?: string | null
          id?: string
          metadata?: Json
          recipient_email: string
          recipient_user_id?: string | null
          sent_at?: string | null
          status?: string
          subject: string
        }
        Update: {
          body_preview?: string | null
          created_at?: string
          email_type?: string
          error_message?: string | null
          id?: string
          metadata?: Json
          recipient_email?: string
          recipient_user_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          deal_id: string
          id: string
          project_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          deal_id: string
          id?: string
          project_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          deal_id?: string
          id?: string
          project_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      group_buy_requests: {
        Row: {
          created_at: string
          deal_id: string
          full_name: string
          id: string
          message: string | null
          phone: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          deal_id: string
          full_name: string
          id?: string
          message?: string | null
          phone: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          deal_id?: string
          full_name?: string
          id?: string
          message?: string | null
          phone?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_buy_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      image_migration_log: {
        Row: {
          bucket: string
          column_name: string
          created_at: string
          error: string | null
          id: string
          new_bytes: number | null
          new_path: string | null
          new_url: string | null
          old_bytes: number | null
          old_path: string
          old_url: string
          row_id: string
          run_id: string
          status: string
          table_name: string
        }
        Insert: {
          bucket: string
          column_name: string
          created_at?: string
          error?: string | null
          id?: string
          new_bytes?: number | null
          new_path?: string | null
          new_url?: string | null
          old_bytes?: number | null
          old_path: string
          old_url: string
          row_id: string
          run_id: string
          status: string
          table_name: string
        }
        Update: {
          bucket?: string
          column_name?: string
          created_at?: string
          error?: string | null
          id?: string
          new_bytes?: number | null
          new_path?: string | null
          new_url?: string | null
          old_bytes?: number | null
          old_path?: string
          old_url?: string
          row_id?: string
          run_id?: string
          status?: string
          table_name?: string
        }
        Relationships: []
      }
      notification_dispatch_log: {
        Row: {
          attempts: number
          created_at: string
          dispatch_error: string | null
          dispatch_status: string
          email_error: string | null
          email_sent_at: string | null
          email_status: string | null
          id: string
          notification_id: string
          notification_type: string
          push_error: string | null
          push_sent_at: string | null
          push_status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          dispatch_error?: string | null
          dispatch_status?: string
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          id?: string
          notification_id: string
          notification_type: string
          push_error?: string | null
          push_sent_at?: string | null
          push_status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          dispatch_error?: string | null
          dispatch_status?: string
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          id?: string
          notification_id?: string
          notification_type?: string
          push_error?: string | null
          push_sent_at?: string | null
          push_status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_dispatch_log_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: true
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          approval_email_enabled: boolean
          approval_push_enabled: boolean
          approval_sms_enabled: boolean
          created_at: string
          deal_status_email_enabled: boolean
          deal_status_push_enabled: boolean
          deal_status_sms_enabled: boolean
          demand_invitation_email_enabled: boolean
          demand_invitation_push_enabled: boolean
          deposit_email_enabled: boolean
          deposit_push_enabled: boolean
          deposit_sms_enabled: boolean
          email_notifications_enabled: boolean
          new_lead_email_enabled: boolean
          new_lead_push_enabled: boolean
          new_lead_sms_enabled: boolean
          new_offer_email_enabled: boolean
          new_offer_push_enabled: boolean
          new_offer_sms_enabled: boolean
          push_notifications_enabled: boolean
          sms_notifications_enabled: boolean
          system_email_enabled: boolean
          system_push_enabled: boolean
          system_sms_enabled: boolean
          updated_at: string
          user_id: string
          voucher_email_enabled: boolean
          voucher_push_enabled: boolean
          voucher_sms_enabled: boolean
          welcome_email_enabled: boolean
        }
        Insert: {
          approval_email_enabled?: boolean
          approval_push_enabled?: boolean
          approval_sms_enabled?: boolean
          created_at?: string
          deal_status_email_enabled?: boolean
          deal_status_push_enabled?: boolean
          deal_status_sms_enabled?: boolean
          demand_invitation_email_enabled?: boolean
          demand_invitation_push_enabled?: boolean
          deposit_email_enabled?: boolean
          deposit_push_enabled?: boolean
          deposit_sms_enabled?: boolean
          email_notifications_enabled?: boolean
          new_lead_email_enabled?: boolean
          new_lead_push_enabled?: boolean
          new_lead_sms_enabled?: boolean
          new_offer_email_enabled?: boolean
          new_offer_push_enabled?: boolean
          new_offer_sms_enabled?: boolean
          push_notifications_enabled?: boolean
          sms_notifications_enabled?: boolean
          system_email_enabled?: boolean
          system_push_enabled?: boolean
          system_sms_enabled?: boolean
          updated_at?: string
          user_id: string
          voucher_email_enabled?: boolean
          voucher_push_enabled?: boolean
          voucher_sms_enabled?: boolean
          welcome_email_enabled?: boolean
        }
        Update: {
          approval_email_enabled?: boolean
          approval_push_enabled?: boolean
          approval_sms_enabled?: boolean
          created_at?: string
          deal_status_email_enabled?: boolean
          deal_status_push_enabled?: boolean
          deal_status_sms_enabled?: boolean
          demand_invitation_email_enabled?: boolean
          demand_invitation_push_enabled?: boolean
          deposit_email_enabled?: boolean
          deposit_push_enabled?: boolean
          deposit_sms_enabled?: boolean
          email_notifications_enabled?: boolean
          new_lead_email_enabled?: boolean
          new_lead_push_enabled?: boolean
          new_lead_sms_enabled?: boolean
          new_offer_email_enabled?: boolean
          new_offer_push_enabled?: boolean
          new_offer_sms_enabled?: boolean
          push_notifications_enabled?: boolean
          sms_notifications_enabled?: boolean
          system_email_enabled?: boolean
          system_push_enabled?: boolean
          system_sms_enabled?: boolean
          updated_at?: string
          user_id?: string
          voucher_email_enabled?: boolean
          voucher_push_enabled?: boolean
          voucher_sms_enabled?: boolean
          welcome_email_enabled?: boolean
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          is_read: boolean
          link: string | null
          metadata: Json
          project_id: string | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          is_read?: boolean
          link?: string | null
          metadata?: Json
          project_id?: string | null
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          is_read?: boolean
          link?: string | null
          metadata?: Json
          project_id?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      participation_mode_audit_log: {
        Row: {
          changed_by: string | null
          changed_by_email: string | null
          created_at: string
          id: string
          new_mode: string
          previous_mode: string | null
          reason: string
        }
        Insert: {
          changed_by?: string | null
          changed_by_email?: string | null
          created_at?: string
          id?: string
          new_mode: string
          previous_mode?: string | null
          reason: string
        }
        Update: {
          changed_by?: string | null
          changed_by_email?: string | null
          created_at?: string
          id?: string
          new_mode?: string
          previous_mode?: string | null
          reason?: string
        }
        Relationships: []
      }
      platform_fee_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          fee_id: string | null
          id: string
          new_values: Json | null
          old_values: Json | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          fee_id?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          fee_id?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
        }
        Relationships: []
      }
      platform_fees: {
        Row: {
          category_id: string | null
          conditions: Json
          created_at: string
          currency: string
          fee_amount: number
          fee_type: string
          id: string
          is_active: boolean
          listing_type: string | null
          max_deal_price: number | null
          min_deal_price: number
          name: string | null
          offer_type: string | null
          priority: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          conditions?: Json
          created_at?: string
          currency?: string
          fee_amount: number
          fee_type?: string
          id?: string
          is_active?: boolean
          listing_type?: string | null
          max_deal_price?: number | null
          min_deal_price?: number
          name?: string | null
          offer_type?: string | null
          priority?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          conditions?: Json
          created_at?: string
          currency?: string
          fee_amount?: number
          fee_type?: string
          id?: string
          is_active?: boolean
          listing_type?: string | null
          max_deal_price?: number | null
          min_deal_price?: number
          name?: string | null
          offer_type?: string | null
          priority?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_fees_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          admin_notes: string | null
          avatar_url: string | null
          business_name: string | null
          city: string | null
          city_id: string | null
          created_at: string
          current_stage: string
          deleted_at: string | null
          email: string | null
          full_name: string | null
          id: string
          interest_categories: string[]
          is_active: boolean
          is_deleted: boolean
          is_demo: boolean
          journey: string
          notification_prefs: Json
          onboarding_completed: boolean
          phone: string | null
          project_id: string | null
          referral_code: string | null
          region: string | null
          region_id: string | null
          terms_accepted: boolean
          terms_accepted_at: string | null
          terms_version: string | null
          updated_at: string
          user_type: string
        }
        Insert: {
          address?: string | null
          admin_notes?: string | null
          avatar_url?: string | null
          business_name?: string | null
          city?: string | null
          city_id?: string | null
          created_at?: string
          current_stage?: string
          deleted_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          interest_categories?: string[]
          is_active?: boolean
          is_deleted?: boolean
          is_demo?: boolean
          journey?: string
          notification_prefs?: Json
          onboarding_completed?: boolean
          phone?: string | null
          project_id?: string | null
          referral_code?: string | null
          region?: string | null
          region_id?: string | null
          terms_accepted?: boolean
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
          user_type?: string
        }
        Update: {
          address?: string | null
          admin_notes?: string | null
          avatar_url?: string | null
          business_name?: string | null
          city?: string | null
          city_id?: string | null
          created_at?: string
          current_stage?: string
          deleted_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          interest_categories?: string[]
          is_active?: boolean
          is_deleted?: boolean
          is_demo?: boolean
          journey?: string
          notification_prefs?: Json
          onboarding_completed?: boolean
          phone?: string | null
          project_id?: string | null
          referral_code?: string | null
          region?: string | null
          region_id?: string | null
          terms_accepted?: boolean
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
          user_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          apartment_count: number
          building_count: number
          city: string
          created_at: string
          current_stage: string
          deleted_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_deleted: boolean
          name: string
          status: string
          updated_at: string
        }
        Insert: {
          apartment_count?: number
          building_count?: number
          city: string
          created_at?: string
          current_stage?: string
          deleted_at?: string | null
          id: string
          image_url?: string | null
          is_active?: boolean
          is_deleted?: boolean
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          apartment_count?: number
          building_count?: number
          city?: string
          created_at?: string
          current_stage?: string
          deleted_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_deleted?: boolean
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      regional_councils: {
        Row: {
          created_at: string
          display_order: number
          id: string
          name_he: string
          region_id: string
          slug: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          name_he: string
          region_id: string
          slug: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          name_he?: string
          region_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "regional_councils_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          created_at: string
          display_order: number
          id: string
          name_he: string
          slug: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          name_he: string
          slug: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          name_he?: string
          slug?: string
        }
        Relationships: []
      }
      resident_credit_transactions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          deal_id: string | null
          deposit_id: string | null
          description: string | null
          id: string
          idempotency_key: string | null
          referral_id: string | null
          source: string
          status: string
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          deposit_id?: string | null
          description?: string | null
          id?: string
          idempotency_key?: string | null
          referral_id?: string | null
          source: string
          status?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          deposit_id?: string | null
          description?: string | null
          id?: string
          idempotency_key?: string | null
          referral_id?: string | null
          source?: string
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resident_credit_transactions_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "supplier_referrals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resident_credit_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_credit_wallets: {
        Row: {
          allow_negative: boolean
          available_balance: number
          total_earned: number
          updated_at: string
          used_balance: number
          user_id: string
        }
        Insert: {
          allow_negative?: boolean
          available_balance?: number
          total_earned?: number
          updated_at?: string
          used_balance?: number
          user_id: string
        }
        Update: {
          allow_negative?: boolean
          available_balance?: number
          total_earned?: number
          updated_at?: string
          used_balance?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resident_credit_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          deal_id: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          rating: number
          supplier_id: string
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          deal_id: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          rating: number
          supplier_id: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          deal_id?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          rating?: number
          supplier_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      search_queries: {
        Row: {
          clicked_result_id: string | null
          clicked_result_type: string | null
          created_at: string
          id: string
          query: string
          results_count: number
          session_id: string | null
          user_id: string | null
        }
        Insert: {
          clicked_result_id?: string | null
          clicked_result_type?: string | null
          created_at?: string
          id?: string
          query: string
          results_count?: number
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          clicked_result_id?: string | null
          clicked_result_type?: string | null
          created_at?: string
          id?: string
          query?: string
          results_count?: number
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      supplier_analytics_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          meta: Json | null
          page_url: string | null
          referrer: string | null
          session_id: string | null
          supplier_id: string
          user_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          meta?: Json | null
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          supplier_id: string
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          meta?: Json | null
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          supplier_id?: string
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_analytics_events_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_catalogs: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          file_size: number | null
          file_url: string
          id: string
          kind: string
          name: string
          supplier_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          file_size?: number | null
          file_url: string
          id?: string
          kind?: string
          name: string
          supplier_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          file_size?: number | null
          file_url?: string
          id?: string
          kind?: string
          name?: string
          supplier_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      supplier_categories: {
        Row: {
          assigned_by: string | null
          category_id: string
          created_at: string
          id: string
          is_primary: boolean
          supplier_id: string
        }
        Insert: {
          assigned_by?: string | null
          category_id: string
          created_at?: string
          id?: string
          is_primary?: boolean
          supplier_id: string
        }
        Update: {
          assigned_by?: string | null
          category_id?: string
          created_at?: string
          id?: string
          is_primary?: boolean
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_categories_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_cities: {
        Row: {
          city_id: string
          supplier_id: string
        }
        Insert: {
          city_id: string
          supplier_id: string
        }
        Update: {
          city_id?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_cities_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_cities_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_councils: {
        Row: {
          council_id: string
          supplier_id: string
        }
        Insert: {
          council_id: string
          supplier_id: string
        }
        Update: {
          council_id?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_councils_council_id_fkey"
            columns: ["council_id"]
            isOneToOne: false
            referencedRelation: "regional_councils"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_councils_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_gallery: {
        Row: {
          caption: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string
          media_type: string
          supplier_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
          media_type?: string
          supplier_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
          media_type?: string
          supplier_id?: string
        }
        Relationships: []
      }
      supplier_inquiries: {
        Row: {
          category_id: string | null
          city: string | null
          created_at: string
          deleted_at: string | null
          email: string | null
          full_name: string | null
          id: string
          is_deleted: boolean
          message: string | null
          phone: string | null
          project_id: string | null
          project_name: string | null
          source: string
          status: string
          supplier_id: string
          supplier_notes: string | null
          supplier_starred: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          category_id?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_deleted?: boolean
          message?: string | null
          phone?: string | null
          project_id?: string | null
          project_name?: string | null
          source?: string
          status?: string
          supplier_id: string
          supplier_notes?: string | null
          supplier_starred?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          category_id?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_deleted?: boolean
          message?: string | null
          phone?: string | null
          project_id?: string | null
          project_name?: string | null
          source?: string
          status?: string
          supplier_id?: string
          supplier_notes?: string | null
          supplier_starred?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_inquiries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_referral_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          from_status: string | null
          id: string
          metadata: Json
          referral_id: string | null
          to_status: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          metadata?: Json
          referral_id?: string | null
          to_status?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          metadata?: Json
          referral_id?: string | null
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_referral_audit_log_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "supplier_referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_referrals: {
        Row: {
          cancelled_reason: string | null
          created_at: string
          duplicate_reason: string | null
          duplicate_suspicion: boolean
          fraud_flag: boolean
          id: string
          invitee_email: string | null
          invitee_phone: string | null
          invitee_supplier_id: string | null
          invitee_user_id: string | null
          metadata: Json
          referral_code: string
          referrer_user_id: string
          reward_amount: number | null
          reward_granted_at: string | null
          reward_notified_at: string | null
          reward_transaction_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          cancelled_reason?: string | null
          created_at?: string
          duplicate_reason?: string | null
          duplicate_suspicion?: boolean
          fraud_flag?: boolean
          id?: string
          invitee_email?: string | null
          invitee_phone?: string | null
          invitee_supplier_id?: string | null
          invitee_user_id?: string | null
          metadata?: Json
          referral_code: string
          referrer_user_id: string
          reward_amount?: number | null
          reward_granted_at?: string | null
          reward_notified_at?: string | null
          reward_transaction_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          cancelled_reason?: string | null
          created_at?: string
          duplicate_reason?: string | null
          duplicate_suspicion?: boolean
          fraud_flag?: boolean
          id?: string
          invitee_email?: string | null
          invitee_phone?: string | null
          invitee_supplier_id?: string | null
          invitee_user_id?: string | null
          metadata?: Json
          referral_code?: string
          referrer_user_id?: string
          reward_amount?: number | null
          reward_granted_at?: string | null
          reward_notified_at?: string | null
          reward_transaction_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_referrals_invitee_supplier_id_fkey"
            columns: ["invitee_supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_referrals_referrer_user_id_fkey"
            columns: ["referrer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_referrals_reward_tx_fkey"
            columns: ["reward_transaction_id"]
            isOneToOne: false
            referencedRelation: "resident_credit_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_regions: {
        Row: {
          region_id: string
          supplier_id: string
        }
        Insert: {
          region_id: string
          supplier_id: string
        }
        Update: {
          region_id?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_regions_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_regions_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_tag_assignments: {
        Row: {
          assigned_by: string | null
          auto_assigned: boolean
          created_at: string
          id: string
          supplier_id: string
          tag_id: string
        }
        Insert: {
          assigned_by?: string | null
          auto_assigned?: boolean
          created_at?: string
          id?: string
          supplier_id: string
          tag_id: string
        }
        Update: {
          assigned_by?: string | null
          auto_assigned?: boolean
          created_at?: string
          id?: string
          supplier_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_tag_assignments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "supplier_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_tags: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          display_order: number
          icon: string | null
          id: string
          is_active: boolean
          name_en: string | null
          name_he: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string | null
          id: string
          is_active?: boolean
          name_en?: string | null
          name_he: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_he?: string
        }
        Relationships: []
      }
      suppliers: {
        Row: {
          accepted_terms_at: string | null
          accepted_terms_metadata: Json | null
          accepted_terms_version: string | null
          admin_notified_at: string | null
          approval_status: string
          avg_response_time_hours: number | null
          bank_account_holder: string | null
          bank_account_number: string | null
          bank_branch: string | null
          bank_name: string | null
          billing_notes: string | null
          billing_status: string
          bit_phone: string | null
          business_hours: Json
          business_name: string
          catalog_url: string | null
          categories: string[]
          commission_percent: number
          complaints_count: number
          contact_name: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          email: string | null
          emergency_service: boolean
          employees_count: number | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          is_active: boolean
          is_deleted: boolean
          is_demo: boolean
          is_suspended: boolean
          languages: string[]
          lead_fee: number
          licenses: Json
          logo_url: string | null
          monthly_subscription: number
          offers_products: boolean
          offers_services: boolean
          onboarding_completed_at: string | null
          payment_instructions_note: string | null
          payment_methods: string[]
          phone: string | null
          profile_reminder_sent_at: string | null
          requires_reacceptance: boolean
          serves_all_country: boolean
          service_areas: string[]
          short_description: string | null
          slug: string | null
          success_fee: number
          success_fee_type: string
          successful_redemptions: number
          supplier_kind: string | null
          terms_version: string | null
          trust_score: number
          updated_at: string
          user_id: string | null
          verified_supplier: boolean
          warranty_offered: boolean
          website_url: string | null
          weekend_service: boolean
          whatsapp_url: string | null
          years_experience: number | null
        }
        Insert: {
          accepted_terms_at?: string | null
          accepted_terms_metadata?: Json | null
          accepted_terms_version?: string | null
          admin_notified_at?: string | null
          approval_status?: string
          avg_response_time_hours?: number | null
          bank_account_holder?: string | null
          bank_account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          billing_notes?: string | null
          billing_status?: string
          bit_phone?: string | null
          business_hours?: Json
          business_name: string
          catalog_url?: string | null
          categories?: string[]
          commission_percent?: number
          complaints_count?: number
          contact_name?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          email?: string | null
          emergency_service?: boolean
          employees_count?: number | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_active?: boolean
          is_deleted?: boolean
          is_demo?: boolean
          is_suspended?: boolean
          languages?: string[]
          lead_fee?: number
          licenses?: Json
          logo_url?: string | null
          monthly_subscription?: number
          offers_products?: boolean
          offers_services?: boolean
          onboarding_completed_at?: string | null
          payment_instructions_note?: string | null
          payment_methods?: string[]
          phone?: string | null
          profile_reminder_sent_at?: string | null
          requires_reacceptance?: boolean
          serves_all_country?: boolean
          service_areas?: string[]
          short_description?: string | null
          slug?: string | null
          success_fee?: number
          success_fee_type?: string
          successful_redemptions?: number
          supplier_kind?: string | null
          terms_version?: string | null
          trust_score?: number
          updated_at?: string
          user_id?: string | null
          verified_supplier?: boolean
          warranty_offered?: boolean
          website_url?: string | null
          weekend_service?: boolean
          whatsapp_url?: string | null
          years_experience?: number | null
        }
        Update: {
          accepted_terms_at?: string | null
          accepted_terms_metadata?: Json | null
          accepted_terms_version?: string | null
          admin_notified_at?: string | null
          approval_status?: string
          avg_response_time_hours?: number | null
          bank_account_holder?: string | null
          bank_account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          billing_notes?: string | null
          billing_status?: string
          bit_phone?: string | null
          business_hours?: Json
          business_name?: string
          catalog_url?: string | null
          categories?: string[]
          commission_percent?: number
          complaints_count?: number
          contact_name?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          email?: string | null
          emergency_service?: boolean
          employees_count?: number | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_active?: boolean
          is_deleted?: boolean
          is_demo?: boolean
          is_suspended?: boolean
          languages?: string[]
          lead_fee?: number
          licenses?: Json
          logo_url?: string | null
          monthly_subscription?: number
          offers_products?: boolean
          offers_services?: boolean
          onboarding_completed_at?: string | null
          payment_instructions_note?: string | null
          payment_methods?: string[]
          phone?: string | null
          profile_reminder_sent_at?: string | null
          requires_reacceptance?: boolean
          serves_all_country?: boolean
          service_areas?: string[]
          short_description?: string | null
          slug?: string | null
          success_fee?: number
          success_fee_type?: string
          successful_redemptions?: number
          supplier_kind?: string | null
          terms_version?: string | null
          trust_score?: number
          updated_at?: string
          user_id?: string | null
          verified_supplier?: boolean
          warranty_offered?: boolean
          website_url?: string | null
          weekend_service?: boolean
          whatsapp_url?: string | null
          years_experience?: number | null
        }
        Relationships: []
      }
      suppliers_public_profiles: {
        Row: {
          approval_status: string
          business_name: string
          catalog_url: string | null
          categories: string[]
          created_at: string
          description: string | null
          facebook_url: string | null
          instagram_url: string | null
          is_active: boolean
          logo_url: string | null
          offers_products: boolean
          offers_services: boolean
          phone: string | null
          serves_all_country: boolean
          service_areas: string[]
          short_description: string | null
          slug: string | null
          supplier_id: string
          supplier_kind: string | null
          updated_at: string
          user_id: string | null
          website_url: string | null
          whatsapp_url: string | null
        }
        Insert: {
          approval_status: string
          business_name: string
          catalog_url?: string | null
          categories?: string[]
          created_at?: string
          description?: string | null
          facebook_url?: string | null
          instagram_url?: string | null
          is_active: boolean
          logo_url?: string | null
          offers_products?: boolean
          offers_services?: boolean
          phone?: string | null
          serves_all_country?: boolean
          service_areas?: string[]
          short_description?: string | null
          slug?: string | null
          supplier_id: string
          supplier_kind?: string | null
          updated_at?: string
          user_id?: string | null
          website_url?: string | null
          whatsapp_url?: string | null
        }
        Update: {
          approval_status?: string
          business_name?: string
          catalog_url?: string | null
          categories?: string[]
          created_at?: string
          description?: string | null
          facebook_url?: string | null
          instagram_url?: string | null
          is_active?: boolean
          logo_url?: string | null
          offers_products?: boolean
          offers_services?: boolean
          phone?: string | null
          serves_all_country?: boolean
          service_areas?: string[]
          short_description?: string | null
          slug?: string | null
          supplier_id?: string
          supplier_kind?: string | null
          updated_at?: string
          user_id?: string | null
          website_url?: string | null
          whatsapp_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_public_profiles_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          active_payment_provider: string
          commission_percent: number
          created_at: string
          deposit_default_amount: number
          deposit_max_amount: number | null
          deposit_min_amount: number | null
          id: string
          participation_fee_mode: string
          payment_fee_absorber: string
          supplier_referral_program_enabled: boolean
          supplier_referral_program_ends_at: string | null
          supplier_referral_program_starts_at: string | null
          supplier_referral_reward_amount: number
          support_whatsapp: string | null
          updated_at: string
        }
        Insert: {
          active_payment_provider?: string
          commission_percent?: number
          created_at?: string
          deposit_default_amount?: number
          deposit_max_amount?: number | null
          deposit_min_amount?: number | null
          id?: string
          participation_fee_mode?: string
          payment_fee_absorber?: string
          supplier_referral_program_enabled?: boolean
          supplier_referral_program_ends_at?: string | null
          supplier_referral_program_starts_at?: string | null
          supplier_referral_reward_amount?: number
          support_whatsapp?: string | null
          updated_at?: string
        }
        Update: {
          active_payment_provider?: string
          commission_percent?: number
          created_at?: string
          deposit_default_amount?: number
          deposit_max_amount?: number | null
          deposit_min_amount?: number | null
          id?: string
          participation_fee_mode?: string
          payment_fee_absorber?: string
          supplier_referral_program_enabled?: boolean
          supplier_referral_program_ends_at?: string | null
          supplier_referral_program_starts_at?: string | null
          supplier_referral_reward_amount?: number
          support_whatsapp?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_project_data: {
        Row: {
          budget: Json
          budget_total: number
          current_idx: number
          info: Json
          progress: Json
          project_id: string
          schedule: Json
          tasks: Json
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          budget?: Json
          budget_total?: number
          current_idx?: number
          info?: Json
          progress?: Json
          project_id: string
          schedule?: Json
          tasks?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          budget?: Json
          budget_total?: number
          current_idx?: number
          info?: Json
          progress?: Json
          project_id?: string
          schedule?: Json
          tasks?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_project_data_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_project_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          expires_at: string
          id: string
          invited_by: string
          invited_email: string | null
          invited_phone: string | null
          project_id: string
          role: Database["public"]["Enums"]["user_project_role"]
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invited_by: string
          invited_email?: string | null
          invited_phone?: string | null
          project_id: string
          role?: Database["public"]["Enums"]["user_project_role"]
          token: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string
          invited_email?: string | null
          invited_phone?: string | null
          project_id?: string
          role?: Database["public"]["Enums"]["user_project_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_project_invitations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_project_members: {
        Row: {
          id: string
          joined_at: string
          project_id: string
          role: Database["public"]["Enums"]["user_project_role"]
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          project_id: string
          role?: Database["public"]["Enums"]["user_project_role"]
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          project_id?: string
          role?: Database["public"]["Enums"]["user_project_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_projects: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          project_type: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name?: string
          project_type?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          project_type?: string | null
          updated_at?: string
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
      voucher_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          ip: string | null
          metadata: Json
          user_agent: string | null
          voucher_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          ip?: string | null
          metadata?: Json
          user_agent?: string | null
          voucher_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          ip?: string | null
          metadata?: Json
          user_agent?: string | null
          voucher_id?: string | null
        }
        Relationships: []
      }
      vouchers: {
        Row: {
          code: string
          created_at: string
          deal_id: string
          expires_at: string | null
          id: string
          issued_at: string
          metadata: Json
          project_id: string | null
          redeemed_at: string | null
          redeemed_by_supplier_id: string | null
          reference_number: string
          rotation_secret: string
          status: string
          supplier_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          deal_id: string
          expires_at?: string | null
          id?: string
          issued_at?: string
          metadata?: Json
          project_id?: string | null
          redeemed_at?: string | null
          redeemed_by_supplier_id?: string | null
          reference_number: string
          rotation_secret?: string
          status?: string
          supplier_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          deal_id?: string
          expires_at?: string | null
          id?: string
          issued_at?: string
          metadata?: Json
          project_id?: string | null
          redeemed_at?: string | null
          redeemed_by_supplier_id?: string | null
          reference_number?: string
          rotation_secret?: string
          status?: string
          supplier_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vouchers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_leads: {
        Row: {
          business_name: string | null
          category: string | null
          city: string | null
          created_at: string
          deleted_at: string | null
          full_name: string
          id: string
          is_deleted: boolean
          is_demo: boolean
          lead_type: string
          phone: string
          project_name: string | null
          service_areas: string | null
        }
        Insert: {
          business_name?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          full_name: string
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          lead_type: string
          phone: string
          project_name?: string | null
          service_areas?: string | null
        }
        Update: {
          business_name?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          full_name?: string
          id?: string
          is_deleted?: boolean
          is_demo?: boolean
          lead_type?: string
          phone?: string
          project_name?: string | null
          service_areas?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      participation_fee_revenue: {
        Row: {
          amount: number | null
          created_at: string | null
          deal_id: string | null
          deal_price_snapshot: number | null
          deposit_id: string | null
          paid_at: string | null
          payment_provider:
            | Database["public"]["Enums"]["payment_provider_enum"]
            | null
          platform_fee_amount: number | null
          platform_fee_rule_id: string | null
          refunded_at: string | null
          revenue_month: string | null
          status: Database["public"]["Enums"]["deposit_status"] | null
          supplier_id: string | null
          user_id: string | null
        }
        Insert: {
          amount?: number | null
          created_at?: string | null
          deal_id?: string | null
          deal_price_snapshot?: number | null
          deposit_id?: string | null
          paid_at?: string | null
          payment_provider?:
            | Database["public"]["Enums"]["payment_provider_enum"]
            | null
          platform_fee_amount?: never
          platform_fee_rule_id?: string | null
          refunded_at?: string | null
          revenue_month?: never
          status?: Database["public"]["Enums"]["deposit_status"] | null
          supplier_id?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          deal_id?: string | null
          deal_price_snapshot?: number | null
          deposit_id?: string | null
          paid_at?: string | null
          payment_provider?:
            | Database["public"]["Enums"]["payment_provider_enum"]
            | null
          platform_fee_amount?: never
          platform_fee_rule_id?: string | null
          refunded_at?: string | null
          revenue_month?: never
          status?: Database["public"]["Enums"]["deposit_status"] | null
          supplier_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deposits_platform_fee_rule_id_fkey"
            columns: ["platform_fee_rule_id"]
            isOneToOne: false
            referencedRelation: "platform_fees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposits_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _ensure_credit_wallet: { Args: { _user_id: string }; Returns: undefined }
      _generate_referral_code: { Args: never; Returns: string }
      _normalize_phone: { Args: { _phone: string }; Returns: string }
      _referral_program_active: { Args: never; Returns: boolean }
      _referral_reward_amount: { Args: never; Returns: number }
      _write_referral_audit: {
        Args: {
          _action: string
          _actor_id: string
          _from_status: string
          _metadata?: Json
          _referral_id: string
          _to_status: string
        }
        Returns: undefined
      }
      accept_supplier_terms: {
        Args: { _metadata?: Json; _version: string }
        Returns: boolean
      }
      accept_user_project_invitation: {
        Args: { _token: string }
        Returns: string
      }
      admin_approve_supplier: {
        Args: { _approve?: boolean; _supplier_id: string }
        Returns: Json
      }
      admin_cancel_referral: {
        Args: {
          _allow_negative?: boolean
          _reason: string
          _referral_id: string
          _reverse_unused_credit?: boolean
        }
        Returns: Json
      }
      admin_change_demand_status: {
        Args: { _demand_id: string; _new_status: string; _note?: string }
        Returns: undefined
      }
      admin_close_demand: {
        Args: { _demand_id: string; _reason?: string }
        Returns: undefined
      }
      admin_convert_demand_to_deal: {
        Args: { _demand_id: string; _supplier_id: string; _title: string }
        Returns: string
      }
      admin_decide_committee_request: {
        Args: { _approve: boolean; _id: string; _notes?: string }
        Returns: undefined
      }
      admin_get_supplier_billing: {
        Args: { _supplier_id: string }
        Returns: {
          billing_notes: string
          billing_status: string
          commission_percent: number
          monthly_subscription: number
        }[]
      }
      admin_get_supplier_payment_info: {
        Args: { _supplier_id: string }
        Returns: {
          bank_account_holder: string
          bank_account_number: string
          bank_branch: string
          bank_name: string
          bit_phone: string
          payment_instructions_note: string
        }[]
      }
      admin_invite_suppliers_to_demand: {
        Args: { _demand_id: string; _supplier_ids: string[] }
        Returns: number
      }
      admin_list_supplier_billing: {
        Args: never
        Returns: {
          billing_notes: string
          billing_status: string
          commission_percent: number
          id: string
          monthly_subscription: number
        }[]
      }
      admin_manual_grant_referral_reward: {
        Args: { _referral_id: string }
        Returns: Json
      }
      admin_message_demand_participants: {
        Args: { _body: string; _demand_id: string; _subject: string }
        Returns: number
      }
      admin_override_participation_payment: {
        Args: { _deposit_id: string; _reason: string }
        Returns: undefined
      }
      admin_revoke_committee_role: {
        Args: { _project_id?: string; _reason?: string; _user_id: string }
        Returns: undefined
      }
      admin_set_participation_fee_mode: {
        Args: { _mode: string; _reason: string }
        Returns: string
      }
      admin_update_referral_program_settings: {
        Args: {
          _enabled: boolean
          _ends_at?: string
          _reward_amount: number
          _starts_at?: string
        }
        Returns: Json
      }
      admin_update_supplier_payment_info: {
        Args: {
          _bank_account_holder?: string
          _bank_account_number?: string
          _bank_branch?: string
          _bank_name?: string
          _bit_phone?: string
          _payment_instructions_note?: string
          _supplier_id: string
        }
        Returns: boolean
      }
      advance_referral_for_supplier: {
        Args: { _supplier_id: string; _to_status: string }
        Returns: Json
      }
      approve_lead_and_deposit: {
        Args: { _interest_id: string; _lead_status: string }
        Returns: undefined
      }
      attach_referral_on_supplier_signup: {
        Args: { _code: string; _supplier_user_id?: string }
        Returns: Json
      }
      auto_leave_expired_reapprovals: { Args: never; Returns: number }
      can_edit_user_project: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      can_view_supplier_analytics: {
        Args: { _supplier_id: string }
        Returns: boolean
      }
      category_migration_report: { Args: never; Returns: Json }
      city_category_qualifies: {
        Args: { _category_slug: string; _city_slug: string }
        Returns: boolean
      }
      city_category_suppliers: {
        Args: { _category_slug: string; _city_slug: string }
        Returns: {
          business_name: string
          logo_url: string
          phone: string
          short_description: string
          slug: string
          supplier_id: string
          whatsapp_url: string
        }[]
      }
      claim_referral_reward_notification: {
        Args: { _referral_id: string }
        Returns: boolean
      }
      claim_supplier_profile_by_email: { Args: never; Returns: string }
      close_expired_deals: { Args: never; Returns: number }
      complete_onboarding: {
        Args: {
          _business_name: string
          _city: string
          _full_name: string
          _role: string
        }
        Returns: undefined
      }
      confirm_deposit_received: {
        Args: { _deposit_id: string }
        Returns: undefined
      }
      deal_effective_target: { Args: { _deal_id: string }; Returns: number }
      declare_deposit_paid: {
        Args: { _deposit_id: string; _method: string }
        Returns: undefined
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: { Args: never; Returns: undefined }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_project_member_directory: {
        Args: { p_project_id: string }
        Returns: {
          id: string
          project_id: string
          user_id: string
          role: Database["public"]["Enums"]["user_project_role"]
          joined_at: string
          full_name: string | null
          email: string | null
          avatar_url: string | null
        }[]
      }
      ensure_user_project: { Args: never; Returns: string }
      evaluate_conditional_joiners: {
        Args: { _deal_id: string }
        Returns: undefined
      }
      expire_stale_pending_deposits: {
        Args: { _older_than_minutes?: number }
        Returns: number
      }
      finalize_credit_for_deposit: {
        Args: { _deposit_id: string }
        Returns: Json
      }
      get_admin_demand_kpis: { Args: never; Returns: Json }
      get_committee_dashboard: { Args: { _project_id?: string }; Returns: Json }
      get_deal_interest_count: { Args: { _deal_id: string }; Returns: number }
      get_deal_paid_count: { Args: { _deal_id: string }; Returns: number }
      get_deal_reviews_public: {
        Args: { _deal_id: string }
        Returns: {
          comment: string
          created_at: string
          id: string
          rating: number
        }[]
      }
      get_deal_supplier_payment_info: {
        Args: { _deal_id: string }
        Returns: {
          bank_account_holder: string
          bank_account_number: string
          bank_branch: string
          bank_name: string
          bit_phone: string
          business_name: string
          payment_instructions_note: string
        }[]
      }
      get_landing_stats: {
        Args: never
        Returns: {
          active_deals_count: number
          paid_deposits_count: number
          residents_count: number
          suppliers_count: number
          total_savings: number
        }[]
      }
      get_matching_deals_for_user: {
        Args: { _limit?: number; _stage_filter?: string }
        Returns: {
          deal_id: string
          match_priority: number
        }[]
      }
      get_or_create_referral_code: { Args: never; Returns: Json }
      get_own_supplier_payment_info: {
        Args: never
        Returns: {
          bank_account_holder: string
          bank_account_number: string
          bank_branch: string
          bank_name: string
          bit_phone: string
          payment_instructions_note: string
        }[]
      }
      get_participation_fee_mode: { Args: never; Returns: string }
      get_resident_credit_summary: { Args: never; Returns: Json }
      get_supplier_rating: {
        Args: { _supplier_id: string }
        Returns: {
          avg_rating: number
          review_count: number
        }[]
      }
      get_voucher_resident_profiles: {
        Args: { _user_ids: string[] }
        Returns: {
          full_name: string
          id: string
          project_id: string
        }[]
      }
      grant_referral_reward: { Args: { _referral_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hebrew_to_slug: { Args: { _input: string }; Returns: string }
      is_committee_for_project: {
        Args: { _project_id: string; _user_id?: string }
        Returns: boolean
      }
      is_resident_owner_of_demand: {
        Args: { _demand_id: string }
        Returns: boolean
      }
      is_supplier_for_deal: {
        Args: { _deal_id: string; _user_id?: string }
        Returns: boolean
      }
      is_supplier_invited_to_demand: {
        Args: { _demand_id: string }
        Returns: boolean
      }
      is_supplier_owner: {
        Args: { _supplier_id: string; _user_id?: string }
        Returns: boolean
      }
      is_user_project_member: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      issue_vouchers_for_deal: { Args: { _deal_id: string }; Returns: number }
      join_deal_free: {
        Args: { _deal_id: string; _payload: Json }
        Returns: string
      }
      list_my_credit_transactions: {
        Args: { _limit?: number }
        Returns: {
          amount: number
          created_at: string
          created_by: string | null
          deal_id: string | null
          deposit_id: string | null
          description: string | null
          id: string
          idempotency_key: string | null
          referral_id: string | null
          source: string
          status: string
          type: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "resident_credit_transactions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      list_my_referrals: {
        Args: never
        Returns: {
          cancelled_reason: string | null
          created_at: string
          duplicate_reason: string | null
          duplicate_suspicion: boolean
          fraud_flag: boolean
          id: string
          invitee_email: string | null
          invitee_phone: string | null
          invitee_supplier_id: string | null
          invitee_user_id: string | null
          metadata: Json
          referral_code: string
          referrer_user_id: string
          reward_amount: number | null
          reward_granted_at: string | null
          reward_notified_at: string | null
          reward_transaction_id: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "supplier_referrals"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      list_public_cities: {
        Args: never
        Returns: {
          name_he: string
          slug: string
        }[]
      }
      lock_deal_participation_fee:
        | {
            Args: {
              _base_price: number
              _deal_id: string
              _fee_amount: number
              _rule_id: string
            }
            Returns: {
              base_price: number
              fee_amount: number
              locked_at: string
              rule_id: string
              was_already_locked: boolean
            }[]
          }
        | {
            Args: {
              _base_price: number
              _deal_id: string
              _fee_amount: number
              _rule_id: string
              _source?: string
            }
            Returns: {
              base_price: number
              fee_amount: number
              locked_at: string
              rule_id: string
              source: string
              was_already_locked: boolean
            }[]
          }
      lookup_voucher_for_supplier: { Args: { _code: string }; Returns: Json }
      match_suppliers_for_demand: {
        Args: { _demand_id: string }
        Returns: number
      }
      migrate_supplier_categories_from_legacy: { Args: never; Returns: Json }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      notify_admins: {
        Args: {
          _body: string
          _link?: string
          _metadata?: Json
          _title: string
          _type: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _body: string
          _link?: string
          _metadata?: Json
          _title: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      purge_old_trashed_leads: { Args: never; Returns: Json }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      redeem_voucher: { Args: { _code: string }; Returns: Json }
      refresh_supplier_service_areas: {
        Args: { _supplier_id: string }
        Returns: undefined
      }
      refund_credit_for_deposit: {
        Args: { _deposit_id: string }
        Returns: Json
      }
      release_credit_reservation: {
        Args: { _deposit_id: string }
        Returns: Json
      }
      request_committee_role: {
        Args: { _notes?: string; _project_id: string }
        Returns: string
      }
      request_group_buy: {
        Args: {
          _deal_id: string
          _full_name: string
          _message?: string
          _phone: string
        }
        Returns: string
      }
      reserve_credit_for_deposit: {
        Args: {
          _amount: number
          _deal_id: string
          _deposit_id: string
          _user_id: string
        }
        Returns: Json
      }
      resident_mark_deposit_paid: {
        Args: { _interest_id: string }
        Returns: undefined
      }
      resolve_deal_participation_fee: {
        Args: { _deal_id: string }
        Returns: {
          base_price: number
          currency: string
          fee_amount: number
          reason: string
          rule_id: string
          source: string
        }[]
      }
      resolve_platform_fee: {
        Args: {
          _category_id?: string
          _deal_price: number
          _fee_type?: string
          _listing_type?: string
          _offer_type?: string
        }
        Returns: {
          currency: string
          fee_amount: number
          max_deal_price: number
          min_deal_price: number
          name: string
          rule_id: string
        }[]
      }
      rollback_supplier_categories_migration: { Args: never; Returns: number }
      save_supplier_onboarding:
        | {
            Args: {
              _business_name: string
              _category_ids?: string[]
              _city_ids?: string[]
              _contact_name?: string
              _email?: string
              _logo_url?: string
              _phone?: string
              _region_ids?: string[]
              _serves_all_country?: boolean
              _short_description?: string
            }
            Returns: string
          }
        | {
            Args: {
              _business_name: string
              _category_ids?: string[]
              _city_ids?: string[]
              _completed?: boolean
              _contact_name?: string
              _email?: string
              _logo_url?: string
              _phone?: string
              _region_ids?: string[]
              _serves_all_country?: boolean
              _short_description?: string
            }
            Returns: string
          }
      search_catalog: {
        Args: { _q: string }
        Returns: {
          icon: string
          id: string
          level: number
          name: string
          parent_id: string
          path: string
          score: number
          supplier_count: number
        }[]
      }
      search_global: {
        Args: { _q: string }
        Returns: {
          icon: string
          id: string
          name: string
          result_type: string
          score: number
          slug: string
          subtitle: string
          supplier_count: number
        }[]
      }
      set_deposit_hidden: {
        Args: { _deposit_id: string; _hidden: boolean }
        Returns: undefined
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      sitemap_city_category_combos: {
        Args: never
        Returns: {
          category_slug: string
          city_slug: string
          supplier_count: number
        }[]
      }
      slugify_text: { Args: { _input: string }; Returns: string }
      supplier_analytics_search_terms: {
        Args: {
          _from: string
          _limit?: number
          _supplier_id: string
          _to: string
        }
        Returns: {
          count: number
          query: string
        }[]
      }
      supplier_analytics_sources: {
        Args: { _from: string; _supplier_id: string; _to: string }
        Returns: {
          count: number
          source: string
        }[]
      }
      supplier_analytics_summary: {
        Args: { _from: string; _supplier_id: string; _to: string }
        Returns: {
          current_count: number
          event_type: string
          previous_count: number
        }[]
      }
      supplier_analytics_timeseries: {
        Args: { _from: string; _supplier_id: string; _to: string }
        Returns: {
          calls: number
          day: string
          views: number
          whatsapp: number
        }[]
      }
      supplier_confirm_deposit: {
        Args: { _interest_id: string }
        Returns: undefined
      }
      supplier_dispute_deposit: {
        Args: { _interest_id: string; _reason?: string }
        Returns: undefined
      }
      supplier_restore_inquiry: {
        Args: { _inquiry_id: string }
        Returns: undefined
      }
      supplier_restore_interest: {
        Args: { _interest_id: string }
        Returns: undefined
      }
      supplier_soft_delete_inquiry: {
        Args: { _inquiry_id: string }
        Returns: undefined
      }
      supplier_soft_delete_interest: {
        Args: { _interest_id: string }
        Returns: undefined
      }
      supplier_stats: {
        Args: { _days?: number; _supplier_id: string }
        Returns: {
          count: number
          event_type: string
        }[]
      }
      supplier_update_interest_meta: {
        Args: { _interest_id: string; _notes?: string; _starred?: boolean }
        Returns: undefined
      }
      transfer_user_project_ownership: {
        Args: { _project_id: string; _to_user: string }
        Returns: undefined
      }
      user_can_review: {
        Args: { _deal_id: string; _user_id: string }
        Returns: boolean
      }
      user_participates_in_deal: {
        Args: { _deal_id: string; _user_id?: string }
        Returns: boolean
      }
      user_primary_project_id: { Args: { _user_id: string }; Returns: string }
      user_project_role_of: {
        Args: { _project_id: string; _user_id: string }
        Returns: Database["public"]["Enums"]["user_project_role"]
      }
      viewer_insert_allowed: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "resident" | "supplier" | "committee"
      deposit_status:
        | "pending"
        | "paid"
        | "failed"
        | "cancelled"
        | "refunded"
        | "awaiting_confirmation"
        | "expired"
      payment_provider_enum:
        | "grow"
        | "cardcom"
        | "grow_make"
        | "stripe"
        | "direct_to_supplier"
        | "manual"
        | "credit"
      user_project_role: "owner" | "partner" | "viewer"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "resident", "supplier", "committee"],
      deposit_status: [
        "pending",
        "paid",
        "failed",
        "cancelled",
        "refunded",
        "awaiting_confirmation",
        "expired",
      ],
      payment_provider_enum: [
        "grow",
        "cardcom",
        "grow_make",
        "stripe",
        "direct_to_supplier",
        "manual",
        "credit",
      ],
      user_project_role: ["owner", "partner", "viewer"],
    },
  },
} as const
