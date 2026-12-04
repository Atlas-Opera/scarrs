import Link from "next/link";
import { ClearCartOnSuccess } from "@/components/ClearCartOnSuccess";
import { PageShell } from "@/components/PageShell";
import { getSettings } from "@/sanity/fetch";

export const metadata = { title: "Thank you" };

export default async function SuccessPage() {
  const settings = await getSettings();
  return (
    <PageShell
      settings={settings}
      sidebar={
        <Link href="/shop" className="btn-box">
          All merch
        </Link>
      }
    >
      <section className="flex max-w-[34rem] flex-col gap-5">
        <ClearCartOnSuccess />
        <h1 className="type-display">Thanks for your order!</h1>
        <p className="type-lead">A receipt is on its way to your email.</p>
      </section>
    </PageShell>
  );
}
