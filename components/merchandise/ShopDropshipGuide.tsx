import { getShopDepartments } from "@/lib/dropship/departments-server";
import Link from "next/link";

import { shopDepartmentPath } from "@/lib/dropship/shop-search";

const FAQS = [
  {
    question: "How can I place an order?",
    answer:
      "Browse the shop, open a product, and add it to your cart. Check out on this site and pay with M-Pesa or card. For a supplier product, CMF places that order with the supplier after your payment.",
  },
  {
    question: "What payment methods do you accept?",
    answer: "M-Pesa and card. The price and the charge are in Kenya shillings, and checkout stays on Changer Fusions.",
  },
  {
    question: "How long does delivery take?",
    answer:
      "Supplier products are sent to Kenya after we place the order. Delivery is usually 7–20 days, and it can vary with the supplier and your address. The product page says who fulfils that item.",
  },
  {
    question: "Do you offer refunds or returns?",
    answer:
      "Ask CMF before you order if you need the return rules for that product. Supplier items are not held in a CMF storeroom, so what can be returned depends on the supplier. Contact us and we will tell you the next step.",
  },
  {
    question: "Is my payment handled on this site?",
    answer:
      "Yes. You pay CMF here in Kenya shillings. You are not sent to the supplier’s website to pay.",
  },
] as const;

export default async function ShopDropshipGuide() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <section className="shop-guide" aria-labelledby="shop-guide-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="shop-guide-card">
        <h2 id="shop-guide-title">CMF Shop — dropshipping to Kenya</h2>
        <p>
          This shop is a <strong>dropshipping</strong> store. You choose a product on Changer Fusions, pay in{" "}
          <strong>Kenya shillings</strong>, and we place the order with the supplier. The supplier then ships it to you in Kenya.
          A product marked Supplier is not sitting in a CMF storeroom.
        </p>

        <h3>How an order moves</h3>
        <p>
          Search or open a department, add the item to your cart, and check out here. After payment, CMF sends the order to the
          supplier. You can follow fashion, phones, electronics, computers, beauty, shoes, bags, watches, and the other
          departments below. Each product page names who fulfils it.
        </p>

        <h3>Prices and what you pay</h3>
        <p>
          Prices are shown in Kenya shillings. Pay with <strong>M-Pesa</strong> or <strong>card</strong>. Checkout does not add a
          separate delivery fee. Import charges can still apply on supplier shipments, so ask us before you order if you need
          that confirmed.
        </p>

        <h3>Departments you can shop</h3>
        <p>
          {(await getShopDepartments()).map((department, index) => (
            <span key={department.slug}>
              {index > 0 ? ", " : null}
              <Link href={shopDepartmentPath(department)}>{department.title.replace(" in Kenya", "")}</Link>
            </span>
          ))}
          . Open a department to see the products already saved in that group, with prices in shillings.
        </p>

        <h3>Delivery</h3>
        <p>
          For supplier products, estimated delivery to Kenya is usually <strong>7–20 days</strong> after we place the order.
          The time depends on the supplier and your address. Items from CMF’s own stock are marked differently on the product
          page and ship inside Kenya.
        </p>

        <h3>FAQs</h3>
        <ol>
          {FAQS.map((item, index) => (
            <li key={item.question}>
              <p>
                <strong>
                  {index + 1}. {item.question}
                </strong>
              </p>
              <p>{item.answer}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
