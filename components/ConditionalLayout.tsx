"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import CookieBanner from "@/components/CookieBanner";

const DashboardShell = dynamic(() => import("@/components/dashboard/DashboardShell"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-gray-50" aria-busy="true" aria-label="Loading dashboard">
      <div className="h-9 w-9 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

const Navbar = dynamic(() => import("@/components/Navbar"), { ssr: true });
const Footer = dynamic(() => import("@/components/Footer"), { ssr: true });
const ScrollToTopButton = dynamic(() => import("@/components/ScrollToTopButton"), { ssr: false });
const SiteViewTracker = dynamic(() => import("@/components/SiteViewTracker"), { ssr: false });

export default function ConditionalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAndroidApp = pathname === "/app" || Boolean(pathname?.startsWith("/app/"));
  const isVerifyEmailPage = pathname === "/verify-email";
  const isDashboard = pathname?.startsWith("/dashboard");
  const isKcmMemberPortal = pathname?.startsWith("/kcm/member-portal");
  const isFusionAdminLogin = pathname === "/fusion-xpress/admin-login";
  const isSiteLogin = pathname === "/login";
  const isVisitorManagementAuth =
    pathname === "/fusion-xpress/smart-visitor-management/sign-in" ||
    pathname === "/fusion-xpress/smart-visitor-management/sign-up" ||
    pathname === "/fusion-xpress/smart-visitor-management/verify-email";
  const isEmployeeAttendanceCheck =
    pathname === "/fusion-xpress/smart-visitor-management/employee-check" ||
    pathname === "/fusion-xpress/smart-visitor-management/crm-site-check" ||
    pathname === "/fusion-xpress/smart-visitor-management/employee-leave" ||
    pathname === "/fusion-xpress/smart-visitor-management/visitor-check" ||
    pathname === "/fusion-xpress/smart-visitor-management/biometric" ||
    Boolean(pathname?.startsWith("/fusion-xpress/smart-visitor-management/biometric/"));
  const isIndustryCheckInForm =
    Boolean(pathname?.startsWith("/fusion-xpress/smart-visitor-management/demo/")) ||
    Boolean(pathname?.startsWith("/fusion-xpress/smart-visitor-management/pre-register/"));
  const isTeamsWorkPortal = pathname?.startsWith("/teams-work/portal");
  const isFxQrGeneratorPage = pathname === "/fusion-xpress/fx-qr-code-generator";
  const isServiceInvoice = Boolean(pathname?.startsWith("/invoice/"));
  const isShop = pathname === "/merchandise" || pathname?.startsWith("/merchandise/");
  const isFashionNight =
    pathname === "/2025-fashion-night" ||
    pathname === "/2026-fashion-show" ||
    pathname === "/2028-calendar";

  // For verify-email pages, hide navbar and show full-screen layout
  if (isVerifyEmailPage) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        {children}
        <CookieBanner />
        <ScrollToTopButton />
      </div>
    );
  }

  // Dashboard uses its own shell layout (sidebar + top bar).
  if (isDashboard) {
    return (
      <>
        <DashboardShell>{children}</DashboardShell>
        <CookieBanner />
        <ScrollToTopButton />
      </>
    );
  }

  // KCM member portal pages have their own shell and should render without site navbar/top bar/footer.
  if (isKcmMemberPortal) {
    return (
      <>
        <main className="min-h-screen">{children}</main>
        <CookieBanner />
        <ScrollToTopButton />
      </>
    );
  }

  // Teams Work portal pages should render without site chrome.
  if (isTeamsWorkPortal) {
    return (
      <>
        <main className="min-h-screen">{children}</main>
        <CookieBanner />
        <ScrollToTopButton />
      </>
    );
  }

  // Android Play Store shell — full-bleed mobile UI, no marketing chrome.
  if (isAndroidApp) {
    return <main className="min-h-screen">{children}</main>;
  }

  // Fusion Xpress admin, visitor auth, employee attendance kiosk, and industry check-in — no site chrome.
  if (
    isFusionAdminLogin ||
    isSiteLogin ||
    isVisitorManagementAuth ||
    isEmployeeAttendanceCheck ||
    isIndustryCheckInForm ||
    isFxQrGeneratorPage ||
    isServiceInvoice
  ) {
    return (
      <>
        <main className="min-h-screen">{children}</main>
        <CookieBanner />
        <ScrollToTopButton />
      </>
    );
  }

  return (
    <>
      {isFashionNight || isShop ? null : <Navbar />}
      <main className="site-editorial min-h-screen overflow-x-clip">{children}</main>
      {isFashionNight || isShop ? null : <Footer />}
      <SiteViewTracker />
      <CookieBanner />
      <ScrollToTopButton />
    </>
  );
}
