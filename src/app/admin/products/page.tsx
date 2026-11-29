
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adminSupabase as supabase } from "@/lib/supabase/admin-client";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  original_price: number | null;
  category: string | null;
  size: string | null;
  condition: string | null;
  image_url: string | null;
  stock: number;
  is_active: boolean;
};

const emptyForm = {
  name: "",
  description: "",
  price: "",
  original_price: "",
  category: "T-Shirts",
  size: "M",
  condition: "Good",
  image_url: "",
  stock: "1",
};

export default function AdminProductsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    verifyAdmin();
  }, []);

  async function verifyAdmin() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/admin/login");
      return;
    }

    const { data: admin, error } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !admin) {
      setLoading(false);
      return;
    }

    setAuthorized(true);
    await fetchProducts();
  }

  async function fetchProducts() {
    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Unable to load products: " + error.message);
    } else {
      setProducts((data || []) as Product[]);
    }

    setLoading(false);
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(product: Product) {
    setEditingId(product.id);

    setForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price),
      original_price: String(product.original_price ?? ""),
      category: product.category || "T-Shirts",
      size: product.size || "M",
      condition: product.condition || "Good",
      image_url: product.image_url || "",
      stock: String(product.stock ?? 1),
    });

    setMessage("");
    setShowForm(true);
  }

  async function uploadProductImage(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setUploading(true);
    setMessage("");

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${crypto.randomUUID()}.${extension}`;

    const { data, error } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      setMessage("Image upload failed: " + error.message);
      setUploading(false);
      e.target.value = "";
      return;
    }

    const { data: publicData } = supabase.storage
      .from("product-images")
      .getPublicUrl(data.path);

    setForm((previous) => ({
      ...previous,
      image_url: publicData.publicUrl,
    }));

    setMessage("Image uploaded successfully!");

    setUploading(false);
    e.target.value = "";
  }

  async function saveProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const price = Number(form.price);
    const stock = Number(form.stock);
    const originalPrice =
      form.original_price.trim() === ""
        ? null
        : Number(form.original_price);

    if (
      !form.name.trim() ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      (originalPrice !== null &&
        (!Number.isFinite(originalPrice) || originalPrice < 0))
    ) {
      setMessage("Please enter valid product details.");
      return;
    }

    setSaving(true);
    setMessage("");

    const productData = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      original_price: originalPrice,
      category: form.category,
      size: form.size,
      condition: form.condition,
      image_url: form.image_url.trim() || null,
      stock,
    };

    const result = editingId
      ? await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId)
      : await supabase
          .from("products")
          .insert([productData]);

    if (result.error) {
      setMessage("Error: " + result.error.message);
    } else {
      setMessage(editingId ? "Product updated!" : "Product added!");
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await fetchProducts();
    }

    setSaving(false);
  }

  async function toggleActive(product: Product) {
    const { error } = await supabase
      .from("products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);

    if (error) {
      setMessage(error.message);
    } else {
      await fetchProducts();
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${product.name}"?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      setMessage("Unable to delete product: " + error.message);
    } else {
      setMessage("Product deleted successfully.");
      await fetchProducts();
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading products...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <h2 className="text-2xl font-semibold">Access denied</h2>
        <Link href="/admin/login" className="underline">
          Return to login
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f6] text-black">
      <header className="bg-white border-b px-6 md:px-12 py-5 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-[0.25em]">RA-X</h1>
          <p className="text-xs text-gray-500 tracking-widest mt-1">
            PRODUCT MANAGEMENT
          </p>
        </div>

        <Link
          href="/admin"
          className="text-xs tracking-widest border border-black px-5 py-3 hover:bg-black hover:text-white transition"
        >
          BACK TO DASHBOARD
        </Link>
      </header>

      <section className="max-w-7xl mx-auto px-6 md:px-12 py-10">
        <div className="flex flex-wrap justify-between items-center gap-5 mb-8">
          <div>
            <p className="text-xs tracking-[0.3em] text-gray-500">
              STORE INVENTORY
            </p>
            <h2 className="text-3xl font-semibold mt-2">
              Products
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              {products.length} products in your store
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="bg-black text-white px-7 py-4 text-xs tracking-widest hover:bg-[#b59a63] transition"
          >
            + ADD NEW PRODUCT
          </button>
        </div>

        {message && (
          <div className="bg-white border border-gray-200 p-4 mb-6 text-sm">
            {message}
          </div>
        )}

        {showForm && (
          <div className="bg-white border border-gray-200 p-6 md:p-8 mb-10">
            <div className="flex justify-between items-center mb-7">
              <h3 className="text-xl font-semibold">
                {editingId ? "Edit Product" : "Add New Product"}
              </h3>

              <button
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-black"
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveProduct} className="grid md:grid-cols-2 gap-5">
              <div>
                <label className="text-xs text-gray-500">PRODUCT NAME *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  className="w-full border p-3 mt-2 outline-none focus:border-black"
                  placeholder="Vintage Graphic Tee"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500">CATEGORY</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full border p-3 mt-2 bg-white"
                >
                  <option>T-Shirts</option>
                  <option>Shirts</option>
                  <option>Jeans</option>
                  <option>Trousers</option>
                  <option>Jackets</option>
                  <option>Shoes</option>
                  <option>Accessories</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-500">SELLING PRICE (₹) *</label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: e.target.value })
                  }
                  className="w-full border p-3 mt-2"
                  placeholder="399"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500">ORIGINAL PRICE (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.original_price}
                  onChange={(e) =>
                    setForm({ ...form, original_price: e.target.value })
                  }
                  className="w-full border p-3 mt-2"
                  placeholder="599"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500">SIZE</label>
                <select
                  value={form.size}
                  onChange={(e) =>
                    setForm({ ...form, size: e.target.value })
                  }
                  className="w-full border p-3 mt-2 bg-white"
                >
                  {["XS", "S", "M", "L", "XL", "XXL", "Free Size"].map(
                    (size) => (
                      <option key={size}>{size}</option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-500">CONDITION</label>
                <select
                  value={form.condition}
                  onChange={(e) =>
                    setForm({ ...form, condition: e.target.value })
                  }
                  className="w-full border p-3 mt-2 bg-white"
                >
                  <option>Like New</option>
                  <option>Excellent</option>
                  <option>Good</option>
                  <option>Fair</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-500">STOCK *</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) =>
                    setForm({ ...form, stock: e.target.value })
                  }
                  className="w-full border p-3 mt-2"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs text-gray-500">
                  PRODUCT IMAGE
                </label>

                <div className="mt-2 flex flex-wrap items-start gap-5">
                  {form.image_url ? (
                    <img
                      src={form.image_url}
                      alt="Product preview"
                      className="w-32 h-36 object-cover border bg-gray-100"
                    />
                  ) : (
                    <div className="w-32 h-36 border bg-gray-50 flex items-center justify-center text-xs text-gray-400">
                      NO IMAGE
                    </div>
                  )}

                  <div className="flex flex-col gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={uploadProductImage}
                      className="hidden"
                    />

                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-black text-white px-6 py-3 text-xs tracking-widest hover:bg-[#b59a63] transition disabled:opacity-50"
                    >
                      {uploading ? "UPLOADING..." : "UPLOAD IMAGE"}
                    </button>

                    <p className="text-xs text-gray-400">
                      Select an image from your MacBook. Maximum size: 5 MB.
                    </p>
                  </div>
                </div>

                <label className="text-xs text-gray-500 block mt-5">
                  OR ENTER IMAGE URL
                </label>

                <input
                  value={form.image_url}
                  onChange={(e) =>
                    setForm({ ...form, image_url: e.target.value })
                  }
                  className="w-full border p-3 mt-2"
                  placeholder="https://..."
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs text-gray-500">DESCRIPTION</label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full border p-3 mt-2 resize-none"
                  placeholder="Describe your product..."
                />
              </div>

              <div className="md:col-span-2 flex gap-4">
                <button
                  disabled={saving || uploading}
                  className="bg-black text-white px-8 py-4 text-xs tracking-widest disabled:opacity-50"
                >
                  {saving
                    ? "SAVING..."
                    : editingId
                    ? "UPDATE PRODUCT"
                    : "SAVE PRODUCT"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="border border-gray-300 px-8 py-4 text-xs tracking-widest"
                >
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-500 text-xs tracking-wider">
              <tr>
                <th className="p-5">PRODUCT</th>
                <th className="p-5">CATEGORY</th>
                <th className="p-5">PRICE</th>
                <th className="p-5">STOCK</th>
                <th className="p-5">STATUS</th>
                <th className="p-5">ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-t border-gray-100">
                  <td className="p-5">
                    <div className="flex items-center gap-4 min-w-52">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-14 h-16 object-cover bg-gray-100"
                        />
                      ) : (
                        <div className="w-14 h-16 bg-gray-100 flex items-center justify-center text-xs">
                          NO IMAGE
                        </div>
                      )}
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Size: {product.size || "N/A"}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="p-5">{product.category || "—"}</td>

                  <td className="p-5">
                    ₹{Number(product.price).toLocaleString("en-IN")}
                  </td>

                  <td className="p-5">{product.stock}</td>

                  <td className="p-5">
                    <span className={product.is_active ? "text-green-700" : "text-red-600"}>
                      {product.is_active ? "Active" : "Hidden"}
                    </span>
                  </td>

                  <td className="p-5">
                    <div className="flex flex-col items-start gap-2">
                      <button
                        onClick={() => openEditForm(product)}
                        className="underline text-xs"
                      >
                        EDIT
                      </button>

                      <button
                        onClick={() => toggleActive(product)}
                        className="underline text-xs"
                      >
                        {product.is_active ? "HIDE" : "ACTIVATE"}
                      </button>

                      <button
                        onClick={() => deleteProduct(product)}
                        className="underline text-xs text-red-600"
                      >
                        DELETE
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-gray-400">
                    No products found. Add your first product.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <button
          onClick={fetchProducts}
          className="mt-6 text-xs tracking-widest underline"
        >
          REFRESH PRODUCTS
        </button>
      </section>
    </main>
  );
}
