import { Disclosure } from "@/components/Disclosure";
import { COMPANY_INFO, RATINGS_CHECKED_AT, appStoreUrl } from "@/lib/companyInfo";
import { formatDate } from "@/lib/format";
import { PROVIDER_LIST } from "@/lib/providers";
import { AppRating } from "./AppRating";
import { ProviderBadge } from "./ProviderBadge";

/** For someone who has never heard of the company in first place. Closed until asked for, to keep the page short. */
export function CompanyBackground() {
  return (
    <section aria-labelledby="companies-heading" className="card p-5 sm:p-8">
      <h2 id="companies-heading" className="text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">
        Who&apos;s behind each company
      </h2>
      <p className="mb-3 mt-1 text-sm text-ink-700">
        How long each one has been around, who moves your money, and what app users say.
      </p>
      <Disclosure summary={`Show all ${PROVIDER_LIST.length} companies`} className="text-sm">
        <ul className="mt-2 divide-y divide-ink-100">
          {PROVIDER_LIST.map(({ id, name }) => {
            const info = COMPANY_INFO[id];
            return (
              <li key={id} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[1fr_2fr]">
                <div className="flex items-start gap-2.5">
                  <ProviderBadge providerId={id} />
                  <div>
                    <h3 className="font-semibold text-ink-900">{name}</h3>
                    <p className="text-xs text-ink-600">{info.since}</p>
                    <AppRating providerId={id} />
                  </div>
                </div>
                <div>
                  <p className="text-ink-800">
                    <span className="block text-xs text-ink-600">Who moves your money</span>
                    {info.whoMovesMoney}
                  </p>
                  <p className="mt-1 flex gap-4 text-xs">
                    <a href={info.sourceUrl} target="_blank" rel="noopener noreferrer" className="link">
                      Source<span className="sr-only"> for {name} (opens in a new tab)</span>
                    </a>
                    <a href={appStoreUrl(id)} target="_blank" rel="noopener noreferrer" className="link">
                      App Store<span className="sr-only"> page for {name} (opens in a new tab)</span>
                    </a>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-ink-600">
          Ratings are from the US App Store on {formatDate(RATINGS_CHECKED_AT)}. They describe the app, not how safe a
          company is, and never change our ranking. You can look up a license number at nmlsconsumeraccess.org.
        </p>
      </Disclosure>
    </section>
  );
}
