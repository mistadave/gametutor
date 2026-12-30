
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "games": {
                  Row: {
                    "created_at": string,"extra_genres": (Database["public"]['Enums']["genre"])[],"id": string,"is_hidden": boolean,"main_genre": Database["public"]['Enums']["genre"],"name": string,"platforms": (Database["public"]['Enums']["platform"])[],"provider": string,"provider_id": string,"slug": string,"status": Database["public"]['Enums']["game_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"extra_genres"?: (Database["public"]['Enums']["genre"])[],"id"?: string,"is_hidden"?: boolean,"main_genre"?: Database["public"]['Enums']["genre"],"name": string,"platforms"?: (Database["public"]['Enums']["platform"])[],"provider": string,"provider_id": string,"slug": string,"status"?: Database["public"]['Enums']["game_status"]
                  }
                  Update: {
                    "created_at"?: string,"extra_genres"?: (Database["public"]['Enums']["genre"])[],"id"?: string,"is_hidden"?: boolean,"main_genre"?: Database["public"]['Enums']["genre"],"name"?: string,"platforms"?: (Database["public"]['Enums']["platform"])[],"provider"?: string,"provider_id"?: string,"slug"?: string,"status"?: Database["public"]['Enums']["game_status"]
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "id": string,"pseudonym": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"pseudonym"?: string | null
                  }
                  Update: {
                    "id"?: string,"pseudonym"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "account_role":
{ Args: { "p_email": string }; Returns: string
                           },
"add_link":
{ Args: { "p_description"?: string,"p_language": Database["public"]['Enums']["link_language"],"p_slug": string,"p_tags"?: (string)[],"p_title": string,"p_type": Database["public"]['Enums']["link_type"],"p_url": string }; Returns: {
              "link_id": string,"link_title": string,"outcome": string
            }[]
                           },
"admin_hidden_game":
{ Args: { "p_slug": string }; Returns: {
              "extra_genres": (Database["public"]['Enums']["genre"])[],"id": string,"main_genre": Database["public"]['Enums']["genre"],"name": string,"platforms": (Database["public"]['Enums']["platform"])[],"provider": string,"provider_id": string,"slug": string
            }[]
                           },
"admin_hidden_game_links":
{ Args: { "p_slug": string }; Returns: {
              "can_vote": boolean,"created_at": string,"description": string,"id": string,"language": Database["public"]['Enums']["link_language"],"pseudonym": string,"removal_reason": string,"removed_at": string,"tags": (string)[],"title": string,"type": Database["public"]['Enums']["link_type"],"upvotes": number,"url": string,"voted": boolean
            }[]
                           },
"admin_hidden_games":
{ Args: Record<PropertyKey, never>; Returns: {
              "extra_genres": (Database["public"]['Enums']["genre"])[],"id": string,"main_genre": Database["public"]['Enums']["genre"],"name": string,"platforms": (Database["public"]['Enums']["platform"])[],"provider": string,"provider_id": string,"slug": string
            }[]
                           },
"admin_list_accounts":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"joined_at": string,"link_sent_at": string,"pseudonym": string,"role": string,"suspended_at": string,"suspension_reason": string,"user_id": string
            }[]
                           },
"admin_open_link_reports":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"game_name": string,"link_id": string,"link_title": string,"note": string,"reason": Database["public"]['Enums']["report_reason"],"report_id": string
            }[]
                           },
"admin_pending_game_proposals":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"extra_genres": (Database["public"]['Enums']["genre"])[],"game_id": string,"main_genre": Database["public"]['Enums']["genre"],"name": string,"platforms": (Database["public"]['Enums']["platform"])[],"qid": string
            }[]
                           },
"admin_reinstate":
{ Args: { "p_user": string }; Returns: undefined
                           },
"admin_remove_invite":
{ Args: { "p_user": string }; Returns: undefined
                           },
"admin_remove_link":
{ Args: { "p_id": string,"p_reason": string }; Returns: undefined
                           },
"admin_resolve_link_report":
{ Args: { "p_action": string,"p_reason"?: string,"p_report_id": string }; Returns: string
                           },
"admin_restore_link":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_review_game_proposal":
{ Args: { "p_approve": boolean,"p_id": string,"p_reason"?: string }; Returns: Database["public"]['Enums']["game_status"]
                           },
"admin_set_game_hidden":
{ Args: { "p_hidden": boolean,"p_id": string }; Returns: undefined
                           },
"admin_suspend":
{ Args: { "p_reason": string,"p_user": string }; Returns: undefined
                           },
"change_pseudonym":
{ Args: { "p_pseudonym": string }; Returns: undefined
                           },
"claim_admin_notifications":
{ Args: { "p_limit": number }; Returns: {
              "attempt": number,"claim_id": string,"id": string,"kind": string
            }[]
                           },
"delete_link":
{ Args: { "p_id": string }; Returns: undefined
                           },
"finish_admin_notification":
{ Args: { "p_claim_id": string,"p_id": string,"p_result": string,"p_retry_after_seconds"?: number }; Returns: boolean
                           },
"game_link_rankings":
{ Args: Record<PropertyKey, never>; Returns: {
              "popular": number,"slug": string,"trending": number
            }[]
                           },
"game_links":
{ Args: { "p_slug": string }; Returns: {
              "can_vote": boolean,"created_at": string,"description": string,"id": string,"language": Database["public"]['Enums']["link_language"],"pseudonym": string,"removal_reason": string,"removed_at": string,"tags": (string)[],"title": string,"type": Database["public"]['Enums']["link_type"],"upvotes": number,"url": string,"voted": boolean
            }[]
                           },
"game_proposal_lookup":
{ Args: { "p_qids": (string)[] }; Returns: {
              "qid": string,"status": Database["public"]['Enums']["game_status"]
            }[]
                           },
"join_portal":
{ Args: { "p_guidelines_version": number,"p_pseudonym": string }; Returns: undefined
                           },
"link_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "links": number,"slug": string
            }[]
                           },
"link_tags":
{ Args: Record<PropertyKey, never>; Returns: {
              "tag": string,"uses": number
            }[]
                           },
"my_account":
{ Args: Record<PropertyKey, never>; Returns: {
              "is_admin": boolean,"joined": boolean,"pseudonym": string,"suspension_reason": string
            }[]
                           },
"my_game_proposals":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"game_id": string,"name": string,"rejection_reason": string,"reviewed_at": string,"slug": string,"status": Database["public"]['Enums']["game_status"]
            }[]
                           },
"my_links":
{ Args: Record<PropertyKey, never>; Returns: {
              "can_vote": boolean,"created_at": string,"description": string,"game_name": string,"game_slug": string,"id": string,"language": Database["public"]['Enums']["link_language"],"pseudonym": string,"removal_reason": string,"removed_at": string,"tags": (string)[],"title": string,"type": Database["public"]['Enums']["link_type"],"upvotes": number,"url": string,"voted": boolean
            }[]
                           },
"report_link":
{ Args: { "p_link_id": string,"p_note"?: string,"p_reason": Database["public"]['Enums']["report_reason"] }; Returns: {
              "outcome": string,"report_id": string
            }[]
                           },
"set_admin":
{ Args: { "p_user": string }; Returns: boolean
                           },
"set_link_vote":
{ Args: { "p_id": string,"p_voted": boolean }; Returns: {
              "upvotes": number,"voted": boolean
            }[]
                           },
"submit_game_proposal":
{ Args: { "p_actor": string,"p_extra_genres": (Database["public"]['Enums']["genre"])[],"p_main_genre": Database["public"]['Enums']["genre"],"p_name": string,"p_platforms": (Database["public"]['Enums']["platform"])[],"p_qid": string }; Returns: {
              "game_id": string,"status": Database["public"]['Enums']["game_status"],"submitted": boolean
            }[]
                           },
"update_link":
{ Args: { "p_description": string,"p_id": string,"p_language": Database["public"]['Enums']["link_language"],"p_tags": (string)[],"p_title": string,"p_type": Database["public"]['Enums']["link_type"] }; Returns: undefined
                           }
          }
          Enums: {
            "game_status": "proposed"|"approved"|"rejected","genre": "action"|"adventure"|"mmo"|"moba"|"platformer"|"puzzle"|"racing"|"rpg"|"sandbox"|"shooter"|"simulation"|"sports"|"strategy"|"other","link_language": "de"|"en"|"fr"|"it"|"other","link_type": "video"|"article"|"wiki"|"forum"|"tool"|"other","platform": "pc"|"playstation"|"xbox"|"nintendo"|"mobile","report_reason": "broken"|"wrong_game"|"spam"|"breaks_guidelines"|"other"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "game_status": ["proposed", "approved", "rejected"],"genre": ["action", "adventure", "mmo", "moba", "platformer", "puzzle", "racing", "rpg", "sandbox", "shooter", "simulation", "sports", "strategy", "other"],"link_language": ["de", "en", "fr", "it", "other"],"link_type": ["video", "article", "wiki", "forum", "tool", "other"],"platform": ["pc", "playstation", "xbox", "nintendo", "mobile"],"report_reason": ["broken", "wrong_game", "spam", "breaks_guidelines", "other"]
          }
        }
} as const
