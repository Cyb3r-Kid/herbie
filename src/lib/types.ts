export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  visible: boolean;
};
export type Product = {
  id: string;
  name: string;
  slug: string;
  category_id: string;
  description: string;
  price: number;
  compare_at_price?: number | null;
  sales_count?: number;
  rating?: number;
  review_count?: number;
  stock: number;
  image: string;
  images: string[];
  highlights: string[];
  included: string[];
  instructions: string[];
  timeline: string;
  difficulty: string;
  featured: boolean;
  visible: boolean;
  created_at: string;
  activation_type: string | null;
};
export type CartItem = { productId: string; quantity: number };
export type Article = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  body: string;
  published: boolean;
  created_at: string;
};
export type Address = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
};
export type Review = {
  rating: number;
  body: string;
  display_name: string;
  created_at: string;
};
export type Order = {
  id: string;
  user_id: string;
  status: string;
  payment_status: string;
  total: number;
  subtotal: number;
  shipping: number;
  address: Address;
  tracking_url: string | null;
  tracking_number: string | null;
  created_at: string;
  order_items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    image: string;
  }[];
};
