
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";


type VerifyRequest = {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export async function POST(request: Request) {
  try {
    // 1. Check the customer's login session
    const authorization = request.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please log in before continuing." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !supabaseUrl ||
      !supabaseAnonKey ||
      !razorpayKeyId ||
      !razorpayKeySecret ||
      !serviceRoleKey
    ) {
      return NextResponse.json(
        { error: "Payment verification is not configured." },
        { status: 500 }
      );
    }

    const userSupabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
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
      await userSupabase.auth.getUser(accessToken);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Your session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    // 2. Read and validate the payment response
    const body = (await request.json()) as VerifyRequest;

    if (
      !body.orderId ||
      !body.razorpay_order_id ||
      !body.razorpay_payment_id ||
      !body.razorpay_signature ||
      !/^[a-f0-9]{64}$/i.test(body.razorpay_signature)
    ) {
      return NextResponse.json(
        { error: "Invalid payment verification details." },
        { status: 400 }
      );
    }

    // 3. Find this customer's order
    const { data: order, error: orderError } = await userSupabase
      .from("orders")
      .select(
        "id, user_id, total, advance_required, payment_method, razorpay_order_id, razorpay_payment_id, payment_status"
      )
      .eq("id", body.orderId)
      .eq("user_id", authData.user.id)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    if (order.razorpay_order_id !== body.razorpay_order_id) {
      return NextResponse.json(
        { error: "Payment order does not match." },
        { status: 400 }
      );
    }

    // Allow a safe retry if this exact payment was already verified
    if (
      order.payment_status !== "pending" &&
      order.razorpay_payment_id === body.razorpay_payment_id
    ) {
      return NextResponse.json({
        success: true,
        message: "Payment was already verified.",
      });
    }

    if (order.payment_status !== "pending") {
      return NextResponse.json(
        { error: "This order has already been processed." },
        { status: 409 }
      );
    }

    // 4. Verify Razorpay's payment signature
    const expectedSignature = crypto
      .createHmac("sha256", razorpayKeySecret)
      .update(
        `${body.razorpay_order_id}|${body.razorpay_payment_id}`
      )
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(
      body.razorpay_signature,
      "hex"
    );

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    // 5. Confirm payment directly with Razorpay
    const razorpay = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });

    const payment = await razorpay.payments.fetch(
      body.razorpay_payment_id
    );

    const expectedAmount =
      order.payment_method === "COD"
        ? Number(order.advance_required)
        : Number(order.total);

    if (
      payment.order_id !== body.razorpay_order_id ||
      payment.currency !== "INR" ||
      Number(payment.amount) !== Math.round(expectedAmount * 100) ||
      String(payment.status) !== "captured"
    ) {
      return NextResponse.json(
        {
          error:
            "Payment is not captured or the payment details do not match.",
        },
        { status: 400 }
      );
    }

    // 6. Calculate the remaining balance
    const amountPaid = expectedAmount;
    const amountDue = Math.max(
      0,
      Number(order.total) - amountPaid
    );

    const paymentStatus =
      amountDue > 0 ? "partially_paid" : "paid";

    // 7. Update the order securely on the server
    // This key is never sent to the browser.
    const adminSupabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: updatedOrder, error: updateError } =
      await adminSupabase
        .from("orders")
        .update({
          payment_status: paymentStatus,
          amount_paid: amountPaid,
          amount_due: amountDue,
          transaction_reference: body.razorpay_payment_id,
          razorpay_payment_id: body.razorpay_payment_id,
        })
        .eq("id", body.orderId)
        .eq("user_id", authData.user.id)
        .eq("razorpay_order_id", body.razorpay_order_id)
        .eq("payment_status", "pending")
        .select("id")
        .single();

    if (updateError || !updatedOrder) {
      console.error("Order payment update failed:", updateError);

      return NextResponse.json(
        { error: "Payment was verified, but the order update failed. Please contact support." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully.",
      paymentStatus,
      amountPaid,
      amountDue,
    });
  } catch (error) {
    console.error("Razorpay verification error:", error);

    return NextResponse.json(
      { error: "Unable to verify payment. Please try again." },
      { status: 500 }
    );
  }
}
