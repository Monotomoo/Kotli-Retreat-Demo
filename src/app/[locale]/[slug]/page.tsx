import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { LOCALES, localeUrl } from '@/lib/site';
import { PACKAGES, packageBySlug, tNs } from '@/lib/packages';
import { buildJsonLd } from '@/lib/jsonLd';
import HeaderV2 from '@/components/v2/HeaderV2';
import HeroV2 from '@/components/v2/HeroV2';
import WhyV2 from '@/components/v2/WhyV2';
import RouteMapV2 from '@/components/v2/RouteMapV2';
import TrailMapV2 from '@/components/v2/TrailMapV2';
import { HIKE_BIKE } from '@/lib/maps/hikeBike';
import AgendaV2 from '@/components/v2/AgendaV2';
import DestinationsV2 from '@/components/v2/DestinationsV2';
import AccommodationV2 from '@/components/v2/AccommodationV2';
import HostsV2 from '@/components/v2/HostsV2';
import FaqV2 from '@/components/v2/FaqV2';
import PricingV2 from '@/components/v2/PricingV2';
import DatedPricingV2 from '@/components/v2/DatedPricingV2';
import IncludesV2 from '@/components/v2/IncludesV2';
import ContactV2 from '@/components/v2/ContactV2';
import FooterV2 from '@/components/v2/FooterV2';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import StickyMobileCta from '@/components/StickyMobileCta';

// One page per package in src/lib/packages.ts: /soil-and-soul, /de/winter-truffles, …
// Static segments (impressum, privacy) take precedence over this one.
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => PACKAGES.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const pkg = packageBySlug(slug);
  if (!pkg) return {};
  const t = await getTranslations({ locale, namespace: tNs(pkg.ns, 'meta') });
  return {
    title: { absolute: t('title') },
    description: t('description'),
    alternates: {
      canonical: localeUrl(locale, slug),
      languages: Object.fromEntries(LOCALES.map((l) => [l, localeUrl(l, slug)])),
    },
  };
}

export default async function PackagePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const pkg = packageBySlug(slug);
  if (!pkg) notFound();
  setRequestLocale(locale);
  const jsonLd = pkg.full ? await buildJsonLd(locale) : null;

  return (
    <>
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      )}
      <HeaderV2 />
      {pkg.draft && (
        // Preview only (English, plus Croatian for the owner): goes away when the package content is final.
        <div
          className="absolute top-[76px] left-1/2 -translate-x-1/2 z-[1050] px-4 py-2 rounded-full text-[10px] uppercase tracking-[2px] font-semibold whitespace-nowrap pointer-events-none"
          style={{ backgroundColor: 'rgba(211,183,135,0.95)', color: '#141a12', boxShadow: '0 10px 30px rgba(0,0,0,0.25)' }}
        >
          <span className="md:hidden">{locale === 'hr' ? 'Prijedlog · detalji još nisu potvrđeni' : 'Preview · details to be confirmed'}</span>
          <span className="hidden md:inline">
            {locale === 'hr'
              ? 'Prijedlog · program, cijene i fotografije još nisu potvrđeni'
              : 'Preview · programme, prices and photos to be confirmed'}
          </span>
        </div>
      )}
      <main>
        <HeroV2 ns={pkg.ns} image={pkg.heroImage ?? pkg.image} hasDates={!!pkg.dates} />
        {pkg.map === 'parenzana' && <RouteMapV2 ns={pkg.ns} />}
        {pkg.map === 'hikeBike' && <TrailMapV2 ns={pkg.ns} map={HIKE_BIKE} />}
        {(pkg.full || pkg.whyLayers) && <AccommodationV2 ns={pkg.ns} />}
        {(pkg.full || pkg.whyLayers) && <WhyV2 ns={pkg.ns} layers={pkg.whyLayers} />}
        {pkg.full && <HostsV2 />}
        <AgendaV2 ns={pkg.ns} images={pkg.dayImages} />
        {pkg.full && <DestinationsV2 />}
        {pkg.dates ? <DatedPricingV2 pkg={pkg} /> : <PricingV2 ns={pkg.ns} />}
        <IncludesV2 ns={pkg.ns} />
        <ContactV2 />
        <FaqV2 ns={pkg.ns} />
      </main>
      <FooterV2 />
      <WhatsAppFloat />
      <StickyMobileCta ns={pkg.ns} />
    </>
  );
}
