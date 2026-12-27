/*
 * Structure de la base, au format de la CLI Supabase. Écrite à la main tant que
 * le projet n'est pas relié ; ensuite, npm run db:types la régénère.
 */

type ProductRow = {
  category_id: string;
  compare_at: number | null;
  cover_path: string | null;
  cover_theme: Database["public"]["Enums"]["cover_theme"];
  cover_title: string;
  created_at: string;
  description: string[];
  excerpt: string;
  file_content: string;
  file_size: string;
  file_type: string;
  format: Database["public"]["Enums"]["product_format"];
  highlights: string[];
  id: string;
  outline: string[];
  price: number;
  published_at: string | null;
  rating_average: number | null;
  rating_count: number;
  slug: string;
  status: Database["public"]["Enums"]["product_status"];
  summary: string;
  title: string;
};

type CategoryRow = {
  description: string;
  id: string;
  name: string;
  position: number;
  slug: string;
};

type OrderRow = {
  created_at: string;
  email: string;
  id: string;
  last_checked_at: string | null;
  method: Database["public"]["Enums"]["payment_method"];
  paid_at: string | null;
  phone: string;
  receipt_claimed_at: string | null;
  receipt_sent_at: string | null;
  reference: string;
  status: Database["public"]["Enums"]["order_status"];
  token_hash: string;
  total: number;
  user_id: string | null;
};

type OrderItemRow = {
  file_size: string;
  file_type: string;
  id: string;
  order_id: string;
  position: number;
  price: number;
  product_id: string;
  title: string;
};

type PaymentRow = {
  amount: number;
  created_at: string;
  id: string;
  order_id: string;
  provider: string;
  provider_ref: string;
  redirect_url: string;
};

type ProductFileRow = {
  created_at: string;
  id: string;
  mime_type: string;
  product_id: string;
  size_bytes: number;
  storage_path: string;
  version: number;
};

type PaymentEventRow = {
  actor: string | null;
  created_at: string;
  details: Json;
  from_status: Database["public"]["Enums"]["order_status"];
  id: string;
  order_id: string;
  source: string;
  to_status: Database["public"]["Enums"]["order_status"];
};

type AccessLinkRow = {
  created_at: string;
  expires_at: string;
  order_id: string;
  token_hash: string;
};

type DownloadRow = { created_at: string; id: string; order_item_id: string };

type ReviewRow = {
  author: string;
  created_at: string;
  id: string;
  product_id: string;
  rating: number;
  status: Database["public"]["Enums"]["review_status"];
  text: string;
  user_id: string;
};

type ProfileRow = {
  created_at: string;
  name: string;
  phone: string;
  user_id: string;
};

type FavoriteRow = {
  created_at: string;
  product_id: string;
  user_id: string;
};

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow>;
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      favorites: {
        Row: FavoriteRow;
        Insert: Partial<FavoriteRow>;
        Update: Partial<FavoriteRow>;
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: CategoryRow;
        Insert: Partial<CategoryRow>;
        Update: Partial<CategoryRow>;
        Relationships: [];
      };
      products: {
        Row: ProductRow;
        Insert: Partial<ProductRow>;
        Update: Partial<ProductRow>;
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      product_files: {
        Row: ProductFileRow;
        Insert: Partial<ProductFileRow> &
          Pick<
            ProductFileRow,
            "product_id" | "storage_path" | "mime_type" | "size_bytes"
          >;
        Update: Partial<ProductFileRow>;
        Relationships: [
          {
            foreignKeyName: "product_files_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_events: {
        Row: PaymentEventRow;
        Insert: Partial<PaymentEventRow>;
        Update: Partial<PaymentEventRow>;
        Relationships: [
          {
            foreignKeyName: "payment_events_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      access_links: {
        Row: AccessLinkRow;
        Insert: Partial<AccessLinkRow> &
          Pick<AccessLinkRow, "token_hash" | "order_id" | "expires_at">;
        Update: Partial<AccessLinkRow>;
        Relationships: [
          {
            foreignKeyName: "access_links_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      downloads: {
        Row: DownloadRow;
        Insert: Partial<DownloadRow>;
        Update: Partial<DownloadRow>;
        Relationships: [
          {
            foreignKeyName: "downloads_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: ReviewRow;
        Insert: Partial<ReviewRow>;
        Update: Partial<ReviewRow>;
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: OrderRow;
        Insert: Partial<OrderRow>;
        Update: Partial<OrderRow>;
        Relationships: [];
      };
      order_items: {
        Row: OrderItemRow;
        Insert: Partial<OrderItemRow>;
        Update: Partial<OrderItemRow>;
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: PaymentRow;
        Insert: Partial<PaymentRow>;
        Update: Partial<PaymentRow>;
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<never, never>;
    Functions: {
      admin_update_order: {
        Args: {
          new_status: Database["public"]["Enums"]["order_status"];
          target_id: string;
        };
        Returns: boolean;
      };
      claim_receipt: { Args: { target_id: string }; Returns: boolean };
      dashboard: { Args: { days?: number }; Returns: Json };
      my_reviews: {
        Args: never;
        Returns: {
          product_slug: string;
          rating: number;
          status: Database["public"]["Enums"]["review_status"];
          text: string;
        }[];
      };
      register_download: { Args: { target_item: string }; Returns: Json };
      settle_order: {
        Args: {
          event_details?: Json;
          event_source: string;
          new_status: Database["public"]["Enums"]["order_status"];
          target_id: string;
        };
        Returns: boolean;
      };
      submit_review: {
        Args: { new_rating: number; new_text: string; product_slug: string };
        Returns: boolean;
      };
      claim_orders: { Args: never; Returns: number };
      hit_rate_limit: {
        Args: { limit_key: string; max_hits: number; window_seconds: number };
        Returns: boolean;
      };
      is_admin: { Args: never; Returns: boolean };
      create_order: { Args: { new_order: Json }; Returns: undefined };
      search_products: {
        Args: {
          category_slugs?: string[];
          formats?: Database["public"]["Enums"]["product_format"][];
          max_price?: number;
          on_sale?: boolean;
          words?: string[];
        };
        Returns: ProductRow[];
        SetofOptions: {
          from: "*";
          to: "products";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
    };
    Enums: {
      cover_theme: "foret" | "nuit" | "brique" | "ocean" | "prune" | "citron";
      order_status:
        | "en_attente"
        | "payee"
        | "a_verifier"
        | "echouee"
        | "expiree"
        | "remboursee";
      payment_method: "wave" | "orange-money" | "carte";
      product_format: "ebook" | "formation" | "modele";
      review_status: "en_attente" | "publie" | "refuse";
      product_status: "brouillon" | "publie" | "archive";
    };
    CompositeTypes: Record<never, never>;
  };
};
