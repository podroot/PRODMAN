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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      projects: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          team_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          team_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          team_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee: string | null
          created_at: string
          description: string | null
          design_cad_drawings: boolean | null
          design_cad_drawings_assignee: string | null
          design_cad_model: boolean | null
          design_cad_model_assignee: string | null
          design_defs: boolean | null
          design_defs_assignee: string | null
          design_drn: boolean | null
          design_drn_assignee: string | null
          design_level_1: boolean | null
          design_level_2: boolean | null
          design_level_3: boolean | null
          design_level_4: boolean | null
          design_progress: number | null
          design_requirements: boolean | null
          design_requirements_assignee: string | null
          design_test_defs: boolean | null
          design_test_defs_assignee: string | null
          design_test_model: boolean | null
          design_test_model_assignee: string | null
          drawing_number: string | null
          ed_stage: string | null
          end_date: string | null
          id: string
          inventory: string | null
          is_milestone: boolean
          item_number: string | null
          level_1_complete: boolean | null
          level_2_complete: boolean | null
          level_3_complete: boolean | null
          level_4_complete: boolean | null
          manufacture_level_1: boolean | null
          manufacture_level_2: boolean | null
          manufacture_level_3: boolean | null
          manufacture_level_4: boolean | null
          manufacture_progress: number | null
          material: string | null
          mes_l1: string | null
          mes_l2: string | null
          mes_l3: string | null
          mes_l4: string | null
          name: string
          parent_id: string | null
          part_number: string | null
          parts_bom: Json | null
          position: number
          progress: number
          project_id: string
          start_date: string | null
          team_id: string | null
          test_data: string | null
          test_final_qualification: boolean | null
          test_final_qualification_assignee: string | null
          test_level_1: boolean | null
          test_level_2: boolean | null
          test_level_3: boolean | null
          test_level_4: boolean | null
          test_planning: boolean | null
          test_planning_assignee: string | null
          test_progress: number | null
          test_qualification: boolean | null
          test_qualification_assignee: string | null
          test_setup: boolean | null
          test_setup_assignee: string | null
          test_tda_report: boolean | null
          test_tda_report_assignee: string | null
          updated_at: string
          vendor_name: string | null
        }
        Insert: {
          assignee?: string | null
          created_at?: string
          description?: string | null
          design_cad_drawings?: boolean | null
          design_cad_drawings_assignee?: string | null
          design_cad_model?: boolean | null
          design_cad_model_assignee?: string | null
          design_defs?: boolean | null
          design_defs_assignee?: string | null
          design_drn?: boolean | null
          design_drn_assignee?: string | null
          design_level_1?: boolean | null
          design_level_2?: boolean | null
          design_level_3?: boolean | null
          design_level_4?: boolean | null
          design_progress?: number | null
          design_requirements?: boolean | null
          design_requirements_assignee?: string | null
          design_test_defs?: boolean | null
          design_test_defs_assignee?: string | null
          design_test_model?: boolean | null
          design_test_model_assignee?: string | null
          drawing_number?: string | null
          ed_stage?: string | null
          end_date?: string | null
          id?: string
          inventory?: string | null
          is_milestone?: boolean
          item_number?: string | null
          level_1_complete?: boolean | null
          level_2_complete?: boolean | null
          level_3_complete?: boolean | null
          level_4_complete?: boolean | null
          manufacture_level_1?: boolean | null
          manufacture_level_2?: boolean | null
          manufacture_level_3?: boolean | null
          manufacture_level_4?: boolean | null
          manufacture_progress?: number | null
          material?: string | null
          mes_l1?: string | null
          mes_l2?: string | null
          mes_l3?: string | null
          mes_l4?: string | null
          name: string
          parent_id?: string | null
          part_number?: string | null
          parts_bom?: Json | null
          position?: number
          progress?: number
          project_id: string
          start_date?: string | null
          team_id?: string | null
          test_data?: string | null
          test_final_qualification?: boolean | null
          test_final_qualification_assignee?: string | null
          test_level_1?: boolean | null
          test_level_2?: boolean | null
          test_level_3?: boolean | null
          test_level_4?: boolean | null
          test_planning?: boolean | null
          test_planning_assignee?: string | null
          test_progress?: number | null
          test_qualification?: boolean | null
          test_qualification_assignee?: string | null
          test_setup?: boolean | null
          test_setup_assignee?: string | null
          test_tda_report?: boolean | null
          test_tda_report_assignee?: string | null
          updated_at?: string
          vendor_name?: string | null
        }
        Update: {
          assignee?: string | null
          created_at?: string
          description?: string | null
          design_cad_drawings?: boolean | null
          design_cad_drawings_assignee?: string | null
          design_cad_model?: boolean | null
          design_cad_model_assignee?: string | null
          design_defs?: boolean | null
          design_defs_assignee?: string | null
          design_drn?: boolean | null
          design_drn_assignee?: string | null
          design_level_1?: boolean | null
          design_level_2?: boolean | null
          design_level_3?: boolean | null
          design_level_4?: boolean | null
          design_progress?: number | null
          design_requirements?: boolean | null
          design_requirements_assignee?: string | null
          design_test_defs?: boolean | null
          design_test_defs_assignee?: string | null
          design_test_model?: boolean | null
          design_test_model_assignee?: string | null
          drawing_number?: string | null
          ed_stage?: string | null
          end_date?: string | null
          id?: string
          inventory?: string | null
          is_milestone?: boolean
          item_number?: string | null
          level_1_complete?: boolean | null
          level_2_complete?: boolean | null
          level_3_complete?: boolean | null
          level_4_complete?: boolean | null
          manufacture_level_1?: boolean | null
          manufacture_level_2?: boolean | null
          manufacture_level_3?: boolean | null
          manufacture_level_4?: boolean | null
          manufacture_progress?: number | null
          material?: string | null
          mes_l1?: string | null
          mes_l2?: string | null
          mes_l3?: string | null
          mes_l4?: string | null
          name?: string
          parent_id?: string | null
          part_number?: string | null
          parts_bom?: Json | null
          position?: number
          progress?: number
          project_id?: string
          start_date?: string | null
          team_id?: string | null
          test_data?: string | null
          test_final_qualification?: boolean | null
          test_final_qualification_assignee?: string | null
          test_level_1?: boolean | null
          test_level_2?: boolean | null
          test_level_3?: boolean | null
          test_level_4?: boolean | null
          test_planning?: boolean | null
          test_planning_assignee?: string | null
          test_progress?: number | null
          test_qualification?: boolean | null
          test_qualification_assignee?: string | null
          test_setup?: boolean | null
          test_setup_assignee?: string | null
          test_tda_report?: boolean | null
          test_tda_report_assignee?: string | null
          updated_at?: string
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string | null
          emp_id: string
          full_name: string | null
          id: string
          password: string | null
          password_changed_at: string | null
          pin: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string | null
          username: string
        }
        Insert: {
          created_at?: string | null
          emp_id: string
          full_name?: string | null
          id?: string
          password?: string | null
          password_changed_at?: string | null
          pin: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          username: string
        }
        Update: {
          created_at?: string | null
          emp_id?: string
          full_name?: string | null
          id?: string
          password?: string | null
          password_changed_at?: string | null
          pin?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_task_progress: { Args: { task_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
