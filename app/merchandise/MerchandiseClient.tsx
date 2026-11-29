"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Heart, Search, ShoppingCart, SlidersHorizontal, Star, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/lib/supabase";
import BlogPromoCarousel from "@/components/blogs/BlogPromoCarousel";
import type { BlogSidebarAdRow } from "@/lib/blog-server";
import { canOptimizeRemoteImage } from "@/lib/image-hosts";
import banner from "./sale-banner.module.css";
import KesPrice from "@/app/merchandise/KesPrice";
import {
  SUPPLIER_DEPARTMENTS,
  discountPercent,
  formatKes,
  loadActiveMerchandise,
  type MerchItem,
} from "@/lib/dropship/catalog";

export type { MerchItem };

type SortKey = "featured" | "price-asc" | "price-desc" | "rating" | "discount";
type PriceBand = "all" | "under" | "mid" | "over";

function soldLabel(orders: number): string {
  if (orders >= 1000) {
    const value = orders / 1000;
    return `${value >= 10 ? Math.round(value) : value.toFixed(1)}k sold`;
  }
  return `${orders.toLocaleString("en-KE")} sold`;
}

function needsOptions(item: MerchItem): boolean {
  return item.sizes.length > 0 || item.colors.length > 0;
}

export default function MerchandiseClient({
  initialMerchandise,
  promoAds = [],
}: {
  initialMerchandise: MerchItem[];
  promoAds?: BlogSidebarAdRow[];
}) {
  const [merchandise, setMerchandise] = useState<MerchItem[]>(initialMerchandise);
  const [loadingCatalog, setLoadingCatalog] = useState(initialMerchandise.length === 0);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");
  const [priceBand, setPriceBand] = useState<PriceBand>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [saleOnly, setSaleOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [supplierConfigured, setSupplierConfigured] = useState<boolean | null>(null);
  const [pulling, setPulling] = useState(false);
  const [supplierNote, setSupplierNote] = useState<string | null>(null);
  const [focusIds, setFocusIds] = useState<number[]>([]);
  const pullRequest = useRef(0);
  const { addToCart, cart } = useCart();
  const [showToast, setShowToast] = useState(false);
  const [addedItem, setAddedItem] = useState("");
  const [lightbox, setLightbox] = useState<null | { src: string; alt: string }>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("cmf-shop-wishlist");
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      if (Array.isArray(parsed)) setSaved(parsed.map((id) => Number(id)).filter((id) => Number.isFinite(id)));
    } catch {
      setSaved([]);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("cmf-shop-wishlist", JSON.stringify(saved));
    } catch {
      /* wishlist is optional */
    }
  }, [saved]);

  useEffect(() => {
    let cancelled = false;
    const status = async () => {
      try {
        const response = await fetch("/api/dropship/search", { cache: "no-store" });
        const body = (await response.json()) as { configured?: boolean };
        if (!cancelled) setSupplierConfigured(Boolean(body.configured));
      } catch {
        if (!cancelled) setSupplierConfigured(false);
      }
    };
    void status();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (initialMerchandise.length > 0) return;
    let cancelled = false;
    const load = async () => {
      setLoadingCatalog(true);
      setCatalogError(null);
      try {
        const mapped = await loadActiveMerchandise(supabase);
        if (!cancelled) setMerchandise(mapped);
      } catch (error: unknown) {
        if (!cancelled) {
          setCatalogError(error instanceof Error ? error.message : "Could not load products");
          setMerchandise([]);
        }
      } finally {
        if (!cancelled) setLoadingCatalog(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [initialMerchandise]);

  const pullSupplier = useCallback(async (query: string, category?: string) => {
    const q = query.trim();
    if (q.length < 2) return;
    const requestId = ++pullRequest.current;
    setPulling(true);
    setSupplierNote(null);
    try {
      const params = new URLSearchParams({ q });
      if (category) params.set("category", category);
      const response = await fetch(`/api/dropship/search?${params.toString()}`, { cache: "no-store" });
      const body = (await response.json()) as {
        configured?: boolean;
        products?: MerchItem[];
        warning?: string | null;
      };
      if (requestId !== pullRequest.current) return;
      setSupplierConfigured(Boolean(body.configured));
      const incoming = Array.isArray(body.products) ? body.products : [];
      if (incoming.length > 0) {
        setMerchandise((prev) => {
          const incomingIds = new Set(incoming.map((item) => item.id));
          return [...incoming, ...prev.filter((item) => !incomingIds.has(item.id))];
        });
        setFocusIds(category ? [] : incoming.map((item) => item.id));
        setPriceBand("all");
        setInStockOnly(false);
        setSaleOnly(false);
        setSavedOnly(false);
        setSupplierNote(`${incoming.length} supplier product${incoming.length === 1 ? "" : "s"} added to the shop.`);
      } else if (body.configured === false) {
        setFocusIds([]);
        setSupplierNote("Supplier catalog is not connected yet. You are browsing this shop’s own products.");
      } else if (body.warning && !category) {
        setFocusIds([]);
        setSupplierNote(body.warning);
      } else if (!response.ok && !category) {
        setSupplierNote("Supplier search is unavailable right now.");
      }
    } catch {
      if (requestId === pullRequest.current) setSupplierNote("Supplier search is unavailable right now.");
    } finally {
      if (requestId === pullRequest.current) setPulling(false);
    }
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setFocusIds([]);
      return;
    }
    setFocusIds([]);
    const timer = window.setTimeout(() => {
      setSelectedCategory("All");
      void pullSupplier(q);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [searchQuery, pullSupplier]);

  const supplierPrimed = useRef(false);
  useEffect(() => {
    if (supplierConfigured !== true || supplierPrimed.current) return;
    if (merchandise.some((item) => item.source === "aliexpress")) return;
    supplierPrimed.current = true;
    void pullSupplier("fashion clothes", "Fashion");
  }, [supplierConfigured, merchandise, pullSupplier]);

  const heroOffers = useMemo(() => {
    const deals = merchandise
      .filter((item) => item.originalPrice != null && item.originalPrice > item.price)
      .sort((a, b) => b.originalPrice! - b.price - (a.originalPrice! - a.price))
      .slice(0, 4)
      .map((item) => ({
        key: String(item.id),
        href: `/merchandise/${item.id}`,
        title: `${formatKes(item.originalPrice! - item.price)} OFF`,
        detail: `from ${formatKes(item.price)}`,
        chip: item.category || "Shop deal",
        image: item.image,
        name: item.name,
      }));
    return deals;
  }, [merchandise]);

  const browsing = selectedCategory === "All" && !searchQuery.trim() && !savedOnly && !saleOnly && !inStockOnly && priceBand === "all" && sort === "featured";
  const featured = merchandise.filter(item => item.image && item.inStock);
  const byPrice = [...featured].sort((a, b) => a.price - b.price);
  const deals = featured.filter(item => discountPercent(item.price, item.originalPrice));
  const topPicks = [...featured].sort((a, b) => b.orders - a.orders);
  const collections = [
    { title: "Budget finds", items: byPrice.slice(0, 3) },
    { title: deals.length ? "SuperDeals" : "Featured picks", items: (deals.length ? deals : topPicks).slice(0, 3) },
  ];
  const departments = Array.from(new Set(featured.map(item => item.category).filter(Boolean))).slice(0, 2);
  const categories = useMemo(() => {
    const names = new Set<string>(SUPPLIER_DEPARTMENTS.map((item) => item.id));
    for (const item of merchandise) {
      if (item.category?.trim()) names.add(item.category.trim());
    }
    const supplierIds: string[] = SUPPLIER_DEPARTMENTS.map((item) => item.id);
    const extras = Array.from(names)
      .filter((name) => !supplierIds.includes(name))
      .sort((a, b) => a.localeCompare(b));
    return ["All", ...supplierIds, ...extras];
  }, [merchandise]);

  const filteredMerchandise = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const focusing = q.length >= 2 && focusIds.length > 0;
    const list = merchandise.filter((item) => {
      if (focusing && !focusIds.includes(item.id)) return false;
      const matchesCategory = focusing || selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch =
        focusing ||
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesStock = !inStockOnly || item.inStock;
      const matchesSale = !saleOnly || discountPercent(item.price, item.originalPrice) != null;
      const matchesSaved = !savedOnly || saved.includes(item.id);
      const matchesPrice =
        priceBand === "all" ||
        (priceBand === "under" && item.price < 2000) ||
        (priceBand === "mid" && item.price >= 2000 && item.price <= 5000) ||
        (priceBand === "over" && item.price > 5000);
      return matchesCategory && matchesSearch && matchesStock && matchesSale && matchesSaved && matchesPrice;
    });
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "rating") sorted.sort((a, b) => b.rating - a.rating || b.orders - a.orders);
    else if (sort === "discount") {
      sorted.sort(
        (a, b) =>
          (discountPercent(b.price, b.originalPrice) ?? 0) - (discountPercent(a.price, a.originalPrice) ?? 0)
      );
    }
    return sorted;
  }, [merchandise, selectedCategory, searchQuery, focusIds, inStockOnly, saleOnly, savedOnly, saved, priceBand, sort]);

  useEffect(() => {
    if (!lightbox) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightbox]);

  const toggleSaved = (id: number) => {
    setSaved((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const addItem = (item: MerchItem) => {
    if (!item.inStock || needsOptions(item)) return;
    addToCart({
      key: `${item.id}::::`,
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      category: item.category,
      size: null,
      color: null,
    });
    setAddedItem(item.name);
    setShowToast(true);
    window.setTimeout(() => setShowToast(false), 2800);
  };

  const activeFilterCount =
    (priceBand !== "all" ? 1 : 0) + (inStockOnly ? 1 : 0) + (saleOnly ? 1 : 0) + (savedOnly ? 1 : 0);

  return (
    <div className="min-h-screen overflow-x-hidden bg-white pb-[max(1.5rem,env(safe-area-inset-bottom))]" style={{ paddingTop: "var(--site-nav-height)" }}>
      <header className="border-b bg-white text-[#191919]">
        <div className="container-custom grid grid-cols-[1fr_auto] items-center gap-3 py-4 md:flex md:gap-6">
          <h1 className="!m-0 !text-left !text-2xl !font-bold !text-black">CMF Shop</h1>
          <div className="col-span-2 row-start-2 min-w-0 md:flex-1">
          <form
            className="min-w-0 flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              setSelectedCategory("All");
              void pullSupplier(searchQuery);
            }}
          >
            <label className="relative block">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6B6B7A]" />
              <input
                type="search"
                aria-label="Search merchandise"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search products"
                className="w-full rounded-full border border-[#E4E7EF] bg-[#F6F7FB] py-3 pl-11 pr-24 text-base text-[#151321] outline-none ring-[#1148C0] focus:bg-white focus:ring-2 md:py-3.5 md:pl-12 md:pr-28 md:text-sm"
              />
              <button
                type="submit"
                disabled={pulling}
                className="absolute right-1.5 top-1/2 min-h-10 -translate-y-1/2 rounded-full bg-[#1148C0] px-3.5 text-xs font-bold text-white hover:bg-[#0D3A99] disabled:opacity-60 md:px-4"
              >
                {pulling ? "Searching…" : "Search"}
              </button>
            </label>
          </form>
          </div>
          <Link href="/cart" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"><ShoppingCart size={20} /> Cart</Link>
        </div>
        {supplierNote && <p className="container-custom pb-3 text-sm text-gray-700">{supplierNote}</p>}
      </header>

      <section className="container-custom py-4 md:py-8">
        {catalogError ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <p className="font-semibold">Products could not be loaded.</p>
            <p className="mt-1">{catalogError}</p>
          </div>
        ) : null}

        <div className="-mx-4 mb-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => {
            const department = SUPPLIER_DEPARTMENTS.find((item) => item.id === category);
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setFocusIds([]);
                  setSavedOnly(false);
                  if (department && supplierConfigured === false) {
                    setSupplierNote("Supplier catalog is not connected yet. You are browsing this shop’s own products.");
                    if (merchandise.some((item) => item.category === category)) setSelectedCategory(category);
                    return;
                  }
                  setSelectedCategory(category);
                  if (department) void pullSupplier(department.query, department.id);
                }}
                className={`shrink-0 snap-start rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  active ? "bg-[#151321] text-white" : "bg-white text-[#151321] ring-1 ring-[#E4E7EF] hover:bg-[#E7EEFB]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {browsing && (
          <section className={banner.sale} aria-labelledby="sale-title">
            <div className={banner.copy}>
              <p>CMF Shop deals</p>
              <h2 id="sale-title">{deals.length ? `UP TO ${deals.reduce((max, item) => Math.max(max, discountPercent(item.price, item.originalPrice) ?? 0), 0)}% OFF` : "Shop the collection"}</h2>
              <div className={banner.offers}>
                {heroOffers.slice(0, 3).map(offer => (
                  <Link key={offer.key} href={offer.href} className={banner.ticket}>
                    <strong>{offer.title}</strong><small>{offer.detail}</small><span>View deal</span>
                  </Link>
                ))}
                {deals[0]?.image && <Link href={`/merchandise/${deals[0].id}`} className={banner.topDeal} aria-label={`Top deal: ${deals[0].name}`}>
                  <Image src={deals[0].image} alt="" width={72} height={72} unoptimized={!canOptimizeRemoteImage(deals[0].image)} />
                  <span>Top deal<strong>{formatKes(deals[0].price)}</strong></span>
                </Link>}
                {!heroOffers.length && <a href="#shop-products" className={banner.ticket}>Browse products</a>}
              </div>
            </div>
            <div className={banner.graphic} aria-hidden="true"><b>CMF</b><strong>DEALS</strong><i>Sale</i></div>
          </section>
        )}
        {browsing && <div className="mb-7 bg-neutral-100 py-2 text-center text-xs">Prices in KSh - M-Pesa and card checkout</div>}
        {browsing && featured.length > 0 && (
          <section className="mb-8">
            <h2 className="!mb-4 !text-center !text-2xl">{deals.length ? "Today's deals" : "Featured finds"}</h2>
            <div className="grid gap-4 md:grid-flow-col md:auto-cols-fr">
              {collections.map(group => (
                <section key={group.title} className="border border-gray-200 p-3 md:p-5">
                  <h3 className="!mb-3 !text-center !text-lg">{group.title}</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {group.items.map(item => (
                      <Link key={item.id} href={`/merchandise/${item.id}`} className="min-w-0 text-left">
                        <Image src={item.image} alt="" width={160} height={160} unoptimized={!canOptimizeRemoteImage(item.image)} className="aspect-square w-full object-cover" />
                        <span className="mt-1 line-clamp-2 text-xs">{item.name}</span>
                        <strong className="text-sm text-rose-700">{formatKes(item.price)}</strong>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>
        )}
        {browsing && departments.length > 0 && (
          <section className="relative isolate mb-10 overflow-hidden bg-neutral-800 p-4 md:p-8">
            <Image src={featured[0].image} alt="" fill sizes="100vw" unoptimized={!canOptimizeRemoteImage(featured[0].image)} className="-z-10 object-cover opacity-30" />
            <h2 className="!mb-5 !text-left !text-2xl !font-bold !text-white">Shop by department</h2>
            <div className="grid gap-4 md:grid-flow-col md:auto-cols-fr">
              {departments.map(department => (
                <section key={department} className="bg-white p-4">
                  <h3 className="!mb-3 !text-center !text-lg">{department}</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {featured.filter(item => item.category === department).slice(0, 3).map(item => (
                      <Link key={item.id} href={`/merchandise/${item.id}`} aria-label={item.name}>
                        <Image src={item.image} alt="" width={160} height={160} unoptimized={!canOptimizeRemoteImage(item.image)} className="aspect-square w-full object-cover" />
                        <span className="text-xs font-semibold">{formatKes(item.price)}</span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>
        )}
        {browsing && promoAds.length > 0 && (
          <section className="mb-8"><BlogPromoCarousel ads={promoAds} imageMaxClass="max-h-[min(360px,45vh)]" /></section>
        )}
        <h2 id="shop-products" className="scroll-mt-28 !mb-4 !text-center !text-2xl !font-bold">{browsing ? "More to love" : selectedCategory === "All" ? "Shop results" : selectedCategory}</h2>
        <div className="mb-4 rounded-2xl border border-[#E4E7EF] bg-white p-3 sm:mb-5">
          <div className="flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#F6F7FB] px-3 text-xs font-semibold text-[#151321]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#6B6B7A]" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </button>
            <p className="ml-auto text-xs font-semibold text-[#6B6B7A]">
              {loadingCatalog ? "Loading…" : `${filteredMerchandise.length}`}
            </p>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label="Sort products"
              className="min-h-11 max-w-[46%] rounded-full border border-[#E4E7EF] bg-white px-3 text-xs font-semibold text-[#151321]"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="discount">Biggest discount</option>
            </select>
          </div>
          <div className={`${filtersOpen ? "mt-3 flex" : "hidden"} flex-wrap items-center gap-2 text-sm sm:mt-0 sm:flex`}>
            <SlidersHorizontal className="hidden h-4 w-4 text-[#6B6B7A] sm:block" />
            {(
              [
                ["all", "Any price"],
                ["under", "Under 2,000"],
                ["mid", "2,000 – 5,000"],
                ["over", "Over 5,000"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPriceBand(id)}
                className={`min-h-10 rounded-full px-3 py-2 text-xs font-semibold ${
                  priceBand === id ? "bg-[#E7EEFB] text-[#0D3A99]" : "text-[#6B6B7A] hover:bg-[#F6F7FB]"
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setInStockOnly((value) => !value)}
              className={`min-h-10 rounded-full px-3 py-2 text-xs font-semibold ${inStockOnly ? "bg-[#E7EEFB] text-[#0D3A99]" : "text-[#6B6B7A]"}`}
            >
              In stock
            </button>
            <button
              type="button"
              onClick={() => setSaleOnly((value) => !value)}
              className={`min-h-10 rounded-full px-3 py-2 text-xs font-semibold ${saleOnly ? "bg-[#E7EEFB] text-[#0D3A99]" : "text-[#6B6B7A]"}`}
            >
              On sale
            </button>
            <button
              type="button"
              onClick={() => setSavedOnly((value) => !value)}
              className={`min-h-10 rounded-full px-3 py-2 text-xs font-semibold ${savedOnly ? "bg-[#E7EEFB] text-[#0D3A99]" : "text-[#6B6B7A]"}`}
            >
              Saved
            </button>
          </div>
          <div className="mt-3 hidden items-center justify-end gap-3 sm:flex">
            <p className="text-xs font-semibold text-[#6B6B7A]">
              {loadingCatalog ? "Loading…" : `${filteredMerchandise.length} product${filteredMerchandise.length === 1 ? "" : "s"}`}
            </p>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label="Sort products"
              className="rounded-full border border-[#E4E7EF] bg-white px-3 py-2 text-xs font-semibold text-[#151321]"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="discount">Biggest discount</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-x-3 md:gap-y-6 lg:grid-cols-5">
          {loadingCatalog &&
            [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={`sk-${i}`} className="overflow-hidden rounded-2xl border border-[#E4E7EF] bg-white">
                <div className="aspect-square animate-pulse bg-[#E4E7EF]" />
                <div className="space-y-2 p-3">
                  <div className="h-3 w-16 animate-pulse rounded bg-[#E4E7EF]" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[#E4E7EF]" />
                  <div className="h-5 w-1/2 animate-pulse rounded bg-[#E4E7EF]" />
                </div>
              </div>
            ))}

          {!loadingCatalog &&
            filteredMerchandise.map((item) => {
              const off = discountPercent(item.price, item.originalPrice);
              const lineKey = `${item.id}::::`;
              const inCart = cart.some((cartItem) => cartItem.key === lineKey);
              const choose = needsOptions(item);
              return (
                <article key={item.id} className="group flex flex-col bg-white">
                  <div className="relative aspect-square overflow-hidden rounded-md bg-[#F6F7FB]">
                    <Link href={`/merchandise/${item.id}`} className="absolute inset-0" aria-label={item.name}>
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                          referrerPolicy="no-referrer"
                          unoptimized={!canOptimizeRemoteImage(item.image)}
                          className="object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                      ) : null}
                    </Link>
                    {item.source === "aliexpress" ? (
                      <span className="absolute bottom-2 left-2 rounded bg-white/95 px-1.5 py-0.5 text-[11px] font-normal text-[#666666]">
                        Supplier
                      </span>
                    ) : null}
                    {!item.inStock ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                        <span className="rounded-full bg-[#151321] px-3 py-1 text-xs font-bold text-white">Out of stock</span>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => toggleSaved(item.id)}
                      className="absolute right-2 top-2 rounded-full bg-white p-2 shadow-sm"
                      aria-label={saved.includes(item.id) ? "Remove from saved" : "Save product"}
                    >
                      <Heart className={`h-4 w-4 ${saved.includes(item.id) ? "fill-[#D64545] text-[#D64545]" : "text-[#151321]"}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => item.image && setLightbox({ src: item.image, alt: item.name })}
                      className="absolute bottom-2 right-2 hidden rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-[#151321] shadow-sm group-hover:inline"
                    >
                      Zoom
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col px-1 pb-3 pt-2">
                    <h2 className="line-clamp-2 min-h-9 !text-left !text-sm !font-normal !leading-[18px] !tracking-normal !text-[#191919]">
                      <Link href={`/merchandise/${item.id}`} className="hover:text-[#191919]">
                        {item.name}
                      </Link>
                    </h2>
                    {item.rating > 0 || item.orders > 0 ? (
                      <div className="mt-1 flex items-center gap-1.5 text-xs font-normal text-[#666666]">
                        {item.rating > 0 ? (
                          <>
                            <Star className="h-3 w-3 fill-[#FFB400] text-[#FFB400]" />
                            <span>{item.rating.toFixed(1)}</span>
                          </>
                        ) : null}
                        {item.orders > 0 ? <span className="text-[#191919]">{soldLabel(item.orders)}</span> : null}
                      </div>
                    ) : null}
                    <div className="mt-1 flex flex-wrap items-baseline gap-1">
                      <KesPrice amount={item.price} currencyClass="text-xs" amountClass="text-base sm:text-xl" />
                      {item.originalPrice != null && item.originalPrice > item.price ? (
                        <span className="text-xs font-normal text-[#999999] line-through">
                          KSh{Math.round(item.originalPrice).toLocaleString("en-KE")}
                        </span>
                      ) : null}
                      {off ? <span className="text-sm font-normal text-[#F00633]">-{off}%</span> : null}
                    </div>
                    {choose ? (
                      <Link
                        href={`/merchandise/${item.id}`}
                        className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-full border border-[#191919] px-3 py-2 text-xs font-medium text-[#191919] hover:bg-[#191919] hover:text-white"
                      >
                        Choose options
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={!item.inStock}
                        onClick={() => addItem(item)}
                        className={`mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium ${
                          !item.inStock
                            ? "cursor-not-allowed bg-[#E4E7EF] text-[#6B6B7A]"
                            : inCart
                              ? "bg-[#2CBD71] text-white"
                              : "bg-[#1148C0] text-white hover:bg-[#0D3A99]"
                        }`}
                      >
                        {inCart ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
                        {inCart ? "Added" : "Add to cart"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
        </div>

        {!loadingCatalog && filteredMerchandise.length === 0 && !catalogError ? (
          <div className="rounded-2xl border border-dashed border-[#E4E7EF] bg-white px-6 py-16 text-center">
            <p className="text-lg font-bold text-[#151321]">No products match.</p>
            <p className="mt-2 text-sm text-[#6B6B7A]">
              {merchandise.length === 0
                ? "The shop is empty. Search a product name to pull it from the supplier catalog."
                : "Try another department, clear the price filter, or search a different word."}
            </p>
          </div>
        ) : null}
      </section>

      <AnimatePresence>
        {showToast ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-[#E4E7EF] bg-white p-3 shadow-xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2CBD71]">
                <Check className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#151321]">Added to cart</p>
                <p className="truncate text-xs text-[#6B6B7A]">{addedItem}</p>
              </div>
              <Link href="/cart" className="text-xs font-bold text-[#1148C0]">
                View
              </Link>
              <button type="button" onClick={() => setShowToast(false)} aria-label="Dismiss">
                <X className="h-4 w-4 text-[#6B6B7A]" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {lightbox ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Product image preview"
            onClick={() => setLightbox(null)}
          >
            <div className="relative mx-auto h-full w-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="absolute right-0 top-0 z-[1] rounded-full bg-white/15 p-2 text-white"
                aria-label="Close image preview"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="relative h-full w-full">
                <Image
                  src={lightbox.src}
                  alt={lightbox.alt}
                  fill
                  unoptimized={!canOptimizeRemoteImage(lightbox.src)}
                  referrerPolicy="no-referrer"
                  className="object-contain"
                />
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

    </div>
  );
}
