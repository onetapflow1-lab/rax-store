
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";


type PaymentMethod = "UPI" | "NETBANKING" | "COD";

type RequestBody = {
  items: {
    id: string | number;
    quantity: number;
    size?: string;
  }[];
  paymentMethod: PaymentMethod;
  advancePaymentMethod?: "UPI" | "NETBANKING";
  address: {
    customer_name: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    postal_code: string;
  };
  sameBilling: boolean;
  billing?: {
    billing_name: string;
    billing_phone: string;
    billing_address: string;
    billing_city: string;
    billing_state: string;
    billing_postal_code: string;
  };
};

export async function POST(request: Request) {
  try {
    // Authenticate the existing browser session.
    const authorization = request.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please log in before continuing." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7);

    const supabase = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: authData, error: authError } =
      await supabase.auth.getUser(accessToken);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Your session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as RequestBody;

    if (
      !Array.isArray(body.items) ||
      body.items.length === 0 ||
      !["UPI", "NETBANKING", "COD"].includes(body.paymentMethod)
    ) {
      return NextResponse.json(
        { error: "Invalid cart or payment method." },
        { status: 400 }
      );
    }

    if (
      body.paymentMethod === "COD" &&
      !["UPI", "NETBANKING"].includes(
        body.advancePaymentMethod || ""
      )
    ) {
      return NextResponse.json(
        { error: "Choose a method for your COD advance." },
        { status: 400 }
      );
    }

    const address = body.address;

    if (
      !address ||
      !address.customer_name?.trim() ||
      !/^[0-9]{10}$/.test(address.phone) ||
      !address.address?.trim() ||
      !address.city?.trim() ||
      !address.state?.trim() ||
      !/^[0-9]{6}$/.test(address.postal_code)
    ) {
      return NextResponse.json(
        { error: "Please provide valid delivery details." },
        { status: 400 }
      );
    }

    if (
      typeof body.sameBilling !== "boolean" ||
      (!body.sameBilling &&
        (!body.billing?.billing_name?.trim() ||
          !/^[0-9]{10}$/.test(body.billing.billing_phone) ||
          !body.billing.billing_address?.trim() ||
          !body.billing.billing_city?.trim() ||
          !body.billing.billing_state?.trim() ||
          !/^[0-9]{6}$/.test(body.billing.billing_postal_code)))
    ) {
      return NextResponse.json(
        { error: "Please provide valid billing details." },
        { status: 400 }
      );
    }

    const quantities = new Map<string, number>();

    for (const item of body.items) {
      const id = String(item.id);

      if (
        !id ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 5
      ) {
        return NextResponse.json(
          { error: "Invalid product or quantity." },
          { status: 400 }
        );
      }

      quantities.set(
        id,
        (quantities.get(id) || 0) + item.quantity
      );
    }

    for (const quantity of quantities.values()) {
      if (quantity > 5) {
        return NextResponse.json(
          { error: "Maximum quantity per product is 5." },
          { status: 400 }
        );
      }
    }

    const productIds = [...quantities.keys()];

    const { data: products, error: productError } =
      await supabase
        .from("products")
        .select("id, name, price, image_url, size, is_active")
        .in("id", productIds)
        .eq("is_active", true);

    if (
      productError ||
      !products ||
      products.length !== productIds.length
    ) {
      return NextResponse.json(
        { error: "One or more products are unavailable." },
        { status: 400 }
      );
    }

    const orderItems = products.map((product) => {
      const price = Number(product.price);
      const quantity = quantities.get(String(product.id)) || 0;

      if (!Number.isFinite(price) || price <= 0) {
        throw new Error("Invalid product price.");
      }

      const requestedItem = body.items.find(
        (item) => String(item.id) === String(product.id)
      );

      return {
        product_id: product.id,
        name: product.name,
        price,
        size: requestedItem?.size || product.size || "",
        quantity,
        image: product.image_url || "",
      };
    });

    const subtotalPaise = Math.round(
      orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      ) * 100
    );

    const deliveryPaise = subtotalPaise >= 149900 ? 0 : 9900;
    const totalPaise = subtotalPaise + deliveryPaise;

    const amountToPayPaise =
      body.paymentMethod === "COD"
        ? Math.round(totalPaise * 0.4)
        : totalPaise;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error("Razorpay server configuration is missing.");
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount: amountToPayPaise,
      currency: "INR",
      receipt: `rax_${Date.now()}`,
    });

    const billingDetails = body.sameBilling
      ? {
          billing_name: address.customer_name.trim(),
          billing_phone: address.phone.trim(),
          billing_address: address.address.trim(),
          billing_city: address.city.trim(),
          billing_state: address.state.trim(),
          billing_postal_code: address.postal_code.trim(),
        }
      : {
          billing_name: body.billing!.billing_name.trim(),
          billing_phone: body.billing!.billing_phone.trim(),
          billing_address: body.billing!.billing_address.trim(),
          billing_city: body.billing!.billing_city.trim(),
          billing_state: body.billing!.billing_state.trim(),
          billing_postal_code: body.billing!.billing_postal_code.trim(),
        };

    const { data: savedOrder, error: insertError } =
      await supabase
        .from("orders")
        .insert({
          user_id: authData.user.id,
          items: orderItems,
          subtotal: subtotalPaise / 100,
          delivery: deliveryPaise / 100,
          total: totalPaise / 100,

          customer_name: address.customer_name.trim(),
          phone: address.phone.trim(),
          address: address.address.trim(),
          city: address.city.trim(),
          state: address.state.trim(),
          postal_code: address.postal_code.trim(),

          billing_same_as_delivery: body.sameBilling,
          ...billingDetails,

          payment_method: body.paymentMethod,
          payment_status: "pending",
          amount_paid: 0,
          amount_due: totalPaise / 100,
          advance_required: amountToPayPaise / 100,
          advance_payment_method:
            body.paymentMethod === "COD"
              ? body.advancePaymentMethod
              : null,

          razorpay_order_id: razorpayOrder.id,
        })
        .select("id")
        .single();

    if (insertError || !savedOrder) {
      console.error("Order insert failed:", insertError);

      return NextResponse.json(
        { error: "Could not save your order. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      keyId,
      razorpayOrderId: razorpayOrder.id,
      amount: amountToPayPaise,
      currency: "INR",
      orderId: savedOrder.id,
      paymentMethod: body.paymentMethod,
    });
  } catch (error) {
    console.error("Razorpay order error:", error);

    return NextResponse.json(
      { error: "Unable to start payment. Please try again." },
      { status: 500 }
    );
  }
}
