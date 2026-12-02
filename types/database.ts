
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "addresses": {
                  Row: {
                    "city": string,"country": string,"created_at": string,"id": string,"is_default": boolean,"name": string,"phone": string | null,"postal_code": string,"street": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city": string,"country": string,"created_at"?: string,"id"?: string,"is_default"?: boolean,"name": string,"phone"?: string | null,"postal_code": string,"street": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "city"?: string,"country"?: string,"created_at"?: string,"id"?: string,"is_default"?: boolean,"name"?: string,"phone"?: string | null,"postal_code"?: string,"street"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "addresses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"brands": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"logo_url": string | null,"name": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"logo_url"?: string | null,"name": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"logo_url"?: string | null,"name"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"bundle_items": {
                  Row: {
                    "bundle_id": string,"quantity": number,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bundle_id": string,"quantity"?: number,"variant_id": string
                  }
                  Update: {
                    "bundle_id"?: string,"quantity"?: number,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bundle_items_bundle_id_fkey"
      columns: ["bundle_id"]
isOneToOne: false
      referencedRelation: "bundles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bundle_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"bundles": {
                  Row: {
                    "bundle_price": number,"created_at": string,"id": string,"image_url": string | null,"is_active": boolean,"slug": string,"sort_order": number,"translations": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "bundle_price": number,"created_at"?: string,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"slug": string,"sort_order"?: number,"translations"?: NonNullable<Json>
                  }
                  Update: {
                    "bundle_price"?: number,"created_at"?: string,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"slug"?: string,"sort_order"?: number,"translations"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"cart_items": {
                  Row: {
                    "added_at": string,"cart_id": string,"quantity": number,"unit_price_seen": number,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"cart_id": string,"quantity": number,"unit_price_seen"?: number,"variant_id": string
                  }
                  Update: {
                    "added_at"?: string,"cart_id"?: string,"quantity"?: number,"unit_price_seen"?: number,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cart_items_cart_id_fkey"
      columns: ["cart_id"]
isOneToOne: false
      referencedRelation: "carts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cart_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"carts": {
                  Row: {
                    "created_at": string,"currency": string,"expires_at": string,"id": string,"promo_code_id": string | null,"session_token": string | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"expires_at"?: string,"id"?: string,"promo_code_id"?: string | null,"session_token"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"expires_at"?: string,"id"?: string,"promo_code_id"?: string | null,"session_token"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "carts_promo_code_id_fkey"
      columns: ["promo_code_id"]
isOneToOne: false
      referencedRelation: "promo_codes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "carts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"id": string,"image_url": string | null,"is_active": boolean,"parent_id": string | null,"slug": string,"sort_order": number,"spec_schema": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"parent_id"?: string | null,"slug": string,"sort_order"?: number,"spec_schema"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"parent_id"?: string | null,"slug"?: string,"sort_order"?: number,"spec_schema"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"category_translations": {
                  Row: {
                    "category_id": string,"description": string | null,"locale": Database["public"]['Enums']["locale"],"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"description"?: string | null,"locale": Database["public"]['Enums']["locale"],"name": string
                  }
                  Update: {
                    "category_id"?: string,"description"?: string | null,"locale"?: Database["public"]['Enums']["locale"],"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_translations_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"deletion_requests": {
                  Row: {
                    "id": string,"processed_at": string | null,"reason": string | null,"requested_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"processed_at"?: string | null,"reason"?: string | null,"requested_at"?: string,"user_id": string
                  }
                  Update: {
                    "id"?: string,"processed_at"?: string | null,"reason"?: string | null,"requested_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "deletion_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"newsletter_subscribers": {
                  Row: {
                    "consent_at": string,"created_at": string,"email": string,"id": string,"locale": Database["public"]['Enums']["locale"],"source": string | null,"confirm_token": string | null,"confirmed_at": string | null,"unsubscribed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at"?: string,"created_at"?: string,"email": string,"id"?: string,"locale"?: Database["public"]['Enums']["locale"],"source"?: string | null,"confirm_token"?: string | null,"confirmed_at"?: string | null,"unsubscribed_at"?: string | null
                  }
                  Update: {
                    "consent_at"?: string,"created_at"?: string,"email"?: string,"id"?: string,"locale"?: Database["public"]['Enums']["locale"],"source"?: string | null,"confirm_token"?: string | null,"confirmed_at"?: string | null,"unsubscribed_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"order_items": {
                  Row: {
                    "id": string,"image_url_snapshot": string | null,"line_total": number,"order_id": string,"product_id": string | null,"product_name_snapshot": string,"quantity": number,"sku_snapshot": string,"unit_price": number,"variant_id": string | null,"variant_label_snapshot": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"image_url_snapshot"?: string | null,"line_total": number,"order_id": string,"product_id"?: string | null,"product_name_snapshot": string,"quantity": number,"sku_snapshot": string,"unit_price": number,"variant_id"?: string | null,"variant_label_snapshot"?: string | null
                  }
                  Update: {
                    "id"?: string,"image_url_snapshot"?: string | null,"line_total"?: number,"order_id"?: string,"product_id"?: string | null,"product_name_snapshot"?: string,"quantity"?: number,"sku_snapshot"?: string,"unit_price"?: number,"variant_id"?: string | null,"variant_label_snapshot"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"from_status": Database["public"]['Enums']["order_status"] | null,"id": number,"note": string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: never,"note"?: string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: never,"note"?: string | null,"order_id"?: string,"to_status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "access_token": string,"admin_note": string | null,"billing_address": Json | null,"created_at": string,"currency": string,"customer_note": string | null,"discount_total": number,"email": string,"expires_at": string | null,"grand_total": number,"id": string,"locale": Database["public"]['Enums']["locale"],"order_number": string,"payment_method": Database["public"]['Enums']["payment_method"],"payment_status": Database["public"]['Enums']["payment_status"],"promo_code": string | null,"promo_code_id": string | null,"shipping_address": NonNullable<Json>,"shipping_method": Database["public"]['Enums']["shipping_method"],"shipping_total": number,"status": Database["public"]['Enums']["order_status"],"stripe_payment_intent": string | null,"stripe_session_id": string | null,"subtotal": number,"tax_rate": number,"tax_total": number,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "access_token"?: string,"admin_note"?: string | null,"billing_address"?: Json | null,"created_at"?: string,"currency"?: string,"customer_note"?: string | null,"discount_total"?: number,"email": string,"expires_at"?: string | null,"grand_total": number,"id"?: string,"locale"?: Database["public"]['Enums']["locale"],"order_number": string,"payment_method": Database["public"]['Enums']["payment_method"],"payment_status"?: Database["public"]['Enums']["payment_status"],"promo_code"?: string | null,"promo_code_id"?: string | null,"shipping_address": NonNullable<Json>,"shipping_method"?: Database["public"]['Enums']["shipping_method"],"shipping_total"?: number,"status": Database["public"]['Enums']["order_status"],"stripe_payment_intent"?: string | null,"stripe_session_id"?: string | null,"subtotal": number,"tax_rate"?: number,"tax_total"?: number,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "access_token"?: string,"admin_note"?: string | null,"billing_address"?: Json | null,"created_at"?: string,"currency"?: string,"customer_note"?: string | null,"discount_total"?: number,"email"?: string,"expires_at"?: string | null,"grand_total"?: number,"id"?: string,"locale"?: Database["public"]['Enums']["locale"],"order_number"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"payment_status"?: Database["public"]['Enums']["payment_status"],"promo_code"?: string | null,"promo_code_id"?: string | null,"shipping_address"?: NonNullable<Json>,"shipping_method"?: Database["public"]['Enums']["shipping_method"],"shipping_total"?: number,"status"?: Database["public"]['Enums']["order_status"],"stripe_payment_intent"?: string | null,"stripe_session_id"?: string | null,"subtotal"?: number,"tax_rate"?: number,"tax_total"?: number,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_promo_code_id_fkey"
      columns: ["promo_code_id"]
isOneToOne: false
      referencedRelation: "promo_codes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": NonNullable<Json>,"created_at": string,"id": string,"product_id": string,"sort_order": number,"storage_path": string | null,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"product_id": string,"sort_order"?: number,"storage_path"?: string | null,"url": string
                  }
                  Update: {
                    "alt"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"product_id"?: string,"sort_order"?: number,"storage_path"?: string | null,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_translations": {
                  Row: {
                    "description": string | null,"features": NonNullable<Json>,"locale": Database["public"]['Enums']["locale"],"name": string,"product_id": string,"search": unknown,"seo_description": string | null,"seo_title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"features"?: NonNullable<Json>,"locale": Database["public"]['Enums']["locale"],"name": string,"product_id": string,"search"?: never,"seo_description"?: string | null,"seo_title"?: string | null
                  }
                  Update: {
                    "description"?: string | null,"features"?: NonNullable<Json>,"locale"?: Database["public"]['Enums']["locale"],"name"?: string,"product_id"?: string,"search"?: never,"seo_description"?: string | null,"seo_title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_translations_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "color_hex": string | null,"color_key": string | null,"created_at": string,"id": string,"is_active": boolean,"low_stock_threshold": number,"price_override": number | null,"product_id": string,"size": string | null,"sku": string,"sort_order": number,"stock_quantity": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color_hex"?: string | null,"color_key"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"low_stock_threshold"?: number,"price_override"?: number | null,"product_id": string,"size"?: string | null,"sku": string,"sort_order"?: number,"stock_quantity"?: number,"updated_at"?: string
                  }
                  Update: {
                    "color_hex"?: string | null,"color_key"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"low_stock_threshold"?: number,"price_override"?: number | null,"product_id"?: string,"size"?: string | null,"sku"?: string,"sort_order"?: number,"stock_quantity"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "badges": (string)[],"base_price": number,"brand_id": string | null,"category_id": string | null,"compare_at_price": number | null,"created_at": string,"id": string,"is_active": boolean,"is_featured": boolean,"model_3d_type": Database["public"]['Enums']["model_3d_type"],"model_url": string | null,"rating_avg": number,"rating_count": number,"slug": string,"sold_count": number,"specs": NonNullable<Json>,"updated_at": string,"weight_g": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "badges"?: (string)[],"base_price": number,"brand_id"?: string | null,"category_id"?: string | null,"compare_at_price"?: number | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"model_3d_type"?: Database["public"]['Enums']["model_3d_type"],"model_url"?: string | null,"rating_avg"?: number,"rating_count"?: number,"slug": string,"sold_count"?: number,"specs"?: NonNullable<Json>,"updated_at"?: string,"weight_g"?: number | null
                  }
                  Update: {
                    "badges"?: (string)[],"base_price"?: number,"brand_id"?: string | null,"category_id"?: string | null,"compare_at_price"?: number | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"model_3d_type"?: Database["public"]['Enums']["model_3d_type"],"model_url"?: string | null,"rating_avg"?: number,"rating_count"?: number,"slug"?: string,"sold_count"?: number,"specs"?: NonNullable<Json>,"updated_at"?: string,"weight_g"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brands"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"deletion_requested_at": string | null,"full_name": string | null,"id": string,"phone": string | null,"preferred_locale": Database["public"]['Enums']["locale"],"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deletion_requested_at"?: string | null,"full_name"?: string | null,"id": string,"phone"?: string | null,"preferred_locale"?: Database["public"]['Enums']["locale"],"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deletion_requested_at"?: string | null,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"preferred_locale"?: Database["public"]['Enums']["locale"],"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"promo_codes": {
                  Row: {
                    "code": string,"created_at": string,"ends_at": string | null,"id": string,"is_active": boolean,"min_order_amount": number,"starts_at": string | null,"type": Database["public"]['Enums']["promo_type"],"updated_at": string,"usage_limit": number | null,"used_count": number,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"min_order_amount"?: number,"starts_at"?: string | null,"type": Database["public"]['Enums']["promo_type"],"updated_at"?: string,"usage_limit"?: number | null,"used_count"?: number,"value"?: number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"min_order_amount"?: number,"starts_at"?: string | null,"type"?: Database["public"]['Enums']["promo_type"],"updated_at"?: string,"usage_limit"?: number | null,"used_count"?: number,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                },"questions": {
                  Row: {
                    "answer": string | null,"answered_at": string | null,"body": string,"created_at": string,"id": string,"is_published": boolean,"locale": Database["public"]['Enums']["locale"],"product_id": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "answer"?: string | null,"answered_at"?: string | null,"body": string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"locale"?: Database["public"]['Enums']["locale"],"product_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "answer"?: string | null,"answered_at"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"locale"?: Database["public"]['Enums']["locale"],"product_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "count": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"key": string,"window_start": string
                  }
                  Update: {
                    "count"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reviews": {
                  Row: {
                    "author_name": string,"body": string,"created_at": string,"id": string,"is_approved": boolean,"locale": Database["public"]['Enums']["locale"],"product_id": string,"rating": number,"title": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name": string,"body": string,"created_at"?: string,"id"?: string,"is_approved"?: boolean,"locale"?: Database["public"]['Enums']["locale"],"product_id": string,"rating": number,"title"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "author_name"?: string,"body"?: string,"created_at"?: string,"id"?: string,"is_approved"?: boolean,"locale"?: Database["public"]['Enums']["locale"],"product_id"?: string,"rating"?: number,"title"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_movements": {
                  Row: {
                    "admin_id": string | null,"created_at": string,"delta": number,"id": number,"note": string | null,"order_id": string | null,"reason": Database["public"]['Enums']["stock_reason"],"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id"?: string | null,"created_at"?: string,"delta": number,"id"?: never,"note"?: string | null,"order_id"?: string | null,"reason": Database["public"]['Enums']["stock_reason"],"variant_id": string
                  }
                  Update: {
                    "admin_id"?: string | null,"created_at"?: string,"delta"?: number,"id"?: never,"note"?: string | null,"order_id"?: string | null,"reason"?: Database["public"]['Enums']["stock_reason"],"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_notifications": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"locale": Database["public"]['Enums']["locale"],"notified_at": string | null,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"locale"?: Database["public"]['Enums']["locale"],"notified_at"?: string | null,"variant_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"locale"?: Database["public"]['Enums']["locale"],"notified_at"?: string | null,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_notifications_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"store_settings": {
                  Row: {
                    "bank_details": NonNullable<Json>,"enabled_payment_methods": (Database["public"]['Enums']["payment_method"])[],"express_shipping_rate": number,"flat_shipping_rate": number,"free_shipping_threshold": number,"home_country": string,"id": boolean,"low_stock_email_alerts": boolean,"prices_include_vat": boolean,"shipping_countries": (string)[],"store_email": string | null,"updated_at": string,"usd_rate": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_details"?: NonNullable<Json>,"enabled_payment_methods"?: (Database["public"]['Enums']["payment_method"])[],"express_shipping_rate"?: number,"flat_shipping_rate"?: number,"free_shipping_threshold"?: number,"home_country"?: string,"id"?: boolean,"low_stock_email_alerts"?: boolean,"prices_include_vat"?: boolean,"shipping_countries"?: (string)[],"store_email"?: string | null,"updated_at"?: string,"usd_rate"?: number
                  }
                  Update: {
                    "bank_details"?: NonNullable<Json>,"enabled_payment_methods"?: (Database["public"]['Enums']["payment_method"])[],"express_shipping_rate"?: number,"flat_shipping_rate"?: number,"free_shipping_threshold"?: number,"home_country"?: string,"id"?: boolean,"low_stock_email_alerts"?: boolean,"prices_include_vat"?: boolean,"shipping_countries"?: (string)[],"store_email"?: string | null,"updated_at"?: string,"usd_rate"?: number
                  }
                  Relationships: [
                    
                  ]
                },"stripe_events": {
                  Row: {
                    "id": string,"processed_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"processed_at"?: string,"type": string
                  }
                  Update: {
                    "id"?: string,"processed_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vat_rates": {
                  Row: {
                    "country": string,"rate": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "country": string,"rate": number,"updated_at"?: string
                  }
                  Update: {
                    "country"?: string,"rate"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"wishlists": {
                  Row: {
                    "created_at": string,"id": string,"product_id": string,"session_token": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"product_id": string,"session_token"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"product_id"?: string,"session_token"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "wishlists_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wishlists_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_set_stock":
{ Args: { "p_note"?: string,"p_quantity": number,"p_reason"?: Database["public"]['Enums']["stock_reason"],"p_variant_id": string }; Returns: number
                           },
"cancel_order":
{ Args: { "p_order_id": string,"p_reason"?: string }; Returns: Database["public"]['Enums']["order_status"]
                           },
"check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"expire_pending_orders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"has_purchased":
{ Args: { "p_product_id": string }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_service_role":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"mark_payment_received":
{ Args: { "p_note"?: string,"p_order_id": string }; Returns: undefined
                           },
"merge_carts":
{ Args: { "p_session_token": string,"p_user_id": string }; Returns: string
                           },
"order_transition_allowed":
{ Args: { "p_from": Database["public"]['Enums']["order_status"],"p_to": Database["public"]['Enums']["order_status"] }; Returns: boolean
                           },
"place_order":
{ Args: { "p_cart_id": string,"p_checkout": Json }; Returns: Json
                           },
"price_for_country":
{ Args: { "p_base": number,"p_dest_rate": number,"p_home_rate": number }; Returns: number
                           },
"promo_discount":
{ Args: { "p": Omit<Database["public"]['Tables']["promo_codes"]['Row'], Database["public"]['Tables']["promo_codes"]['ComputedFields']>,"p_subtotal": number }; Returns: number
                           },
"promo_error":
{ Args: { "p": Omit<Database["public"]['Tables']["promo_codes"]['Row'], Database["public"]['Tables']["promo_codes"]['ComputedFields']>,"p_subtotal": number }; Returns: string
                           },
"restock_variant":
{ Args: { "p_delta": number,"p_note"?: string,"p_reason"?: Database["public"]['Enums']["stock_reason"],"p_variant_id": string }; Returns: number
                           },
"set_order_status":
{ Args: { "p_note"?: string,"p_order_id": string,"p_to": Database["public"]['Enums']["order_status"] }; Returns: Database["public"]['Enums']["order_status"]
                           },
"validate_promo":
{ Args: { "p_code": string,"p_subtotal": number }; Returns: Json
                           }
          }
          Enums: {
            "locale": "en"|"de"|"ru","model_3d_type": "none"|"rod"|"reel"|"tent"|"lantern"|"backpack"|"lure"|"sleepingbag"|"stove","order_status": "pending_payment"|"paid"|"processing"|"shipped"|"delivered"|"cancelled"|"refunded","payment_method": "stripe"|"cash_on_delivery"|"bank_transfer","payment_status": "unpaid"|"pending"|"paid"|"failed"|"refunded","promo_type": "percent"|"fixed"|"free_shipping","shipping_method": "standard"|"express","stock_reason": "restock"|"order"|"order_cancelled"|"manual_adjustment"|"return","user_role": "customer"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "locale": ["en", "de", "ru"],"model_3d_type": ["none", "rod", "reel", "tent", "lantern", "backpack", "lure", "sleepingbag", "stove"],"order_status": ["pending_payment", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"],"payment_method": ["stripe", "cash_on_delivery", "bank_transfer"],"payment_status": ["unpaid", "pending", "paid", "failed", "refunded"],"promo_type": ["percent", "fixed", "free_shipping"],"shipping_method": ["standard", "express"],"stock_reason": ["restock", "order", "order_cancelled", "manual_adjustment", "return"],"user_role": ["customer", "admin"]
          }
        }
} as const
