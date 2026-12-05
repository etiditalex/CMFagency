"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ShoppingCart, Trash2, Plus, Minus, ArrowLeft, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useCart } from "@/contexts/CartContext";
import {
  GENERIC_PAYMENT_FAILURE,
  messageForPaymentFailure,
  PaymentClientError,
} from "@/lib/payment-user-message";

import { MERCHANDISE_SHIPPING } from "@/lib/dropship/shipping";

export default function CartPage() {
  const searchParams = useSearchParams();
  const ref = searchParams?.get("ref") ?? null;

  const { cart, removeFromCart, updateQuantity, clearCart, getTotalPrice, getTotalItems } = useCart();

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"paystack" | "mpesa">("paystack");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const receiptRequestedRef = useRef(false);
  const reminderRequestedRef = useRef(false);
  const [txStatus, setTxStatus] = useState<{
    status: string;
    amount?: number;
    currency?: string;
    quantity?: number;
    payer_name?: string | null;
    email?: string | null;
    campaign_title?: string | null;
    campaign_slug?: string | null;
  } | null>(null);

  useEffect(() => {
    if (!ref) return;
    receiptRequestedRef.current = false;
    reminderRequestedRef.current = false;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/transactions/status?ref=${encodeURIComponent(ref)}`);
        const json = (await res.json()) as {
          status?: string;
          amount?: number;
          currency?: string;
          quantity?: number;
          payer_name?: string | null;
          email?: string | null;
          campaign_title?: string | null;
          campaign_slug?: string | null;
          error?: string;
        };
        if (!cancelled && json.status) {
          setTxStatus({
            status: json.status,
            amount: json.amount,
            currency: json.currency,
            quantity: json.quantity,
            payer_name: json.payer_name,
            email: json.email,
            campaign_title: json.campaign_title,
            campaign_slug: json.campaign_slug,
          });
          if (json.status === "success" && !receiptRequestedRef.current) {
            receiptRequestedRef.current = true;
            fetch(`/api/send-receipt?ref=${encodeURIComponent(ref)}`, { method: "POST" }).catch(() => {});
          }
          if ((json.status === "failed" || json.status === "abandoned") && !reminderRequestedRef.current) {
            reminderRequestedRef.current = true;
            fetch("/api/send-purchase-reminder", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ref }),
            }).catch(() => {});
          }
        }
      } catch {}
    };
    poll();
    const id = setInterval(poll, 2000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [ref]);

  const onCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setError(null);
    setSubmitting(true);

    if (!agreedToTerms) {
      setError("Please agree to the Terms and Conditions before continuing.");
      setSubmitting(false);
      return;
    }
    try {
      const emailTrim = email.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailTrim || !emailRegex.test(emailTrim)) {
        throw new PaymentClientError("Please enter a valid email address.");
      }

      const payerName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ") || null;
      const cartPayload = cart.map((item) => ({
        id: item.id,
        variant_key: item.key,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
        category: item.category,
        size: item.size ?? null,
        color: item.color ?? null,
      }));

      if (paymentMethod === "mpesa") {
        const res = await fetch("/api/daraja/merchandise-stk-push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: emailTrim,
            payer_name: payerName,
            phone: phone.trim(),
            cart: cartPayload,
            shipping: MERCHANDISE_SHIPPING,
          }),
        });
        const raw = await res.text();
        let json: { reference?: string; error?: string; message?: string } = {};
        if (raw) {
          try {
            json = JSON.parse(raw);
          } catch {}
        }
        if (!res.ok) {
          throw new Error();
        }
        if (json.reference) {
          window.location.href = `/cart?ref=${encodeURIComponent(json.reference)}`;
          return;
        }
        throw new Error();
      }

      const useInline = !!process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
      const res = await fetch("/api/paystack/merchandise-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailTrim,
          payer_name: payerName,
          cart: cartPayload,
          shipping: MERCHANDISE_SHIPPING,
          inline: useInline,
        }),
      });

      const raw = await res.text();
      let json: { reference?: string; authorization_url?: string; amount_subunit?: number; email?: string; currency?: string; error?: string } = {};
      if (raw) {
        try {
          json = JSON.parse(raw);
        } catch {}
      }

      if (!res.ok) {
        throw new Error(json?.error ?? `Checkout failed (HTTP ${res.status})`);
      }

      if (useInline && json.reference && json.amount_subunit != null && json.email && json.currency) {
        const { default: PaystackPop } = await import("@paystack/inline-js");
        const paystack = new PaystackPop();
        paystack.newTransaction({
          key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY!,
          email: json.email,
          amount: json.amount_subunit,
          currency: json.currency,
          reference: json.reference,
          channels: ["card", "mobile_money"],
          onSuccess: () => {
            window.location.href = `/cart?ref=${encodeURIComponent(json.reference!)}`;
          },
          onCancel: () => setSubmitting(false),
          onError: () => {
            setError(GENERIC_PAYMENT_FAILURE);
            setSubmitting(false);
          },
        });
        return;
      }

      if (json.authorization_url) {
        window.location.href = json.authorization_url;
        return;
      }

      throw new Error();
    } catch (e: unknown) {
      setError(messageForPaymentFailure(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-20 min-h-screen bg-gray-50">
      <section className="section-padding">
        <div className="container-custom max-w-6xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-8"
          >
            <Link
              href="/merchandise"
              className="inline-flex items-center space-x-2 text-primary-600 hover:text-primary-700 font-semibold mb-4 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Continue Shopping</span>
            </Link>
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
              Shopping Cart
            </h1>
            <p className="text-gray-600">
              {getTotalItems()} {getTotalItems() === 1 ? "item" : "items"} in your cart
            </p>
          </motion.div>

          {cart.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white rounded-xl shadow-lg p-12 text-center"
            >
              <ShoppingCart className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
              <p className="text-gray-600 mb-6">Add some items to your cart to get started.</p>
              <Link
                href="/merchandise"
                className="inline-block btn-primary"
              >
                Browse Merchandise
              </Link>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(340px,1fr)]">
              {/* Cart Items */}
              <div className="min-w-0 space-y-3">
                {cart.map((item, index) => (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-2xl border border-[#E4E7EF] bg-white p-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-5"
                  >
                    <div className="relative aspect-square w-full">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-contain rounded-lg"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">{item.name}</h3>
                        <p className="text-sm text-gray-600 mb-2">{item.category}</p>
                        {(item.size || item.color) && (
                          <p className="text-xs text-gray-500 mb-2">
                            {item.size ? `Size: ${item.size}` : ""}
                            {item.size && item.color ? " • " : ""}
                            {item.color ? `Color: ${item.color}` : ""}
                          </p>
                        )}
                        <p className="text-2xl font-bold text-primary-600">
                          KSh {item.price.toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => updateQuantity(item.key, item.quantity - 1)}
                            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                          >
                            <Minus className="w-4 h-4 text-gray-700" />
                          </button>
                          <span className="text-lg font-semibold text-gray-900 w-8 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.key, item.quantity + 1)}
                            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                          >
                            <Plus className="w-4 h-4 text-gray-700" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.key)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      <div className="mt-2 text-right">
                        <p className="text-lg font-semibold text-gray-900">
                          Subtotal: KSh {(item.price * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
                <button
                  onClick={clearCart}
                  className="text-red-600 hover:text-red-700 font-semibold transition-colors"
                >
                  Clear Cart
                </button>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="rounded-2xl border border-[#E4E7EF] bg-white p-4 sm:p-6"
                >
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Order Summary</h2>

                  {ref && txStatus && (
                    <div className="mb-6">
                      {txStatus.status === "success" ? (
                        <div className="rounded-lg border p-6 bg-secondary-50 border-secondary-200">
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="w-6 h-6 text-secondary-700 mt-0.5 flex-shrink-0" />
                            <div>
                              <div className="font-bold text-gray-900 text-lg">Payment confirmed</div>
                              <div className="text-gray-700 mt-2">
                                Your order receipt has been sent to your email.
                              </div>
                              <div className="text-sm text-gray-600 mt-2">
                                Reference: <span className="font-mono">{ref}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : txStatus.status === "failed" || txStatus.status === "abandoned" ? (
                        <div className="rounded-lg border p-4 bg-red-50 border-red-200">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <div className="font-semibold text-gray-900">Payment not completed</div>
                              <div className="text-sm text-gray-700 mt-1">
                                Try again or contact us if you need help.
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-lg border p-4 bg-secondary-50 border-secondary-200">
                          <div className="flex items-start gap-3">
                            <Loader2 className="w-5 h-5 text-primary-600 mt-0.5 flex-shrink-0 animate-spin" />
                            <div>
                              <div className="font-semibold text-gray-900">Processing payment</div>
                              <div className="text-sm text-gray-700 mt-1">
                                We&apos;re confirming your payment. Reference: {ref.slice(0, 16)}...
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <form onSubmit={onCheckout} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="cart-first-name" className="block text-sm font-medium text-gray-700 mb-2">
                          First name
                        </label>
                        <input
                          id="cart-first-name"
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                          placeholder="John"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="cart-last-name" className="block text-sm font-medium text-gray-700 mb-2">
                          Last name
                        </label>
                        <input
                          id="cart-last-name"
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                          placeholder="Doe"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="cart-email" className="block text-sm font-medium text-gray-700 mb-2">
                        Email
                      </label>
                      <input
                        id="cart-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        placeholder="you@example.com"
                        required
                      />
                    </div>

                    <div>
                      <span className="block text-sm font-medium text-gray-700 mb-2">Payment method</span>
                      <div className="flex gap-3">
                        <label
                          className={`flex-1 cursor-pointer rounded-lg border p-3 flex items-center justify-center gap-2 ${
                            paymentMethod === "paystack"
                              ? "border-[#605CFF] bg-[#605CFF]/10"
                              : "border-gray-200 bg-white hover:border-gray-300"
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === "paystack"}
                            onChange={() => setPaymentMethod("paystack")}
                            className="sr-only"
                          />
                          <Image
                            src="https://res.cloudinary.com/dyfnobo9r/image/upload/v1773479587/visa_x5rgq6.svg"
                            alt="Visa"
                            width={48}
                            height={16}
                            className="h-4 w-auto object-contain"
                          />
                          <Image
                            src="https://res.cloudinary.com/dyfnobo9r/image/upload/v1773479587/mastercard_gvjys4.svg"
                            alt="Mastercard"
                            width={36}
                            height={28}
                            className="h-5 w-auto object-contain"
                          />
                        </label>
                        <label
                          className={`flex-1 cursor-pointer rounded-lg border p-3 flex items-center justify-center gap-2 ${
                            paymentMethod === "mpesa"
                              ? "border-[#00A651] bg-[#00A651]/10"
                              : "border-gray-200 bg-white hover:border-gray-300"
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === "mpesa"}
                            onChange={() => setPaymentMethod("mpesa")}
                            className="sr-only"
                          />
                          <Image
                            src="https://res.cloudinary.com/dyfnobo9r/image/upload/v1773479160/M-PESA-logo-2_phv5ni.png"
                            alt="M-Pesa"
                            width={80}
                            height={28}
                            className="h-7 w-auto object-contain"
                          />
                        </label>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {paymentMethod === "paystack"
                          ? "Pay with Visa, Mastercard, or Airtel Money via Paystack."
                          : "You’ll receive an M-Pesa prompt on your phone to complete payment."}
                      </p>
                    </div>

                    {paymentMethod === "mpesa" && (
                      <div>
                        <label htmlFor="cart-phone" className="block text-sm font-medium text-gray-700 mb-2">
                          M-Pesa number
                        </label>
                        <input
                          id="cart-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                          placeholder="254XXXXXXXXX or 07XXXXXXXX"
                          required={paymentMethod === "mpesa"}
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          You will receive an M-Pesa prompt on this number to complete payment.
                        </p>
                      </div>
                    )}

                    {error && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{error}</span>
                      </div>
                    )}

                    <div className="flex items-start gap-2">
                      <input
                        id="cart-terms"
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => setAgreedToTerms(e.target.checked)}
                        className="mt-1 w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                      <label htmlFor="cart-terms" className="text-xs text-gray-700">
                        I agree to the{" "}
                        <a
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 hover:text-primary-700 underline"
                        >
                          Terms and Conditions
                        </a>
                        .
                      </label>
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between text-gray-600">
                        <span>Subtotal ({getTotalItems()} items)</span>
                        <span className="font-semibold">KSh {getTotalPrice().toLocaleString()}</span>
                      </div>
                      {MERCHANDISE_SHIPPING > 0 && (
                        <div className="flex justify-between text-gray-600">
                          <span>Shipping</span>
                          <span className="font-semibold">KSh {MERCHANDISE_SHIPPING.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="border-t border-gray-200 pt-4">
                        <div className="flex justify-between text-xl font-bold text-gray-900">
                          <span>Total</span>
                          <span>KSh {(getTotalPrice() + MERCHANDISE_SHIPPING).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || cart.length === 0}
                      className="w-full btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        "Proceed to Checkout"
                      )}
                    </button>
                  </form>

                  <a
                    href={`https://wa.me/254797777347?text=${encodeURIComponent(
                      `Hello! I would like to place an order:\n\n` +
                        cart.map(
                          (item) =>
                            `• ${item.name} (${item.category})\n  Quantity: ${item.quantity}\n  Price: KSh ${item.price.toLocaleString()} each\n  Subtotal: KSh ${(item.price * item.quantity).toLocaleString()}\n`
                        ).join("\n") +
                        `\nSubtotal: KSh ${getTotalPrice().toLocaleString()}\n` +
                        (MERCHANDISE_SHIPPING > 0
                          ? `Shipping: KSh ${MERCHANDISE_SHIPPING}\nTotal: KSh ${(getTotalPrice() + MERCHANDISE_SHIPPING).toLocaleString()}\n\n`
                          : `Total: KSh ${getTotalPrice().toLocaleString()}\n\n`) +
                        `Please confirm my order.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 block w-full text-center py-2 text-sm text-gray-600 hover:text-primary-600"
                  >
                    Or order via WhatsApp
                  </a>

                  <Link
                    href="/merchandise"
                    className="mt-4 block w-full text-center py-3 border-2 border-primary-600 text-primary-600 rounded-lg font-semibold hover:bg-primary-50 transition-colors"
                  >
                    Continue Shopping
                  </Link>
                </motion.div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

