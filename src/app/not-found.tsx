import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <span className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        404 • Not Found
      </span>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">
        Page not found on Bodlo
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The listing or page you are looking for may have been moved, sold, or
        removed.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/">
          <Button variant="outline">Go Home</Button>
        </Link>
        <Link href="/listings">
          <Button>Browse Listings</Button>
        </Link>
      </div>
    </div>
  );
}
