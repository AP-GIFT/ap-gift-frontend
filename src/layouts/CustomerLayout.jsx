import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import { ROLES } from "../constants/roles.js";
import { PATHS } from "../constants/routes.js";
import { logoMark } from "../assets/illustrations/index.js";
import CartButton from "../features/personalization/components/CartButton.jsx";
import CartProvider from "../features/personalization/context/CartProvider.jsx";
import { useBusinessInfo } from "../features/accounts/hooks/useBusinessInfo.js";
import { useAuth } from "../hooks/useAuth.js";
import { cn } from "../utils/cn.js";
import { formatPhone } from "../utils/phone.js";

/**
 * Customer site shell (Figma 02/03 Customer pages, 390px and 1440px reference frames).
 * Guests can browse; account links change with the session. Catalog (Module 2), cart
 * (Module 3), order tracking (Module 8) add their navigation entries to MAIN_NAV.
 */
const MAIN_NAV = [
  { to: PATHS.PRODUCTS, label: "Browse all gifts", category: "" },
  {
    to: "/products?category=teddy-bears",
    label: "Teddy Bears",
    category: "teddy-bears",
  },
  {
    to: "/products?category=gift-boxes",
    label: "Gift Boxes",
    category: "gift-boxes",
  },
  { to: PATHS.GIFT_BOX, label: "Build a Gift Box" },
  { to: PATHS.MY_ORDERS, label: "My Orders" },
  { to: PATHS.TRACKING, label: 'Order Tracking' },
  { to: PATHS.CONTACT, label: "Contact / WhatsApp" },
];

function Logo() {
  return (
    <Link
      to={PATHS.HOME}
      className="flex items-center gap-2 leading-none"
      aria-label="AP Gift and Teddy Bears home"
    >
      <img src={logoMark} alt="" className="size-10 shrink-0" />
      <span className="flex flex-col">
        <span className="font-display text-2xl text-rose">AP Gift</span>
        <span className="mt-1 text-[0.625rem] font-semibold tracking-wide text-ink">
          AND TEDDY BEARS
        </span>
      </span>
    </Link>
  );
}

/** Header product search (C03): submits to /search?q=... */
function HeaderSearch() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get("q") ?? "");
  return (
    <form
      role="search"
      className="order-last w-full md:order-none md:w-auto md:flex-1 md:px-8"
      onSubmit={(event) => {
        event.preventDefault();
        const q = text.trim();
        navigate(
          q ? `${PATHS.SEARCH}?q=${encodeURIComponent(q)}` : PATHS.PRODUCTS,
        );
      }}
    >
      <label htmlFor="site-search" className="sr-only">
        Search gifts
      </label>
      <input
        id="site-search"
        type="search"
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Search gifts, teddy bears & more"
        className="h-11 w-full rounded-input border border-border bg-cream px-4 text-small text-ink placeholder:text-muted md:max-w-xl"
      />
    </form>
  );
}

function AccountLinks() {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  if (status === "loading")
    return <span className="text-small text-muted">…</span>;
  if (status !== "authenticated") {
    return (
      <>
        <NavLink
          to={PATHS.LOGIN}
          className="text-small text-ink hover:text-rose"
        >
          Login
        </NavLink>
        <NavLink
          to={PATHS.REGISTER}
          className="text-small text-rose hover:underline"
        >
          Register
        </NavLink>
      </>
    );
  }
  return (
    <>
      <NavLink
        to={user.role === ROLES.OWNER ? PATHS.OWNER_ROOT : PATHS.ACCOUNT}
        className="text-small text-ink hover:text-rose"
      >
        {user.role === ROLES.OWNER ? "Owner workspace" : "My account"}
      </NavLink>
      <button
        type="button"
        className="text-small text-rose hover:underline"
        onClick={async () => {
          await logout();
          navigate(PATHS.HOME);
        }}
      >
        Logout
      </button>
    </>
  );
}

function Footer() {
  const { data } = useBusinessInfo();
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid w-full max-w-desktop gap-8 px-4 py-12 md:grid-cols-4 md:px-8">
        <div>
          <p className="font-display text-xl">
            {data?.businessName ?? "AP Gift and Teddy Bears"}
          </p>
          <p className="mt-3 text-small text-white/80">
            {data?.description ?? "Little gestures. Lasting memories."}
          </p>
        </div>
        <div>
          <p className="text-label">Explore</p>
          <ul className="mt-3 flex flex-col gap-2 text-small text-white/80">
            <li>
              <Link to={PATHS.PRODUCTS}>Shop all gifts</Link>
            </li>
            <li>
              <Link to={PATHS.GIFT_BOX}>Build a gift box</Link>
            </li>
            <li>
              <Link to={PATHS.BULK_INQUIRY}>Bulk and corporate orders</Link>
            </li>
            <li>
              <Link to={PATHS.TRACKING}>Order tracking</Link>
            </li>
            <li>
              <Link to={PATHS.LOGIN}>Login / Register</Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-label">Need a hand?</p>
          <ul className="mt-3 flex flex-col gap-2 text-small text-white/80">
            <li>
              <Link to={PATHS.CONTACT}>Contact and policies</Link>
            </li>
            {data?.contactPhone && <li>{formatPhone(data.contactPhone)}</li>}
            {data?.whatsappNumber && (
              <li>WhatsApp {formatPhone(data.whatsappNumber)}</li>
            )}
          </ul>
        </div>
        <div>
          <p className="text-label">Visit</p>
          <p className="mt-3 text-small text-white/80">
            {data?.shopAddress ?? "Maho, Sri Lanka"}
          </p>
        </div>
      </div>
      <p className="mx-auto w-full max-w-desktop px-4 pb-8 text-caption text-white/60 md:px-8">
        © {new Date().getFullYear()} AP Gift and Teddy Bears. All rights
        reserved.
      </p>
    </footer>
  );
}

/** Catalog links differ only by ?category=, so their active state is decided from the query string. */
function useNavActive() {
  const { pathname, search } = useLocation();
  const category = new URLSearchParams(search).get("category") ?? "";
  return (item, isActive) =>
    item.category === undefined
      ? isActive
      : pathname === PATHS.PRODUCTS && category === item.category;
}

export default function CustomerLayout() {
  const navActive = useNavActive();
  return (
    <CartProvider>
      <div className="flex min-h-dvh flex-col bg-cream">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:p-4"
        >
          Skip to content
        </a>
        <div className="bg-rose py-2 text-center text-caption text-white">
          Thoughtful gifting • Minimum 3 working days
        </div>
        {/* The announcement bar scrolls away. From tablet width up the header stays at the top while
            the page scrolls; on phones it is too tall (about 240px) to pin, so it scrolls normally. */}
        <header className="border-b border-border bg-surface md:sticky md:top-0 md:z-20">
          <div className="mx-auto flex min-h-20 w-full max-w-desktop flex-wrap items-center justify-between gap-4 px-4 py-3 md:px-8">
            <Logo />
            <HeaderSearch />
            <div className="flex items-center gap-5">
              <AccountLinks />
              <CartButton />
            </div>
          </div>
          <nav
            aria-label="Main"
            className="mx-auto w-full max-w-desktop overflow-x-auto px-4 md:px-8"
          >
            <ul className="flex min-h-12 items-center gap-8 text-small text-ink">
              {MAIN_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        "whitespace-nowrap hover:text-rose",
                        navActive(item, isActive) && "text-rose",
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main
          id="main"
          className="mx-auto w-full max-w-desktop flex-1 px-4 py-8 md:px-8 md:py-12"
        >
          <Outlet />
        </main>
        <Footer />
      </div>
    </CartProvider>
  );
}
