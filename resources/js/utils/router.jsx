import { createContext, useContext, useEffect, useMemo } from "react";
import { Link as InertiaLink, router, usePage } from "@inertiajs/react";

// Lapisan penerjemah: nama-nama react-router-dom, isinya Inertia.

export const OutletContext = createContext(null);
export function Outlet() {
    return useContext(OutletContext);
}

const parse = (url) => new URL(url, window.location.origin);

// Menyimpan "state" yang dikirim saat pindah halaman (misalnya asal halaman sebelum login)
let pendingState = null;

export function Link({ to, replace, children, ...rest }) {
    return (
        <InertiaLink href={to} replace={replace} {...rest}>
            {children}
        </InertiaLink>
    );
}

export function NavLink({ to, end, className, children, ...rest }) {
    const { url } = usePage();
    const path = parse(url).pathname;
    const target = parse(to).pathname;
    const isActive = end
        ? path === target
        : path === target || path.startsWith(target + "/");
    const cls =
        typeof className === "function" ? className({ isActive }) : className;
    const isi =
        typeof children === "function" ? children({ isActive }) : children;
    return (
        <InertiaLink href={to} className={cls} {...rest}>
            {isi}
        </InertiaLink>
    );
}

export function useNavigate() {
    return (to, options = {}) => {
        if (typeof to === "number") return window.history.go(to);
        pendingState = options.state ?? null;
        router.visit(to, { replace: !!options.replace });
    };
}

export function useLocation() {
    const { url } = usePage();
    const u = parse(url);
    return {
        pathname: u.pathname,
        search: u.search,
        hash: u.hash,
        state: pendingState,
    };
}

export function useSearchParams() {
    const { url } = usePage();
    const params = useMemo(() => new URLSearchParams(parse(url).search), [url]);
    const set = (next, options = {}) => {
        const value = typeof next === "function" ? next(params) : next;
        const qs = new URLSearchParams(value).toString();
        router.visit(parse(url).pathname + (qs ? `?${qs}` : ""), {
            replace: options.replace ?? false,
            preserveScroll: true,
            preserveState: true,
        });
    };
    return [params, set];
}

export function useParams() {
    return usePage().props.params ?? {};
}

export function Navigate({ to, replace, state }) {
    useEffect(() => {
        pendingState = state ?? null;
        router.visit(to, { replace: !!replace });
    }, [to]);
    return null;
}
