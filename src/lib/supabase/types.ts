export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type QueueStatus = "waiting" | "called" | "done" | "left";
export type ShopPlan = "starter" | "pro" | "chain";

export type Database = {
  public: {
    Tables: {
      queue_entries: {
        Row: {
          called_at: string | null;
          customer_name: string;
          customer_phone: string | null;
          done_at: string | null;
          id: string;
          joined_at: string;
          position: number;
          service_id: string | null;
          shop_id: string;
          status: QueueStatus;
        };
        Insert: {
          called_at?: string | null;
          customer_name: string;
          customer_phone?: string | null;
          done_at?: string | null;
          id?: string;
          joined_at?: string;
          position: number;
          service_id?: string | null;
          shop_id: string;
          status?: QueueStatus;
        };
        Update: {
          called_at?: string | null;
          customer_name?: string;
          customer_phone?: string | null;
          done_at?: string | null;
          id?: string;
          joined_at?: string;
          position?: number;
          service_id?: string | null;
          shop_id?: string;
          status?: QueueStatus;
        };
        Relationships: [
          {
            foreignKeyName: "queue_entries_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "queue_entries_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: {
          duration_minutes: number;
          id: string;
          is_active: boolean;
          name: string;
          shop_id: string;
        };
        Insert: {
          duration_minutes?: number;
          id?: string;
          is_active?: boolean;
          name: string;
          shop_id: string;
        };
        Update: {
          duration_minutes?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          shop_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "services_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
        ];
      };
      shops: {
        Row: {
          created_at: string;
          id: string;
          is_open: boolean;
          name: string;
          owner_id: string;
          plan: ShopPlan;
          slug: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_open?: boolean;
          name: string;
          owner_id: string;
          plan?: ShopPlan;
          slug: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_open?: boolean;
          name?: string;
          owner_id?: string;
          plan?: ShopPlan;
          slug?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
