import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Landmark } from "lucide-react";
import { getSite } from "@/lib/site";
import { CopyButton } from "@/components/public/CopyButton";

const site = getSite();

export const metadata: Metadata = {
  title: "Donate / Support",
  description: `Support ${site.brand.name} via bank transfer.`,
};

export default function DonatePage() {
  const { donate, contact } = site;

  const rows = [
    { label: "Account Name", value: donate.accountName, copy: true },
    { label: "Account Number", value: donate.accountNumber, copy: true },
    { label: "IFSC Code", value: donate.ifscCode, copy: true },
    { label: "MICR Code", value: donate.micrCode, copy: true },
    { label: "SWIFT Code", value: donate.swiftCode, copy: true },
    { label: "Bank Name", value: donate.bankName, copy: false },
    { label: "Branch Address", value: donate.branchAddress, copy: false },
  ];

  return (
    <PublicShell>
      <div className="container-page max-w-3xl py-14 md:py-24 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9F231B] hover:underline underline-offset-4"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>

        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F231B]">
            Support Our Mission
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1A1A]">
            {donate.title}
          </h1>
          <p className="text-base text-[#5F5B57] leading-relaxed">
            {donate.subtitle}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-white overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-border bg-[#FAF8F5] px-6 py-4">
            <Landmark className="h-5 w-5 text-[#9F231B]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-[#1A1A1A]">
              Bank Account Details
            </h2>
          </div>

          <dl className="divide-y divide-border">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-4"
              >
                <div className="space-y-0.5 min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#5F5B57]">
                    {row.label}
                  </dt>
                  <dd className="text-sm sm:text-base font-medium text-[#1A1A1A] break-words">
                    {row.value}
                  </dd>
                </div>
                {row.copy && <CopyButton value={row.value} label={row.label} />}
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-xl border border-border bg-[#FAF8F5] p-6 text-sm text-[#5F5B57] leading-relaxed space-y-2">
          <p>
            After making a contribution, you may share the transaction reference with us at{" "}
            <a
              href={`mailto:${contact.email}`}
              className="font-semibold text-[#9F231B] hover:underline"
            >
              {contact.email}
            </a>{" "}
            or call{" "}
            <a
              href={`tel:${contact.phone.replace(/\s+/g, "")}`}
              className="font-semibold text-[#9F231B] hover:underline"
            >
              {contact.phone}
            </a>
            .
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
